import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://127.0.0.1:8000/api';

const MediaGallery = () => {
  const [artists, setArtists] = useState([]);
  const [groups, setGroups] = useState([]);
  const [ownerType, setOwnerType] = useState('artist'); // 'artist' or 'group'
  const [selectedId, setSelectedId] = useState('');
  
  const [mediaList, setMediaList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [arRes, grRes] = await Promise.all([
          axios.get(`${API_BASE}/artists/`),
          axios.get(`${API_BASE}/groups/`)
        ]);
        setArtists(arRes.data.results || arRes.data);
        setGroups(grRes.data.results || grRes.data);
      } catch (err) {
        console.error('Failed to load artists/groups for media gallery', err);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (!selectedId) return;

    const fetchMedia = async () => {
      setLoading(true);
      setError(null);
      try {
        const endpoint = ownerType === 'artist' 
          ? `${API_BASE}/artists/${selectedId}/media/` 
          : `${API_BASE}/groups/${selectedId}/media/`;
        const response = await axios.get(endpoint);
        setMediaList(response.data);
      } catch (err) {
        setError(err.message || '無法取得多媒體資料');
      } finally {
        setLoading(false);
      }
    };

    fetchMedia();
  }, [selectedId, ownerType]);

  const handleTypeToggle = (type) => {
    setOwnerType(type);
    setSelectedId('');
    setMediaList([]);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginBottom: '1rem' }}>
        <button 
          onClick={() => handleTypeToggle('artist')}
          className={`btn-secondary`}
          style={{ 
            background: ownerType === 'artist' ? 'var(--color-primary)' : 'transparent',
            color: ownerType === 'artist' ? 'white' : 'var(--color-primary)'
          }}
        >
          👤 依藝人瀏覽
        </button>
        <button 
          onClick={() => handleTypeToggle('group')}
          className={`btn-secondary`}
          style={{ 
            background: ownerType === 'group' ? 'var(--color-primary)' : 'transparent',
            color: ownerType === 'group' ? 'white' : 'var(--color-primary)'
          }}
        >
          👥 依團體瀏覽
        </button>
      </div>

      <div className="search-container" style={{maxWidth: '400px', margin: '0 auto 2rem'}}>
        <select 
          className="search-input" 
          value={selectedId || ''} 
          onChange={(e) => setSelectedId(e.target.value)}
          style={{ cursor: 'pointer', appearance: 'none', width: '100%' }}
        >
          <option value="" disabled>請選擇{ownerType === 'artist' ? '藝人' : '團體'}以查看多媒體...</option>
          {ownerType === 'artist' && artists.map(artist => (
            <option key={artist.artist_id} value={artist.artist_id}>
              {artist.stage_name}
            </option>
          ))}
          {ownerType === 'group' && groups.map(group => (
            <option key={group.group_id} value={group.group_id}>
              {group.group_name}
            </option>
          ))}
        </select>
      </div>

      {!selectedId && (
        <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem', opacity: 0.5 }}>📸</div>
          <h3>在上方選擇{ownerType === 'artist' ? '藝人' : '團體'}，開始探索高清藝廊與影音</h3>
        </div>
      )}

      {loading && <p style={{textAlign: 'center'}}>載入多媒體資源中...</p>}
      {error && <p style={{ color: 'var(--color-secondary)', textAlign: 'center' }}>發生錯誤: {error}</p>}

      {selectedId && !loading && !error && mediaList.length === 0 && (
        <p style={{textAlign: 'center', color: 'var(--color-text-muted)'}}>目前尚未有該{ownerType === 'artist' ? '藝人' : '團體'}的多媒體資源。</p>
      )}

      <div className="cards-grid" style={{ marginTop: '2rem' }}>
        {mediaList.map((media, index) => (
          <div key={media.media_id} className={`glass-panel animate-fade-in`} style={{ padding: '0', overflow: 'hidden', animationDelay: `${index * 0.1}s` }}>
            {media.media_type === 'image' ? (
              <a href={media.url} target="_blank" rel="noopener noreferrer" style={{display: 'block', height: '200px', overflow: 'hidden'}}>
                <img 
                  src={media.url} 
                  alt={media.title} 
                  referrerPolicy={media.url.includes('kprofiles.com') ? "no-referrer" : "no-referrer-when-downgrade"}
                  style={{width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.3s ease'}} 
                  onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                  onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                />
              </a>
            ) : (
              media.url.includes('youtube.com/watch') || media.url.includes('youtu.be') ? (
                <div style={{ position: 'relative', width: '100%', paddingTop: '56.25%' }}>
                  <iframe
                    style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
                    src={`https://www.youtube.com/embed/${media.url.includes('watch?v=') ? media.url.split('v=')[1].split('&')[0] : media.url.split('youtu.be/')[1].split('?')[0]}`}
                    title={media.title}
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  ></iframe>
                </div>
              ) : (
                <a href={media.url} target="_blank" rel="noopener noreferrer" className="media-placeholder media-video">
                  <span style={{background: 'rgba(0,0,0,0.6)', padding: '8px 16px', borderRadius: '50px', fontSize: '0.9rem', color: '#fff', backdropFilter: 'blur(4px)'}}>
                    ▶️ 播放影片
                  </span>
                </a>
              )
            )}
            
            <div style={{ padding: '1.5rem' }}>
              <h4 style={{ margin: '0 0 10px 0', fontSize: '1.1rem', color: 'var(--color-text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {media.title || '無標題'}
              </h4>
              <p style={{ margin: '0', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>發布於: {media.upload_date || '未知'}</p>
              <div style={{ display: 'inline-block', marginTop: '1rem', padding: '4px 12px', background: 'var(--color-primary)', borderRadius: '50px', fontSize: '0.75rem', color: '#fff', fontWeight: '600' }}>
                {media.platform_source}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MediaGallery;