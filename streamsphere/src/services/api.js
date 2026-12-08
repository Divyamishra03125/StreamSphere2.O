import axios from 'axios';
import { API_BASE_URL, APP_MODE } from '../utils/constants';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    try {
      const token = sessionStorage.getItem('ss_jwt_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Ignore storage access errors
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      try {
        sessionStorage.removeItem('ss_jwt_token');
      } catch {
        // Ignore
      }
    }
    return Promise.reject(error);
  }
);

export function isLiveModeConfigured() {
  return APP_MODE === 'live' && import.meta.env.MODE !== 'test';
}

export async function pingBackend() {
  if (!isLiveModeConfigured()) {
    return { live: false };
  }
  try {
    const res = await api.get('/health');
    return { live: true, data: res.data };
  } catch {
    return { live: false };
  }
}
