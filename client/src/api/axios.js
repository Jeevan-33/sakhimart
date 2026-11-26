import axios from 'axios';

export const ORIGIN = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const api = axios.create({ baseURL: `${ORIGIN}/api` });

// Send the saved token with every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sakhimart_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const errorText = (e) => e.response?.data?.message || 'Something went wrong. Try again.';
// Product images are saved as "/uploads/xyz.png" on the server
export const imgUrl = (p) => (!p ? '' : p.startsWith('http') ? p : `${ORIGIN}${p}`);
export default api;
