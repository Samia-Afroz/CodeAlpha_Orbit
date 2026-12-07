import axios from 'axios';

export const TOKEN_KEY = 'orbit_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

// Attach the saved login token to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the token expired while the app was open, send the person back to login.
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY);
      if (!window.location.pathname.startsWith('/login')) window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Turns any error into a readable sentence.
export const errMsg = (err) =>
  err?.response?.data?.message ||
  (err?.message === 'Network Error'
    ? 'Cannot reach the server. Is the backend running on port 5000?'
    : err?.message) ||
  'Something went wrong';

export default api;
