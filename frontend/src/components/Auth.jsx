import React, { useState, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import '../index.css';

const API_BASE = 'http://127.0.0.1:8000/api/auth';

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  
  const { login } = useContext(AuthContext);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isLogin) {
        // Login Request
        const res = await axios.post(`${API_BASE}/login/`, { username, password });
        login(res.data);
      } else {
        // Register Request
        const res = await axios.post(`${API_BASE}/register/`, { username, email, password });
        // Automatically log them in after registration
        login({
          user_id: res.data.user_id,
          username: username,
          role: 'user'
        });
      }
    } catch (err) {
      if (err.response && err.response.data && err.response.data.error) {
        setError(err.response.data.error);
      } else {
        setError(isLogin ? '登入失敗，請檢查帳號與密碼' : '註冊失敗，請重試');
      }
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setError(null);
    setUsername('');
    setEmail('');
    setPassword('');
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', padding: '2rem' }}>
      <div className="glass-panel animate-fade-in" style={{ maxWidth: '400px', width: '100%', padding: '3rem 2rem', textAlign: 'center' }}>
        <h1 style={{ color: 'var(--color-primary)', marginBottom: '0.5rem', fontSize: '2.5rem' }}>K-Pop Hub</h1>
        <p style={{ color: 'var(--color-text-muted)', marginBottom: '2rem' }}>全方位偶像資訊與多媒體整合系統</p>
        
        <h2 style={{ marginBottom: '1.5rem' }}>{isLogin ? '登入帳號' : '註冊新帳號'}</h2>
        
        {error && <div className="toast-banner error" style={{ position: 'relative', transform: 'none', marginBottom: '1.5rem', width: '100%', marginLeft: 0 }}>{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <input 
            type="text" 
            placeholder="帳號" 
            value={username} 
            onChange={(e) => setUsername(e.target.value)}
            className="search-input"
            required
            style={{ width: '100%' }}
          />
          {!isLogin && (
            <input 
              type="email" 
              placeholder="電子信箱" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)}
              className="search-input"
              required
              style={{ width: '100%' }}
            />
          )}
          <input 
            type="password" 
            placeholder="密碼" 
            value={password} 
            onChange={(e) => setPassword(e.target.value)}
            className="search-input"
            required
            style={{ width: '100%' }}
          />
          <button type="submit" className="tab-btn active" style={{ marginTop: '1rem', width: '100%' }} disabled={loading}>
            {loading ? '處理中...' : (isLogin ? '登入' : '註冊並自動登入')}
          </button>
        </form>

        <p style={{ marginTop: '2rem', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
          {isLogin ? '還沒有帳號嗎？' : '已經有帳號了？'}
          <button 
            type="button" 
            onClick={toggleMode} 
            style={{ background: 'none', border: 'none', color: 'var(--color-primary)', fontWeight: 'bold', cursor: 'pointer', marginLeft: '5px' }}
          >
            {isLogin ? '立即註冊' : '返回登入'}
          </button>
        </p>
      </div>
    </div>
  );
};

export default Auth;
