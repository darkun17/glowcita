// ── App.jsx ───────────────────────────────────────────────────────────────────
// (En tu proyecto, separa en App.jsx y main.jsx como archivos distintos)

import { useState, useEffect, createContext, useContext } from 'react';
import { login, getMe } from './api';

// Context global
export const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

// Lazy imports de páginas
import LoginPage   from './pages/LoginPage';
import ClientApp   from './pages/ClientApp';
import BusinessApp from './pages/BusinessApp';
import MasterApp   from './pages/MasterApp';

export default function App() {
  const [user, setUser]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('glow_token');
    if (!token) { setLoading(false); return; }
    getMe()
      .then(r => setUser(r.data))
      .catch(() => { localStorage.removeItem('glow_token'); })
      .finally(() => setLoading(false));
  }, []);

  const handleLogin = async (email, password) => {
    const r = await login(email, password);
    localStorage.setItem('glow_token', r.data.token);
    localStorage.setItem('glow_user', JSON.stringify(r.data.user));
    setUser(r.data.user);
  };

  const handleLogout = () => {
    localStorage.removeItem('glow_token');
    localStorage.removeItem('glow_user');
    setUser(null);
  };

  if (loading) return (
    <div style={{ minHeight:'100vh', background:'#0D0D0D', display:'flex', alignItems:'center', justifyContent:'center' }}>
      <div style={{ color:'#C9A84C', fontSize:28, fontFamily:'serif' }}>✦ GLOW-CITA</div>
    </div>
  );

  return (
    <AuthContext.Provider value={{ user, setUser, handleLogout }}>
      {!user && <LoginPage onLogin={handleLogin} />}
      {user?.role === 'client'                  && <ClientApp />}
      {(user?.role === 'admin' || user?.role === 'staff') && <BusinessApp />}
      {user?.role === 'master'                  && <MasterApp />}
    </AuthContext.Provider>
  );
}