import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';

const API_BASE = 'http://127.0.0.1:8000/api';

const ArtistSearch = () => {
  const { currentUser } = useContext(AuthContext);
  const [keyword, setKeyword] = useState('');
  const [artists, setArtists] = useState([]);
  const [groups, setGroups] = useState([]);
  const [artistNext, setArtistNext] = useState(null);
  const [artistPrev, setArtistPrev] = useState(null);
  const [groupNext, setGroupNext] = useState(null);
  const [groupPrev, setGroupPrev] = useState(null);
  const [loadingArtists, setLoadingArtists] = useState(false);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [expandedArtist, setExpandedArtist] = useState(null); // 展開藝人所屬團體
  const [expandedGroup, setExpandedGroup] = useState(null);   // 展開團體所有成員
  const [artistGroups, setArtistGroups] = useState({});
  const [groupMembers, setGroupMembers] = useState({});

  const showToast = (message, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchArtists = async (url) => {
    setLoadingArtists(true);
    try {
      const res = await axios.get(url);
      setArtists(res.data.results || res.data);
      setArtistNext(res.data.next || null);
      setArtistPrev(res.data.previous || null);
    } catch (err) {
      setError('無法取得藝人資料');
    } finally {
      setLoadingArtists(false);
    }
  };

  const fetchGroups = async (url) => {
    setLoadingGroups(true);
    try {
      const res = await axios.get(url);
      setGroups(res.data.results || res.data);
      setGroupNext(res.data.next || null);
      setGroupPrev(res.data.previous || null);
    } catch (err) {
      setError('無法取得團體資料');
    } finally {
      setLoadingGroups(false);
    }
  };

  const fetchAllData = (searchKeyword = '') => {
    setError(null);
    setExpandedArtist(null);
    setExpandedGroup(null);
    const q = encodeURIComponent(searchKeyword);
    fetchArtists(`${API_BASE}/artists/?keyword=${q}`);
    fetchGroups(`${API_BASE}/groups/?keyword=${q}`);
  };

  useEffect(() => { fetchAllData(); }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchAllData(keyword);
  };

  const toggleArtistGroups = async (artistId) => {
    if (expandedArtist === artistId) {
      setExpandedArtist(null);
      return;
    }
    setExpandedArtist(artistId);
    if (!artistGroups[artistId]) {
      try {
        const res = await axios.get(`${API_BASE}/artists/${artistId}/groups/`);
        setArtistGroups(prev => ({ ...prev, [artistId]: res.data }));
      } catch (e) { console.error(e); }
    }
  };

  const toggleGroupMembers = async (groupId) => {
    if (expandedGroup === groupId) {
      setExpandedGroup(null);
      return;
    }
    setExpandedGroup(groupId);
    if (!groupMembers[groupId]) {
      try {
        const res = await axios.get(`${API_BASE}/groups/${groupId}/members/`);
        setGroupMembers(prev => ({ ...prev, [groupId]: res.data }));
      } catch (e) { console.error(e); }
    }
  };

  const addFavoriteArtist = async (id) => {
    try {
      await axios.post(`${API_BASE}/favorites/artists/`, { user_id: currentUser.user_id, artist_id: id });
      showToast('🎉 成功加入藝人收藏！');
    } catch (e) {
      showToast('已在收藏內或發生錯誤', true);
    }
  };

  const addFavoriteGroup = async (id) => {
    try {
      await axios.post(`${API_BASE}/favorites/groups/`, { user_id: currentUser.user_id, group_id: id });
      showToast('🎉 成功加入團體收藏！');
    } catch (e) {
      showToast('已在收藏內或發生錯誤', true);
    }
  };

  const tagStyle = (isCurrent) => ({
    display: 'inline-block',
    padding: '2px 10px',
    borderRadius: '50px',
    fontSize: '0.75rem',
    fontWeight: '700',
    background: isCurrent ? 'rgba(46,204,113,0.15)' : 'rgba(180,180,180,0.15)',
    color: isCurrent ? '#27ae60' : '#999',
    border: `1px solid ${isCurrent ? '#27ae60' : '#ccc'}`,
    marginLeft: '6px',
  });

  return (
    <div>
      {toast && <div className={`toast-banner ${toast.isError ? 'error' : ''}`}>{toast.message}</div>}

      <form className="search-container" onSubmit={handleSearch}>
        <input
          type="text"
          className="search-input"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="搜尋藝名、本名、團體名稱或經紀公司..."
        />
        <button type="submit" className="btn-primary">搜尋</button>
      </form>

      {error && <p style={{ color: 'var(--color-secondary)', textAlign: 'center' }}>發生錯誤: {error}</p>}

      {/* 藝人區塊 */}
      <h2 style={{ marginTop: '2rem', marginBottom: '1rem', borderBottom: '2px solid var(--color-primary)', paddingBottom: '0.5rem', display: 'inline-block' }}>
        藝人 (Artists)
      </h2>
      {loadingArtists ? <p>資料載入中...</p> : (
        <>
          {artists.length === 0 ? <p>沒有找到符合的藝人。</p> : (
            <div className="cards-grid">
              {artists.map((artist, index) => (
                <div key={artist.artist_id} className="glass-panel animate-fade-in" style={{ animationDelay: `${index * 0.08}s` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                    <h3 style={{ color: 'var(--color-primary)', fontSize: '1.4rem', margin: 0 }}>{artist.stage_name}</h3>
                    <span style={tagStyle(artist.is_active)}>{artist.is_active ? '活躍' : '非活躍'}</span>
                  </div>
                  <div style={{ marginBottom: '1rem', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
                    <p style={{ margin: '4px 0' }}><strong>本名：</strong>{artist.real_name || '未提供'}</p>
                    <p style={{ margin: '4px 0' }}><strong>生日：</strong>{artist.birth_date || '未提供'}</p>
                    <p style={{ margin: '4px 0' }}><strong>經紀公司：</strong>{artist.agency || '未提供'}</p>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button onClick={() => addFavoriteArtist(artist.artist_id)} className="btn-secondary" style={{ flex: 1 }}>
                      ♥ 收藏
                    </button>
                    <button
                      onClick={() => toggleArtistGroups(artist.artist_id)}
                      className="btn-secondary"
                      style={{ flex: 1, borderColor: '#6c5ce7', color: '#6c5ce7' }}
                    >
                      {expandedArtist === artist.artist_id ? '▲ 收起' : '▼ 所屬團體'}
                    </button>
                  </div>

                  {/* 所屬團體展開列表 */}
                  {expandedArtist === artist.artist_id && (
                    <div style={{ marginTop: '1rem', borderTop: '1px solid var(--color-border)', paddingTop: '1rem' }}>
                      <p style={{ fontWeight: '700', fontSize: '0.85rem', marginBottom: '0.5rem', color: 'var(--color-text-muted)' }}>所屬團體歷史</p>
                      {!artistGroups[artist.artist_id] ? <p style={{ fontSize: '0.85rem' }}>載入中...</p> :
                        artistGroups[artist.artist_id].length === 0 ? <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>無團體記錄</p> :
                        artistGroups[artist.artist_id].map(g => (
                          <div key={g.group_id} style={{ padding: '6px 0', borderBottom: '1px dashed var(--color-border)', fontSize: '0.85rem' }}>
                            <strong>{g.group_name}</strong>
                            <span style={tagStyle(g.is_current)}>{g.is_current ? '現任' : '已離隊'}</span>
                            <div style={{ color: 'var(--color-text-muted)', marginTop: '2px' }}>
                              {g.role_in_group && <span>擔當：{g.role_in_group}　</span>}
                              <span>加入：{g.join_date}</span>
                              {g.leave_date && <span>　離隊：{g.leave_date}</span>}
                            </div>
                          </div>
                        ))
                      }
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          {(artistNext || artistPrev) && (
            <div className="pagination-controls">
              <button disabled={!artistPrev} onClick={() => fetchArtists(artistPrev)}>上一頁</button>
              <button disabled={!artistNext} onClick={() => fetchArtists(artistNext)}>下一頁</button>
            </div>
          )}
        </>
      )}

      {/* 團體區塊 */}
      <h2 style={{ marginTop: '3rem', marginBottom: '1rem', borderBottom: '2px solid var(--color-primary)', paddingBottom: '0.5rem', display: 'inline-block' }}>
        團體 (Groups)
      </h2>
      {loadingGroups ? <p>資料載入中...</p> : (
        <>
          {groups.length === 0 ? <p>沒有找到符合的團體。</p> : (
            <div className="cards-grid">
              {groups.map((group, index) => (
                <div key={group.group_id} className="glass-panel animate-fade-in" style={{ animationDelay: `${index * 0.08}s` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                    <h3 style={{ color: 'var(--color-primary)', fontSize: '1.4rem', margin: 0 }}>{group.group_name}</h3>
                    <span style={tagStyle(group.is_active)}>{group.is_active ? '現役' : '已解散'}</span>
                  </div>
                  <div style={{ marginBottom: '1rem', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
                    <p style={{ margin: '4px 0' }}><strong>經紀公司：</strong>{group.agency || '未提供'}</p>
                    <p style={{ margin: '4px 0' }}><strong>出道日期：</strong>{group.debut_date || '未提供'}</p>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button onClick={() => addFavoriteGroup(group.group_id)} className="btn-secondary" style={{ flex: 1 }}>
                      ♥ 收藏
                    </button>
                    <button
                      onClick={() => toggleGroupMembers(group.group_id)}
                      className="btn-secondary"
                      style={{ flex: 1, borderColor: '#6c5ce7', color: '#6c5ce7' }}
                    >
                      {expandedGroup === group.group_id ? '▲ 收起' : '▼ 查看成員'}
                    </button>
                  </div>

                  {/* 成員展開列表 */}
                  {expandedGroup === group.group_id && (
                    <div style={{ marginTop: '1rem', borderTop: '1px solid var(--color-border)', paddingTop: '1rem' }}>
                      <p style={{ fontWeight: '700', fontSize: '0.85rem', marginBottom: '0.5rem', color: 'var(--color-text-muted)' }}>成員列表（含歷任）</p>
                      {!groupMembers[group.group_id] ? <p style={{ fontSize: '0.85rem' }}>載入中...</p> :
                        groupMembers[group.group_id].length === 0 ? <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>無成員記錄</p> :
                        groupMembers[group.group_id].map(m => (
                          <div key={`${m.artist_id}-${m.join_date}`} style={{ padding: '6px 0', borderBottom: '1px dashed var(--color-border)', fontSize: '0.85rem' }}>
                            <strong>{m.stage_name}</strong>
                            {m.real_name && <span style={{ color: 'var(--color-text-muted)', marginLeft: '6px' }}>({m.real_name})</span>}
                            <span style={tagStyle(m.is_current)}>{m.is_current ? '現任成員' : '前成員'}</span>
                            <div style={{ color: 'var(--color-text-muted)', marginTop: '2px' }}>
                              {m.role_in_group && <span>擔當：{m.role_in_group}　</span>}
                              <span>加入：{m.join_date}</span>
                              {m.leave_date && <span>　離隊：{m.leave_date}</span>}
                            </div>
                          </div>
                        ))
                      }
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          {(groupNext || groupPrev) && (
            <div className="pagination-controls">
              <button disabled={!groupPrev} onClick={() => fetchGroups(groupPrev)}>上一頁</button>
              <button disabled={!groupNext} onClick={() => fetchGroups(groupNext)}>下一頁</button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ArtistSearch;