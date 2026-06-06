import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://127.0.0.1:8000/api';

const TABS = [
  { id: 'manage_artists', label: '🗂️ 管理藝人' },
  { id: 'scrape_artist', label: '🔍 採集藝人' },
  { id: 'scrape_group', label: '🔍 採集團體' },
  { id: 'scrape_media', label: '🖼️ 採集媒體' },
  { id: 'add_artist', label: '➕ 新增藝人' },
  { id: 'add_media', label: '➕ 新增媒體' },
  { id: 'edit_media', label: '✏️ 編輯/停用媒體' },
  { id: 'logs', label: '📋 操作日誌' },
];

const AdminPanel = () => {
  const [activeTab, setActiveTab] = useState('manage_artists');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [logs, setLogs] = useState([]);
  const [allArtists, setAllArtists] = useState([]);
  const [artistSearchKw, setArtistSearchKw] = useState('');

  // Scrape Artist
  const [igHandle, setIgHandle] = useState('');
  const [stageName, setStageName] = useState('');
  const [agency, setAgency] = useState('');

  // Scrape Group
  const [groupName, setGroupName] = useState('');
  const [groupAgency, setGroupAgency] = useState('');
  const [groupDebutDate, setGroupDebutDate] = useState('');

  // Scrape Media
  const [artistIdForMedia, setArtistIdForMedia] = useState('');

  // Add Artist
  const [newArtistStage, setNewArtistStage] = useState('');
  const [newArtistReal, setNewArtistReal] = useState('');
  const [newArtistBirth, setNewArtistBirth] = useState('');
  const [newArtistAgency, setNewArtistAgency] = useState('');
  const [newArtistDesc, setNewArtistDesc] = useState('');

  // Add Media
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaType, setMediaType] = useState('image');
  const [mediaPlatform, setMediaPlatform] = useState('Instagram');
  const [mediaTitle, setMediaTitle] = useState('');
  const [mediaArtistId, setMediaArtistId] = useState('');
  const [mediaGroupId, setMediaGroupId] = useState('');
  const [mediaUploadDate, setMediaUploadDate] = useState('');

  // Edit Media
  const [editMediaId, setEditMediaId] = useState('');
  const [editMediaUrl, setEditMediaUrl] = useState('');

  const showMsg = (text, isError = false) => {
    setMessage({ text, isError });
    setTimeout(() => setMessage(null), 4000);
  };

  const fetchLogs = async () => {
    try {
      const res = await axios.get(`${API_BASE}/admin/logs/`);
      setLogs(res.data);
    } catch (e) { setLogs([]); }
  };

  const fetchAllArtists = async () => {
    try {
      const res = await axios.get(`${API_BASE}/admin/artists/`);
      setAllArtists(res.data);
    } catch (e) { setAllArtists([]); }
  };

  useEffect(() => {
    if (activeTab === 'logs') fetchLogs();
    if (activeTab === 'manage_artists') fetchAllArtists();
  }, [activeTab]);

  const handleDeleteArtist = async (id, name) => {
    if (!window.confirm(`確定要刪除藝人「${name}」嗎？此操作無法復原！`)) return;
    try {
      await axios.delete(`${API_BASE}/admin/artists/${id}/`);
      showMsg(`✅ 已刪除藝人：${name}`);
      setAllArtists(prev => prev.filter(a => a.artist_id !== id));
    } catch (e) { showMsg(`❌ 刪除失敗：${e.response?.data?.error || e.message}`, true); }
  };

  const handleScrapeArtist = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      const res = await axios.post(`${API_BASE}/admin/scrape/artists/`, { ig_handle: igHandle, stage_name: stageName, agency });
      showMsg(`✅ 採集成功！藝人 ID: ${res.data.artist_id}，藝名: ${res.data.stage_name}`);
      setIgHandle(''); setStageName(''); setAgency('');
    } catch (e) { showMsg(`❌ ${e.response?.data?.error || e.message}`, true); }
    finally { setLoading(false); }
  };

  const handleScrapeGroup = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      const res = await axios.post(`${API_BASE}/admin/scrape/groups/`, { group_name: groupName, agency: groupAgency, debut_date: groupDebutDate || null });
      showMsg(`✅ 成功！團體 ID: ${res.data.group_id}，名稱: ${res.data.group_name}`);
      setGroupName(''); setGroupAgency(''); setGroupDebutDate('');
    } catch (e) { showMsg(`❌ ${e.response?.data?.error || e.message}`, true); }
    finally { setLoading(false); }
  };

  const handleScrapeMedia = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      await axios.post(`${API_BASE}/admin/scrape/media/`, { artist_id: artistIdForMedia });
      showMsg('✅ 多媒體採集任務已執行完畢！');
      setArtistIdForMedia('');
    } catch (e) { showMsg(`❌ ${e.response?.data?.error || e.message}`, true); }
    finally { setLoading(false); }
  };

  const handleAddArtist = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      const payload = { stage_name: newArtistStage, real_name: newArtistReal || null, birth_date: newArtistBirth || null, agency: newArtistAgency || null, description: newArtistDesc || null };
      const res = await axios.post(`${API_BASE}/admin/artists/`, payload);
      showMsg(`✅ 藝人新增成功！ID: ${res.data.artist_id}`);
      setNewArtistStage(''); setNewArtistReal(''); setNewArtistBirth(''); setNewArtistAgency(''); setNewArtistDesc('');
    } catch (e) { showMsg(`❌ ${e.response?.data?.stage_name?.[0] || e.response?.data?.error || e.message}`, true); }
    finally { setLoading(false); }
  };

  const handleAddMedia = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      const payload = { url: mediaUrl, media_type: mediaType, platform_source: mediaPlatform, title: mediaTitle || null, upload_date: mediaUploadDate || null,
        artist: mediaArtistId || null, group: mediaGroupId || null };
      const res = await axios.post(`${API_BASE}/admin/media/`, payload);
      showMsg(`✅ 多媒體新增成功！ID: ${res.data.media_id}`);
      setMediaUrl(''); setMediaTitle(''); setMediaArtistId(''); setMediaGroupId(''); setMediaUploadDate('');
    } catch (e) { showMsg(`❌ ${e.response?.data?.error || JSON.stringify(e.response?.data) || e.message}`, true); }
    finally { setLoading(false); }
  };

  const handleEditMedia = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      await axios.put(`${API_BASE}/admin/media/${editMediaId}/`, { url: editMediaUrl });
      showMsg(`✅ 媒體 ID ${editMediaId} 更新成功！`);
      setEditMediaId(''); setEditMediaUrl('');
    } catch (e) { showMsg(`❌ ${e.response?.data?.error || e.message}`, true); }
    finally { setLoading(false); }
  };

  const handleDeleteMedia = async () => {
    if (!editMediaId) return;
    if (!window.confirm(`確定要刪除媒體 ID: ${editMediaId} 嗎？`)) return;
    setLoading(true);
    try {
      await axios.delete(`${API_BASE}/admin/media/${editMediaId}/`);
      showMsg(`✅ 媒體 ID ${editMediaId} 已刪除！`);
      setEditMediaId(''); setEditMediaUrl('');
    } catch (e) { showMsg(`❌ ${e.response?.data?.error || e.message}`, true); }
    finally { setLoading(false); }
  };

  const inputStyle = { width: '100%', borderRadius: '8px', marginTop: '0.5rem' };
  const labelStyle = { display: 'block', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginTop: '1rem' };
  const actionTypeColor = { C: '#27ae60', R: '#3498db', U: '#f39c12', D: '#e74c3c' };
  const actionTypeLabel = { C: '新增', R: '查詢', U: '更新', D: '刪除' };

  const filteredArtists = allArtists.filter(a =>
    a.stage_name.toLowerCase().includes(artistSearchKw.toLowerCase()) ||
    (a.real_name || '').toLowerCase().includes(artistSearchKw.toLowerCase()) ||
    (a.agency || '').toLowerCase().includes(artistSearchKw.toLowerCase())
  );

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '2rem', color: 'var(--color-primary)' }}>⚙️ 系統控制後台</h2>
        <p style={{ color: 'var(--color-text-muted)' }}>管理自動化採集、資料新增與稽核日誌</p>
      </div>

      {message && (
        <div style={{ padding: '1rem', marginBottom: '1.5rem', borderRadius: '10px',
          background: message.isError ? 'rgba(231,76,60,0.1)' : 'rgba(39,174,96,0.1)',
          color: message.isError ? '#e74c3c' : '#27ae60',
          border: `1px solid ${message.isError ? '#e74c3c' : '#27ae60'}` }}>
          {message.text}
        </div>
      )}

      {/* Sub-tabs */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '2rem' }}>
        {TABS.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            style={{ padding: '0.5rem 1rem', borderRadius: '50px', border: 'none', cursor: 'pointer', fontWeight: '600', fontSize: '0.85rem',
              background: activeTab === tab.id ? 'var(--color-primary)' : 'var(--color-surface)',
              color: activeTab === tab.id ? '#fff' : 'var(--color-text-muted)',
              transition: 'all 0.2s' }}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* 管理藝人列表 */}
      {activeTab === 'manage_artists' && (
        <div className="glass-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ margin: 0 }}>藝人資料管理（刪除重複筆資料）</h3>
            <button onClick={fetchAllArtists} className="btn-secondary" style={{ fontSize: '0.8rem', padding: '4px 14px' }}>🔄 重新整理</button>
          </div>
          <input
            type="text" className="search-input"
            style={{ marginBottom: '1rem', borderRadius: '8px' }}
            placeholder="搜尋藝名、本名或經紀公司..."
            value={artistSearchKw}
            onChange={e => setArtistSearchKw(e.target.value)}
          />
          <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>共 {filteredArtists.length} 筆</p>
          {filteredArtists.length === 0 && allArtists.length === 0 && <p style={{ color: 'var(--color-text-muted)' }}>載入中...</p>}
          {filteredArtists.map(artist => (
            <div key={artist.artist_id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '10px 0', borderBottom: '1px solid var(--color-border)', gap: '1rem' }}>
              <div style={{ flex: 1, fontSize: '0.9rem' }}>
                <span style={{ background: 'var(--color-primary)', color: '#fff', borderRadius: '4px', padding: '1px 6px', fontSize: '0.75rem', marginRight: '8px' }}>
                  ID:{artist.artist_id}
                </span>
                <strong>{artist.stage_name}</strong>
                {artist.real_name && <span style={{ marginLeft: '6px', color: 'var(--color-text-muted)' }}>({artist.real_name})</span>}
                <span style={{ marginLeft: '10px', fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{artist.agency || '無公司'}</span>
                {artist.source_id && <span style={{ marginLeft: '8px', fontSize: '0.75rem', color: '#a0a0a0' }}>📎 {artist.source_id}</span>}
              </div>
              <button
                onClick={() => handleDeleteArtist(artist.artist_id, artist.stage_name)}
                className="btn-secondary"
                style={{ borderColor: '#e74c3c', color: '#e74c3c', fontSize: '0.8rem', padding: '4px 12px', whiteSpace: 'nowrap' }}>
                🗑️ 刪除
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 採集藝人 */}
      {activeTab === 'scrape_artist' && (
        <div className="glass-panel">
          <h3 style={{ marginBottom: '0.5rem' }}>爬蟲採集 — 藝人資料 (F4.1)</h3>
          <div style={{ background: 'rgba(46,204,113,0.08)', border: '1px solid rgba(46,204,113,0.3)', borderRadius: '8px', padding: '1rem', marginBottom: '1.5rem', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
            <strong>✅ 全自動採集：</strong>只需填入藝名與經紀公司，爬蟲會自動搜尋 <strong>kprofiles.com</strong> 並抓取生日、本名、個人簡介等詳細資料，無需手動找網址！
          </div>
          <form onSubmit={handleScrapeArtist}>
            <label style={labelStyle}>藝名 (必填)</label>
            <input required type="text" className="search-input" style={inputStyle} value={stageName} onChange={e => { setStageName(e.target.value); setIgHandle(''); }} placeholder="例如: IU、Hanni、Karina..." />
            <label style={labelStyle}>經紀公司</label>
            <input type="text" className="search-input" style={inputStyle} value={agency} onChange={e => setAgency(e.target.value)} placeholder="例如: EDAM Entertainment（可留空）" />
            <button type="submit" className="btn-primary" disabled={loading} style={{ marginTop: '1.5rem', width: '100%' }}>
              {loading ? '🔄 爬蟲搜尋中，請稍候...' : '🚀 啟動爬蟲採集'}
            </button>
          </form>
        </div>
      )}

      {/* 採集團體 */}
      {activeTab === 'scrape_group' && (
        <div className="glass-panel">
          <h3 style={{ marginBottom: '1rem' }}>爬蟲採集 — 團體資料 (F4.2)</h3>
          <form onSubmit={handleScrapeGroup}>
            <label style={labelStyle}>團體名稱 (必填)</label>
            <input required type="text" className="search-input" style={inputStyle} value={groupName} onChange={e => setGroupName(e.target.value)} placeholder="例如: NewJeans" />
            <label style={labelStyle}>經紀公司</label>
            <input type="text" className="search-input" style={inputStyle} value={groupAgency} onChange={e => setGroupAgency(e.target.value)} placeholder="例如: ADOR" />
            <label style={labelStyle}>出道日期</label>
            <input type="date" className="search-input" style={inputStyle} value={groupDebutDate} onChange={e => setGroupDebutDate(e.target.value)} />
            <button type="submit" className="btn-primary" disabled={loading} style={{ marginTop: '1.5rem', width: '100%' }}>
              {loading ? '執行中...' : '採集/更新團體'}
            </button>
          </form>
        </div>
      )}

      {/* 採集媒體 */}
      {activeTab === 'scrape_media' && (
        <div className="glass-panel">
          <h3 style={{ marginBottom: '0.5rem' }}>爬蟲採集 — 多媒體資源 (F4.3)</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '1.5rem' }}>爬蟲會從 kprofiles 頁面抓取圖片，並加入 YouTube MV 搜尋連結。</p>
          <form onSubmit={handleScrapeMedia}>
            <label style={labelStyle}>目標藝人 ID (必填)</label>
            <input required type="number" className="search-input" style={inputStyle} value={artistIdForMedia} onChange={e => setArtistIdForMedia(e.target.value)} placeholder="請輸入藝人資料庫 ID（可在管理藝人頁籤中查閱）" />
            <button type="submit" className="btn-primary" disabled={loading} style={{ marginTop: '1.5rem', width: '100%' }}>
              {loading ? '🔄 抓取中...' : '🖼️ 抓取多媒體資料'}
            </button>
          </form>
        </div>
      )}

      {/* 手動新增藝人 */}
      {activeTab === 'add_artist' && (
        <div className="glass-panel">
          <h3 style={{ marginBottom: '1rem' }}>手動新增藝人 (UC-06)</h3>
          <form onSubmit={handleAddArtist}>
            <label style={labelStyle}>藝名 (必填)</label>
            <input required type="text" className="search-input" style={inputStyle} value={newArtistStage} onChange={e => setNewArtistStage(e.target.value)} placeholder="藝名" />
            <label style={labelStyle}>本名</label>
            <input type="text" className="search-input" style={inputStyle} value={newArtistReal} onChange={e => setNewArtistReal(e.target.value)} placeholder="本名（可留空）" />
            <label style={labelStyle}>生日</label>
            <input type="date" className="search-input" style={inputStyle} value={newArtistBirth} onChange={e => setNewArtistBirth(e.target.value)} />
            <label style={labelStyle}>經紀公司</label>
            <input type="text" className="search-input" style={inputStyle} value={newArtistAgency} onChange={e => setNewArtistAgency(e.target.value)} placeholder="經紀公司" />
            <label style={labelStyle}>簡介</label>
            <textarea className="search-input" style={{ ...inputStyle, minHeight: '80px', resize: 'vertical' }} value={newArtistDesc} onChange={e => setNewArtistDesc(e.target.value)} placeholder="藝人簡介（可留空）" />
            <button type="submit" className="btn-primary" disabled={loading} style={{ marginTop: '1.5rem', width: '100%' }}>
              {loading ? '新增中...' : '新增藝人'}
            </button>
          </form>
        </div>
      )}

      {/* 手動新增媒體 */}
      {activeTab === 'add_media' && (
        <div className="glass-panel">
          <h3 style={{ marginBottom: '1rem' }}>手動新增多媒體資源 (UC-07)</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>注意：藝人 ID 和團體 ID 只能填入其中一個。</p>
          <form onSubmit={handleAddMedia}>
            <label style={labelStyle}>媒體 URL (必填)</label>
            <input required type="url" className="search-input" style={inputStyle} value={mediaUrl} onChange={e => setMediaUrl(e.target.value)} placeholder="https://..." />
            <label style={labelStyle}>媒體類型</label>
            <select className="search-input" style={inputStyle} value={mediaType} onChange={e => setMediaType(e.target.value)}>
              <option value="image">圖片 (image)</option>
              <option value="video">影片 (video)</option>
            </select>
            <label style={labelStyle}>來源平台</label>
            <select className="search-input" style={inputStyle} value={mediaPlatform} onChange={e => setMediaPlatform(e.target.value)}>
              <option value="Instagram">Instagram</option>
              <option value="Weverse">Weverse</option>
              <option value="YouTube">YouTube</option>
              <option value="Berriz">Berriz</option>
            </select>
            <label style={labelStyle}>標題</label>
            <input type="text" className="search-input" style={inputStyle} value={mediaTitle} onChange={e => setMediaTitle(e.target.value)} placeholder="媒體標題（可留空）" />
            <label style={labelStyle}>上傳日期</label>
            <input type="date" className="search-input" style={inputStyle} value={mediaUploadDate} onChange={e => setMediaUploadDate(e.target.value)} />
            <label style={labelStyle}>歸屬藝人 ID（與團體 ID 二擇一）</label>
            <input type="number" className="search-input" style={inputStyle} value={mediaArtistId} onChange={e => { setMediaArtistId(e.target.value); if (e.target.value) setMediaGroupId(''); }} placeholder="藝人 ID" />
            <label style={labelStyle}>歸屬團體 ID（與藝人 ID 二擇一）</label>
            <input type="number" className="search-input" style={inputStyle} value={mediaGroupId} onChange={e => { setMediaGroupId(e.target.value); if (e.target.value) setMediaArtistId(''); }} placeholder="團體 ID" />
            <button type="submit" className="btn-primary" disabled={loading} style={{ marginTop: '1.5rem', width: '100%' }}>
              {loading ? '新增中...' : '新增多媒體資源'}
            </button>
          </form>
        </div>
      )}

      {/* 編輯/停用媒體 */}
      {activeTab === 'edit_media' && (
        <div className="glass-panel">
          <h3 style={{ marginBottom: '1rem' }}>編輯 / 停用媒體 (UC-05, F5.1 & F5.2)</h3>
          <form onSubmit={handleEditMedia}>
            <label style={labelStyle}>媒體 ID (必填)</label>
            <input required type="number" className="search-input" style={inputStyle} value={editMediaId} onChange={e => setEditMediaId(e.target.value)} placeholder="輸入要修改的媒體 ID" />
            <label style={labelStyle}>新 URL（修改為此連結）</label>
            <input type="url" className="search-input" style={inputStyle} value={editMediaUrl} onChange={e => setEditMediaUrl(e.target.value)} placeholder="https://... （留空則不修改 URL）" />
            <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
              <button type="submit" className="btn-primary" disabled={loading} style={{ flex: 1 }}>
                {loading ? '更新中...' : '✏️ 更新 URL'}
              </button>
              <button type="button" onClick={handleDeleteMedia} disabled={loading}
                className="btn-secondary"
                style={{ flex: 1, borderColor: '#e74c3c', color: '#e74c3c' }}>
                🗑️ 刪除此媒體
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 操作日誌 */}
      {activeTab === 'logs' && (
        <div className="glass-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ margin: 0 }}>系統操作日誌 (F5.3, UC-05)</h3>
            <button onClick={fetchLogs} className="btn-secondary" style={{ fontSize: '0.8rem', padding: '4px 12px' }}>重新整理</button>
          </div>
          {logs.length === 0 ? <p style={{ color: 'var(--color-text-muted)' }}>尚無操作紀錄。</p> : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--color-border)' }}>
                    {['Log ID', '管理員', '操作', '資料表', '記錄 ID', '異動前', '異動後', '時間'].map(h => (
                      <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: 'var(--color-text-muted)', fontWeight: '600' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {logs.map(log => (
                    <tr key={log.log_id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <td style={{ padding: '8px 12px' }}>{log.log_id}</td>
                      <td style={{ padding: '8px 12px' }}>{log.admin_username}</td>
                      <td style={{ padding: '8px 12px' }}>
                        <span style={{ background: actionTypeColor[log.action_type] + '22', color: actionTypeColor[log.action_type], padding: '2px 8px', borderRadius: '4px', fontWeight: '700' }}>
                          {actionTypeLabel[log.action_type]}
                        </span>
                      </td>
                      <td style={{ padding: '8px 12px' }}>{log.target_table}</td>
                      <td style={{ padding: '8px 12px' }}>{log.target_id}</td>
                      <td style={{ padding: '8px 12px', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{log.old_value || '-'}</td>
                      <td style={{ padding: '8px 12px', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{log.new_value || '-'}</td>
                      <td style={{ padding: '8px 12px', whiteSpace: 'nowrap' }}>{new Date(log.action_time).toLocaleString('zh-TW')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminPanel;
