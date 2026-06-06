import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';

const API_BASE = 'http://127.0.0.1:8000/api';

const Favorites = () => {
  const { currentUser } = useContext(AuthContext);
  const [favoriteArtists, setFavoriteArtists] = useState([]);
  const [favoriteGroups, setFavoriteGroups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (msg, isError = false) => {
    setToast({ msg, isError });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchFavorites = async () => {
    setLoading(true);
    try {
      const [ar, gr] = await Promise.all([
        axios.get(`${API_BASE}/favorites/artists/?user_id=${currentUser.user_id}`),
        axios.get(`${API_BASE}/favorites/groups/?user_id=${currentUser.user_id}`)
      ]);
      setFavoriteArtists(ar.data);
      setFavoriteGroups(gr.data);
    } catch (e) { showToast('無法載入收藏清單', true); }
    finally { setLoading(false); }
  };

  useEffect(() => { 
    if (currentUser) {
      fetchFavorites(); 
    }
  }, [currentUser]);

  const removeArtist = async (id) => {
    try {
      await axios.delete(`${API_BASE}/favorites/artists/${id}/?user_id=${currentUser.user_id}`);
      setFavoriteArtists(prev => prev.filter(a => a.artist_id !== id));
      showToast('已移除藝人收藏');
    } catch (e) { showToast('移除失敗', true); }
  };

  const removeGroup = async (id) => {
    try {
      await axios.delete(`${API_BASE}/favorites/groups/${id}/?user_id=${currentUser.user_id}`);
      setFavoriteGroups(prev => prev.filter(g => g.group_id !== id));
      showToast('已移除團體收藏');
    } catch (e) { showToast('移除失敗', true); }
  };

  const tagStyle = (isActive) => ({
    display: 'inline-block',
    padding: '2px 10px',
    borderRadius: '50px',
    fontSize: '0.75rem',
    fontWeight: '700',
    background: isActive ? 'rgba(46,204,113,0.15)' : 'rgba(180,180,180,0.15)',
    color: isActive ? '#27ae60' : '#999',
    border: `1px solid ${isActive ? '#27ae60' : '#ccc'}`,
    marginLeft: '6px',
  });

  return (
    <div>
      {toast && <div className={`toast-banner ${toast.isError ? 'error' : ''}`}>{toast.msg}</div>}

      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '2rem', color: 'var(--color-primary)' }}>♥ 我的個人收藏</h2>
        <p style={{ color: 'var(--color-text-muted)' }}>管理您喜愛的偶像與團體</p>
      </div>

      {loading && <p style={{ textAlign: 'center' }}>載入中...</p>}

      {!loading && (
        <>
          <h3 style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: '0.5rem', marginBottom: '1rem' }}>
            收藏的藝人 ({favoriteArtists.length})
          </h3>
          {favoriteArtists.length === 0 ? (
            <p style={{ color: 'var(--color-text-muted)', marginBottom: '2rem' }}>
              尚未收藏任何藝人。前往「偶像與團體檢索」頁面點擊「♥ 收藏」即可加入！
            </p>
          ) : (
            <div className="cards-grid" style={{ marginBottom: '3rem' }}>
              {favoriteArtists.map((artist, index) => (
                <div key={artist.artist_id} className="glass-panel animate-fade-in" style={{ animationDelay: `${index * 0.08}s` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                    <h3 style={{ color: 'var(--color-primary)', fontSize: '1.3rem', margin: 0 }}>{artist.stage_name}</h3>
                    <span style={tagStyle(artist.is_active)}>{artist.is_active ? '活躍' : '非活躍'}</span>
                  </div>
                  <div style={{ color: 'var(--color-text-muted)', fontSize: '0.88rem', marginBottom: '1rem' }}>
                    <p style={{ margin: '3px 0' }}><strong>本名：</strong>{artist.real_name || '未提供'}</p>
                    <p style={{ margin: '3px 0' }}><strong>經紀公司：</strong>{artist.agency || '未提供'}</p>
                    {artist.favorited_at && (
                      <p style={{ margin: '6px 0 0 0', fontSize: '0.78rem', opacity: 0.6 }}>
                        ⏰ 收藏於 {new Date(artist.favorited_at).toLocaleString('zh-TW')}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => removeArtist(artist.artist_id)}
                    className="btn-secondary"
                    style={{ width: '100%', borderColor: '#e74c3c', color: '#e74c3c' }}
                  >
                    🗑️ 移除收藏
                  </button>
                </div>
              ))}
            </div>
          )}

          <h3 style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: '0.5rem', marginBottom: '1rem' }}>
            收藏的團體 ({favoriteGroups.length})
          </h3>
          {favoriteGroups.length === 0 ? (
            <p style={{ color: 'var(--color-text-muted)' }}>
              尚未收藏任何團體。
            </p>
          ) : (
            <div className="cards-grid">
              {favoriteGroups.map((group, index) => (
                <div key={group.group_id} className="glass-panel animate-fade-in" style={{ animationDelay: `${index * 0.08}s` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                    <h3 style={{ color: 'var(--color-primary)', fontSize: '1.3rem', margin: 0 }}>{group.group_name}</h3>
                    <span style={tagStyle(group.is_active)}>{group.is_active ? '現役' : '已解散'}</span>
                  </div>
                  <div style={{ color: 'var(--color-text-muted)', fontSize: '0.88rem', marginBottom: '1rem' }}>
                    <p style={{ margin: '3px 0' }}><strong>經紀公司：</strong>{group.agency || '未提供'}</p>
                    <p style={{ margin: '3px 0' }}><strong>出道日期：</strong>{group.debut_date || '未提供'}</p>
                    {group.favorited_at && (
                      <p style={{ margin: '6px 0 0 0', fontSize: '0.78rem', opacity: 0.6 }}>
                        ⏰ 收藏於 {new Date(group.favorited_at).toLocaleString('zh-TW')}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => removeGroup(group.group_id)}
                    className="btn-secondary"
                    style={{ width: '100%', borderColor: '#e74c3c', color: '#e74c3c' }}
                  >
                    🗑️ 移除收藏
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Favorites;
