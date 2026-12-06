import axios from 'axios';

export const ORIGIN = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const api = axios.create({ baseURL: `${ORIGIN}/api` });

// Send the saved token with every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sakhimart_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// An expired or invalid token during a session sends the person back to sign in
api.interceptors.response.use(
  (res) => res,
  (e) => {
    const url = e.config?.url || '';
    const skip = ['/auth/login', '/auth/register', '/auth/me'].some((u) => url.startsWith(u)); // these handle 401 themselves
    if (e.response?.status === 401 && !skip && localStorage.getItem('sakhimart_token')) {
      localStorage.removeItem('sakhimart_token');
      window.location.assign('/login?expired=1');
    }
    return Promise.reject(e);
  }
);

export const errorText = (e) => e.response?.data?.message || 'Something went wrong. Try again.';
// Product images are saved as "/uploads/xyz.png" on the server
export const imgUrl = (p) => (!p ? '' : p.startsWith('http') ? p : `${ORIGIN}${p}`);
export default api;
