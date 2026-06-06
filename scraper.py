import os
import django
import requests
from bs4 import BeautifulSoup
from datetime import datetime
import re
import time

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from api.models import Artist, Group, Media, AdminLog, User
from django.db import transaction, DatabaseError

HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    'Accept-Language': 'en-US,en;q=0.9',
}

# --------------------------------------------------------
# 自動搜尋 kprofiles.com，找到對應藝人頁面的 slug
# --------------------------------------------------------
def find_kprofiles_slug(stage_name):
    """
    透過 kprofiles.com 的搜尋功能，自動找到藝人頁面 URL
    回傳 slug 字串，若找不到則回傳 None
    """
    search_url = f"https://kprofiles.com/?s={requests.utils.quote(stage_name)}"
    print(f"  [搜尋] kprofiles.com: {search_url}")
    try:
        resp = requests.get(search_url, headers=HEADERS, timeout=10)
        resp.raise_for_status()
        soup = BeautifulSoup(resp.text, 'lxml')

        # 找搜尋結果的文章連結
        results = soup.select('article a[href]')
        if not results:
            results = soup.select('.entry-title a[href]')
        if not results:
            results = soup.select('h2 a[href], h3 a[href]')

        for link in results:
            href = link.get('href', '')
            text = link.get_text(strip=True).lower()
            name_lower = stage_name.lower()
            # 確認連結是 kprofiles.com 的文章，且標題包含藝名
            if 'kprofiles.com' in href and name_lower in text:
                slug = href.rstrip('/').split('/')[-1]
                print(f"  [OK] 找到頁面: {href} -> slug: {slug}")
                return slug, href

        # 若嚴格比對失敗，取第一個結果
        for link in results:
            href = link.get('href', '')
            if 'kprofiles.com' in href and href != search_url:
                slug = href.rstrip('/').split('/')[-1]
                print(f"  [~] 使用第一筆結果: {href} -> slug: {slug}")
                return slug, href

        print(f"  [!] 在 kprofiles 找不到 '{stage_name}' 的頁面")
        return None, None

    except requests.RequestException as e:
        print(f"  [!] 搜尋失敗: {e}")
        return None, None


# --------------------------------------------------------
# 從 kprofiles 頁面解析藝人詳細資料
# --------------------------------------------------------
def parse_kprofiles_page(page_url, stage_name, agency=""):
    """
    爬取 kprofiles 藝人頁面，解析生日、描述等資料
    """
    try:
        resp = requests.get(page_url, headers=HEADERS, timeout=10)
        resp.raise_for_status()
        soup = BeautifulSoup(resp.text, 'lxml')

        content_div = soup.find('div', class_='entry-content')
        description = ""
        birth_date = None
        real_name = None

        if content_div:
            paragraphs = content_div.find_all('p')
            text_lines = []
            for p in paragraphs[:30]:
                text = p.get_text(strip=True)
                if not text:
                    continue
                text_lines.append(text)

                # 解析生日
                if birth_date is None and re.search(r'birthday|born|birth date', text, re.IGNORECASE):
                    date_match = re.search(r'(\w+ \d{1,2},?\s*\d{4})', text)
                    if date_match:
                        try:
                            birth_date = datetime.strptime(
                                date_match.group(1).replace(',', '').strip(), '%B %d %Y'
                            ).date()
                        except ValueError:
                            pass

                # 解析本名
                if real_name is None and re.search(r'real name|birth name|korean name', text, re.IGNORECASE):
                    name_match = re.search(r'(?:Real Name|Birth Name|Korean Name)\s*[:\-–]\s*(.+)', text, re.IGNORECASE)
                    if name_match:
                        real_name = name_match.group(1).strip().split('(')[0].strip()[:100]

            description = '\n'.join(text_lines[:6])

        print(f"  [OK] 解析完成！生日: {birth_date}, 本名: {real_name}")
        return {
            'real_name': real_name,
            'birth_date': birth_date,
            'description': description[:500] if description else f"K-pop artist {stage_name}",
        }

    except requests.RequestException as e:
        print(f"  [!] 頁面解析失敗: {e}")
        return {'real_name': None, 'birth_date': None, 'description': f"K-pop artist {stage_name}"}


# --------------------------------------------------------
# 主要採集函式：只需提供藝名，自動搜尋並爬取
# --------------------------------------------------------
def scrape_artist_profile(ig_handle, stage_name, agency=""):
    """
    ig_handle 參數若為 kprofiles slug 格式（含 '-'）則直接用，
    否則以 stage_name 自動在 kprofiles 搜尋。
    使用者只需填入藝名即可。
    """
    print(f"\n[*] 開始採集藝人資料: {stage_name}")

    page_url = None
    slug = ig_handle  # 若使用者有填 slug 就直接用

    # 判斷是否需要自動搜尋
    if not ig_handle or ig_handle == stage_name or ig_handle.startswith('ig_'):
        # 自動搜尋
        slug, page_url = find_kprofiles_slug(stage_name)
    else:
        page_url = f"https://kprofiles.com/{ig_handle}/"

    if not page_url:
        print(f"  [!] 無法找到 {stage_name} 的來源頁面，放棄採集以免建立空資料。")
        return None

    # 解析頁面資料
    extra_data = {'real_name': None, 'birth_date': None, 'description': f"K-pop artist {stage_name}"}
    if page_url:
        time.sleep(0.5)
        extra_data = parse_kprofiles_page(page_url, stage_name, agency)

    source_id = f"kprofiles_{slug}" if slug else f"name_{stage_name.lower().replace(' ', '_')}"

    try:
        artist, created = Artist.objects.update_or_create(
            source_id=source_id,
            defaults={
                'stage_name': stage_name,
                'agency': agency,
                'real_name': extra_data['real_name'],
                'birth_date': extra_data['birth_date'],
                'description': extra_data['description'],
                'is_active': True
            }
        )
        action = '新增' if created else '更新'
        print(f"  [+] 成功{action}藝人: {artist.stage_name} (ID: {artist.artist_id})")
        return artist

    except DatabaseError as e:
        # 若 source_id 衝突（同藝名不同公司），嘗試直接用藝名+公司唯一鍵新增
        print(f"  [!] 資料庫寫入失敗 ({e})，嘗試備用方式...")
        try:
            artist, created = Artist.objects.get_or_create(
                stage_name=stage_name,
                agency=agency,
                defaults={
                    'real_name': extra_data['real_name'],
                    'birth_date': extra_data['birth_date'],
                    'description': extra_data['description'],
                    'is_active': True
                }
            )
            print(f"  [+] 備用方式{'新增' if created else '取得'}藝人: {artist.stage_name}")
            return artist
        except DatabaseError as e2:
            print(f"  [-] 最終失敗: {e2}")
            return None


# --------------------------------------------------------
# 多媒體採集：從 kprofiles 頁面抓圖片 + YouTube MV
# --------------------------------------------------------
def scrape_media_posts(artist_obj):
    print(f"\n[*] 開始採集多媒體資源: {artist_obj.stage_name} (ID:{artist_obj.artist_id})")

    media_to_add = []

    # 嘗試從 kprofiles 頁面抓圖片
    if artist_obj.source_id and artist_obj.source_id.startswith('kprofiles_'):
        slug = artist_obj.source_id.replace('kprofiles_', '')
        kp_url = f"https://kprofiles.com/{slug}/"
        try:
            resp = requests.get(kp_url, headers=HEADERS, timeout=10)
            resp.raise_for_status()
            soup = BeautifulSoup(resp.text, 'lxml')
            content = soup.find('div', class_='entry-content')
            if content:
                imgs = content.find_all('img', src=True)
                for img in imgs:
                    src = img.get('src', '')
                    # 避免抓到追蹤像素或小 icon
                    if src.startswith('http') and any(ext in src.lower() for ext in ['.jpg', '.jpeg', '.png', '.webp']) and 'gravatar' not in src.lower() and 'pixel' not in src.lower():
                        media_to_add.append({
                            'url': src,
                            'type': 'image',
                            'platform': 'kprofiles',
                            'title': f"{artist_obj.stage_name} - Profile Photo"
                        })
                        if len(media_to_add) >= 2: # 最多抓兩張
                            break
            time.sleep(0.5)
            print(f"  [OK] 從 kprofiles 取得 {len(media_to_add)} 張圖片")
        except Exception as e:
            print(f"  [!] kprofiles 圖片抓取失敗: {e}")

    # 若 kprofiles 無圖，使用可靠的備用圖片
    if not media_to_add:
        # 使用 placehold.co 動態生成帶有藝人名字的佔位圖
        encoded_name = requests.utils.quote(artist_obj.stage_name)
        media_to_add.append({
            'url': f"https://placehold.co/800x800/F4F4F9/7B61FF?text={encoded_name}",
            'type': 'image',
            'platform': 'System',
            'title': f"{artist_obj.stage_name} - Placeholder Photo"
        })
        print("  [->] 使用備用佔位圖片")

    # YouTube MV 搜尋連結
    try:
        search_query = requests.utils.quote(artist_obj.stage_name + ' official mv')
        search_url = f"https://www.youtube.com/results?search_query={search_query}"
        yt_resp = requests.get(search_url, headers=HEADERS, timeout=10)
        match = re.search(r'\"videoId\":\"([a-zA-Z0-9_-]{11})\"', yt_resp.text)
        if match:
            video_id = match.group(1)
            media_to_add.append({
                'url': f"https://www.youtube.com/watch?v={video_id}",
                'type': 'video',
                'platform': 'YouTube',
                'title': f"{artist_obj.stage_name} - Official MV"
            })
            print(f"  [OK] 取得 YouTube MV: {video_id}")
        else:
            media_to_add.append({'url': search_url, 'type': 'video', 'platform': 'YouTube', 'title': f"{artist_obj.stage_name} - MV Search"})
    except Exception as e:
        print(f"  [!] YouTube 搜尋失敗: {e}")
        media_to_add.append({'url': f"https://www.youtube.com/results?search_query={search_query}", 'type': 'video', 'platform': 'YouTube', 'title': f"{artist_obj.stage_name} - MV Search"})

    added_count = 0
    for post in media_to_add:
        try:
            with transaction.atomic():
                media, created = Media.objects.get_or_create(
                    url=post['url'],
                    defaults={
                        'artist': artist_obj,
                        'media_type': post['type'],
                        'platform_source': post['platform'],
                        'title': post['title'],
                        'upload_date': datetime.now().date()
                    }
                )
                if created:
                    added_count += 1
                    print(f"  [+] 新增媒體: {media.title}")
                    admin_user = User.objects.filter(role='admin').first()
                    if admin_user:
                        AdminLog.objects.create(
                            admin=admin_user, action_type='C',
                            target_table='Media', target_id=media.media_id,
                            new_value=f"Scraped: {media.url[:80]}"
                        )
                else:
                    print(f"  [略過] 媒體已存在: {post['url'][:60]}...")
        except DatabaseError as e:
            print(f"  [-] 儲存媒體異常: {e}")

    print(f"  [完成] 共新增 {added_count} 筆媒體資源")
    return added_count


if __name__ == '__main__':
    print("=== 啟動 K-Pop Hub 自動化採集腳本 ===\n")
    # 只要輸入藝名，爬蟲自動搜尋 kprofiles
    artist = scrape_artist_profile(
        ig_handle='',      # 留空讓爬蟲自動搜尋
        stage_name='IU',
        agency='EDAM Entertainment'
    )
    if artist:
        scrape_media_posts(artist)
    print("\n=== 採集任務結束 ===")