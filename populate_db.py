import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from api.models import User, Group, Artist, ArtistGroup, Media

def populate():
    print("Clearing old data...")
    User.objects.all().delete()
    Group.objects.all().delete()
    Artist.objects.all().delete()
    Media.objects.all().delete()

    print("Inserting Users...")
    users_data = [
        ('admin_master', 'admin@kpophub.com', 'hash_admin', 'admin'),
        ('bunny_fan', 'bunny@gmail.com', 'hash_111', 'user'),
        ('dive_fan', 'dive@gmail.com', 'hash_222', 'user'),
        ('fearnot_fan', 'fearnot@gmail.com', 'hash_333', 'user'),
        ('general_kpop', 'kpoplover@yahoo.com', 'hash_444', 'user'),
    ]
    for u in users_data:
        User.objects.create(username=u[0], email=u[1], password_hash=u[2], role=u[3])

    print("Inserting Groups...")
    groups_data = [
        ('NewJeans', 'ADOR', '2022-07-22', True),
        ('IVE', 'Starship Entertainment', '2021-12-01', True),
        ('LE SSERAFIM', 'Source Music', '2022-05-02', True),
        ('IZ*ONE', 'Off The Record', '2018-10-29', False),
        ('aespa', 'SM Entertainment', '2020-11-17', True),
        ('BLACKPINK', 'YG Entertainment', '2016-08-08', True),
        ('TWICE', 'JYP Entertainment', '2015-10-20', True),
        ('ITZY', 'JYP Entertainment', '2019-02-12', True),
        ('(G)I-DLE', 'Cube Entertainment', '2018-05-02', True),
    ]
    groups = []
    for g in groups_data:
        groups.append(Group.objects.create(group_name=g[0], agency=g[1], debut_date=g[2], is_active=g[3]))

    print("Inserting Artists...")
    artists_data = [
        ('IU', '李知恩', '1993-05-16', 'EDAM Entertainment', 'iu'),
        ('Hanni', 'Phạm Ngọc Hân', '2004-10-06', 'ADOR', 'hanni-newjeans'),
        ('Minji', '金珉智', '2004-05-07', 'ADOR', 'minji-newjeans'),
        ('Wonyoung', '張員瑛', '2004-08-31', 'Starship Entertainment', 'wonyoung-ive'),
        ('Yujin', '安俞真', '2003-09-01', 'Starship Entertainment', 'yujin-ive'),
        ('Sakura', '宮脇咲良', '1998-03-19', 'Source Music', 'sakura-lesserafim'),
        ('Chaewon', '金采源', '2000-08-01', 'Source Music', 'chaewon-lesserafim'),
        ('Karina', '劉知珉', '2000-04-11', 'SM Entertainment', 'karina-aespa'),
        ('Jennie', '金珍妮', '1996-01-16', 'YG Entertainment', 'jennie-blackpink'),
        ('Lisa', 'Lalisa Manobal', '1997-03-27', 'YG Entertainment', 'lisa-blackpink'),
        ('Nayeon', '林娜璉', '1995-09-22', 'JYP Entertainment', 'nayeon-twice'),
        ('Tzuyu', '周子瑜', '1999-06-14', 'JYP Entertainment', 'tzuyu-twice'),
        ('Yeji', '黃禮志', '2000-05-26', 'JYP Entertainment', 'yeji-itzy'),
        ('Ryujin', '申留眞', '2001-04-17', 'JYP Entertainment', 'ryujin-itzy'),
        ('Soyeon', '田小娟', '1998-08-26', 'Cube Entertainment', 'soyeon-gidle'),
        ('Yuqi', '宋雨琦', '1999-09-23', 'Cube Entertainment', 'yuqi-gidle'),
    ]
    artists = []
    for a in artists_data:
        # 建立假的 source_id 以便 scraper 可以透過 kprofiles_slug 去抓正確頁面！
        source_id = f"kprofiles_{a[4]}" if a[4] else None
        artists.append(Artist.objects.create(stage_name=a[0], real_name=a[1], birth_date=a[2], agency=a[3], source_id=source_id))

    print("Inserting Artist_Group relations...")
    ag_data = [
        (artists[1], groups[0], '2022-07-22', None, 'Main Vocalist'),
        (artists[2], groups[0], '2022-07-22', None, 'Leader'),
        (artists[3], groups[3], '2018-10-29', '2021-04-29', 'Center'),
        (artists[3], groups[1], '2021-12-01', None, 'Vocalist'),
        (artists[4], groups[3], '2018-10-29', '2021-04-29', 'Vocalist'),
        (artists[4], groups[1], '2021-12-01', None, 'Leader'),
        (artists[5], groups[2], '2022-05-02', None, 'Vocalist'),
        (artists[6], groups[2], '2022-05-02', None, 'Leader'),
        (artists[7], groups[4], '2020-11-17', None, 'Leader'),
        (artists[8], groups[5], '2016-08-08', None, 'Main Rapper'),
        (artists[9], groups[5], '2016-08-08', None, 'Main Dancer'),
        (artists[10], groups[6], '2015-10-20', None, 'Lead Vocalist'),
        (artists[11], groups[6], '2015-10-20', None, 'Lead Dancer'),
        (artists[12], groups[7], '2019-02-12', None, 'Leader'),
        (artists[13], groups[7], '2019-02-12', None, 'Main Rapper'),
        (artists[14], groups[8], '2018-05-02', None, 'Leader'),
        (artists[15], groups[8], '2018-05-02', None, 'Lead Dancer'),
    ]
    for ag in ag_data:
        ArtistGroup.objects.create(artist=ag[0], group=ag[1], join_date=ag[2], leave_date=ag[3], role_in_group=ag[4])

    print("Scraping media dynamically for artists using scraper.py...")
    from scraper import scrape_media_posts
    for artist in artists:
        # 不要對 IU 呼叫爬蟲因為 kprofiles 找不到她的頁面，會印出一堆錯誤
        if artist.stage_name != 'IU':
            scrape_media_posts(artist)

    print("Inserting extra manual Media (Group MVs & Missing Artist Photos)...")
    media_data = [
        (artists[0], None, 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/IU_at_Blue_Dragon_Series_Awards_on_18072025_%2810%29.png/250px-IU_at_Blue_Dragon_Series_Awards_on_18072025_%2810%29.png', 'image', 'Wikipedia', 'IU Photo'),
        (artists[0], None, 'https://www.youtube.com/watch?v=nM0xDI5R50E', 'video', 'YouTube', 'IU "eight" MV'),
        (artists[3], None, 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/07/Jang_Won-young_at_the_Bulgari_Eclettica_event_in_Seoul%2C_May_12%2C_2026_%281%29.png/250px-Jang_Won-young_at_the_Bulgari_Eclettica_event_in_Seoul%2C_May_12%2C_2026_%281%29.png', 'image', 'Wikipedia', 'Wonyoung Photo'),
        (artists[4], None, 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f0/IVE_Yujin_2026_GDA.jpg/250px-IVE_Yujin_2026_GDA.jpg', 'image', 'Wikipedia', 'Yujin Photo'),
        (artists[5], None, 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/48/20260110_Le_Sserafim%27s_Sakura_Miyawaki_01.png/250px-20260110_Le_Sserafim%27s_Sakura_Miyawaki_01.png', 'image', 'Wikipedia', 'Sakura Photo'),
        (artists[6], None, 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/62/240329_Kim_Chae-won_%281%29.jpg/250px-240329_Kim_Chae-won_%281%29.jpg', 'image', 'Wikipedia', 'Chaewon Photo'),
        (artists[14], None, 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e6/%284K%29_%28%EC%97%AC%EC%9E%90%29%EC%95%84%EC%9D%B4%EB%93%A4_%EC%86%8C%EC%97%B0%EC%9D%98_%EB%B0%98%EC%A7%9D%EC%9D%B4%EB%8A%94_%EC%88%9C%EA%B0%84...%EC%A3%BC%EC%96%BC%EB%A6%AC_%EC%97%AC%EC%8B%A0_%EA%B0%95%EB%A6%BC_I_SOYEON_PhotoCall_03_%28cropped%29.png/250px-%284K%29_%28%EC%97%AC%EC%9E%90%29%EC%95%84%EC%9D%B4%EB%93%A4_%EC%86%8C%EC%97%B0%EC%9D%98_%EB%B0%98%EC%A7%9D%EC%9D%B4%EB%8A%94_%EC%88%9C%EA%B0%84...%EC%A3%BC%EC%96%BC%EB%A6%AC_%EC%97%AC%EC%8B%A0_%EA%B0%95%EB%A6%BC_I_SOYEON_PhotoCall_03_%28cropped%29.png', 'image', 'Wikipedia', 'Soyeon Photo'),
        (artists[15], None, 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/fa/20230630_Song_Yu-qi.jpg/250px-20230630_Song_Yu-qi.jpg', 'image', 'Wikipedia', 'Yuqi Photo'),
        (None, groups[0], 'https://www.youtube.com/watch?v=pSUydWEqKwE', 'video', 'YouTube', 'NewJeans "Ditto" MV'),
        (None, groups[1], 'https://www.youtube.com/watch?v=Y8JFxS1HlDo', 'video', 'YouTube', 'IVE "I AM" MV'),
        (None, groups[2], 'https://www.youtube.com/watch?v=hLvWy2b857I', 'video', 'YouTube', 'LE SSERAFIM "UNFORGIVEN" MV'),
        (None, groups[5], 'https://www.youtube.com/watch?v=IHNzOHi8sJs', 'video', 'YouTube', 'BLACKPINK "How You Like That" MV'),
        (None, groups[6], 'https://www.youtube.com/watch?v=mAKsZ26bH00', 'video', 'YouTube', 'TWICE "CHEER UP" MV'),
        (None, groups[7], 'https://www.youtube.com/watch?v=fE2h3lGlOsk', 'video', 'YouTube', 'ITZY "WANNABE" MV'),
        (None, groups[8], 'https://www.youtube.com/watch?v=7C2z4GqqS5E', 'video', 'YouTube', '(G)I-DLE "TOMBOY" MV'),
    ]
    for md in media_data:
        Media.objects.create(
            artist=md[0], 
            group=md[1], 
            url=md[2], 
            media_type=md[3], 
            platform_source=md[4], 
            title=md[5], 
            upload_date='2024-01-01'
        )

    print("Database successfully populated with sample data!")

if __name__ == '__main__':
    populate()
