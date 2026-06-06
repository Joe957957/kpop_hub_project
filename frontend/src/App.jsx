import { useState, useContext } from 'react';
import './index.css';
import ArtistSearch from './components/ArtistSearch';
import MediaGallery from './components/MediaGallery';
import Favorites from './components/Favorites';
import AdminPanel from './components/AdminPanel';
import Auth from './components/Auth';
import { AuthProvider, AuthContext } from './context/AuthContext';

function MainApp() {
  const [activeTab, setActiveTab] = useState('artists');
  const { currentUser, logout } = useContext(AuthContext);

  const renderContent = () => {
    switch (activeTab) {
      case 'artists':
        return <ArtistSearch />;
      case 'gallery':
        return <MediaGallery />;
      case 'favorites':
        return <Favorites />;
      case 'admin':
        return <AdminPanel />;
      default:
        return <ArtistSearch />;
    }
  };
  
  return (
    <div className="app-container">
      <header className="app-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', maxWidth: '800px', margin: '0 auto', paddingBottom: '1rem' }}>
          <div>
            <h1 className="app-logo" style={{ marginBottom: '0.2rem' }}>K-Pop Hub</h1>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', margin: 0 }}>全方位偶像資訊與多媒體整合系統</p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={{ margin: '0 0 0.5rem 0', fontWeight: '600', color: 'var(--color-primary)' }}>
              👋 歡迎, {currentUser.username} {currentUser.role === 'admin' && '(管理員)'}
            </p>
            <button onClick={logout} className="btn-secondary" style={{ padding: '4px 12px', fontSize: '0.8rem' }}>登出</button>
          </div>
        </div>
        
        <div className="tabs-container" style={{ marginTop: '1rem' }}>
          <button 
            onClick={() => setActiveTab('artists')} 
            className={`tab-btn ${activeTab === 'artists' ? 'active' : ''}`}
          >
            偶像與團體檢索
          </button>
          <button 
            className={`tab-btn ${activeTab === 'gallery' ? 'active' : ''}`}
            onClick={() => setActiveTab('gallery')}
          >
            多媒體藝廊
          </button>
          <button 
            className={`tab-btn ${activeTab === 'favorites' ? 'active' : ''}`}
            onClick={() => setActiveTab('favorites')}
          >
            個人收藏
          </button>
          {currentUser.role === 'admin' && (
            <button 
              className={`tab-btn ${activeTab === 'admin' ? 'active' : ''}`}
              onClick={() => setActiveTab('admin')}
            >
              系統後台
            </button>
          )}
        </div>
      </header>

      <main className="animate-fade-in">
        {renderContent()}
      </main>
    </div>
  );
}

const AppWrapper = () => {
  const { currentUser } = useContext(AuthContext);
  return currentUser ? <MainApp /> : <Auth />;
};

function App() {
  return (
    <AuthProvider>
      <AppWrapper />
    </AuthProvider>
  );
}

export default App;
