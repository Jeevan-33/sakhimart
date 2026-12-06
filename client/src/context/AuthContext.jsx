import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/axios.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // On page load, restore the session from the saved token
  useEffect(() => {
    const token = localStorage.getItem('sakhimart_token');
    if (!token) return setLoading(false);
    api
      .get('/auth/me')
      .then((r) => setUser(r.data.user))
      .catch(() => localStorage.removeItem('sakhimart_token'))
      .finally(() => setLoading(false));
  }, []);

  // Signing in or out in another tab changes the saved token, so this tab reloads to match it
  useEffect(() => {
    const onStorage = (e) => { if (e.key === 'sakhimart_token') window.location.reload(); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const save = (data) => {
    localStorage.setItem('sakhimart_token', data.token);
    setUser(data.user);
    return data.user;
  };

  const login = async (role, email, password) => save((await api.post('/auth/login', { role, email, password })).data);
  const register = async (form) => save((await api.post('/auth/register', form)).data);
  const logout = () => {
    localStorage.removeItem('sakhimart_token');
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}
