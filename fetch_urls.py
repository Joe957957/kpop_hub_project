import os
import django
import requests
import re

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from api.models import Media, Artist

artists_wiki = {
    'IU': 'IU_(singer)',
    'Wonyoung': 'Jang_Won-young',
    'Yujin': 'An_Yu-jin',
    'Sakura': 'Sakura_Miyawaki',
    'Chaewon': 'Kim_Chae-won_(singer)',
    'Soyeon': 'Jeon_So-yeon',
    'Yuqi': 'Song_Yuqi'
}

for name, wiki_title in artists_wiki.items():
    print(f"Fetching {name} from Wikipedia...")
    url = f"https://en.wikipedia.org/wiki/{wiki_title}"
    r = requests.get(url, headers={'User-Agent': 'Mozilla/5.0'})
    
    # Extract infobox image
    match = re.search(r'<table class="infobox[^>]*>.*?<img[^>]*src="([^"]+)"', r.text, re.DOTALL)
    if match:
        img_url = "https:" + match.group(1)
        print(f"Found image: {img_url}")
        
        # Update or Create Database
        try:
            artist = Artist.objects.get(stage_name=name)
            media, created = Media.objects.update_or_create(
                artist=artist,
                media_type='image',
                defaults={
                    'url': img_url,
                    'platform_source': 'Wikipedia',
                    'title': f'{name} Profile Photo'
                }
            )
            print(f"Updated DB for {name} (Created: {created})")
        except Exception as e:
            print(f"Error updating DB: {e}")
    else:
        print(f"No infobox image found for {name}")

print("Done.")
