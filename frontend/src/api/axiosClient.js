import axios from 'axios';
import { useAuthStore } from '../stores/useAuthStore';

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  headers: {
    Accept: 'application/json',
  },
});

axiosClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      const url = error.config?.url || '';
      if (!url.includes('/auth/login')) {
        useAuthStore.getState().logout();
      }
    }
    const payload = error.response?.data || {
      success: false,
      message: error.message || 'Có lỗi kết nối máy chủ.',
    };
    return Promise.reject(payload);
  }
);

export async function downloadBlob(url, fallbackFilename) {
  const token = useAuthStore.getState().token;
  const base = import.meta.env.VITE_API_URL || '/api/v1';
  const res = await axios.get(`${base}${url}`, {
    responseType: 'blob',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  const disposition = res.headers['content-disposition'] || '';
  const match = disposition.match(/filename="?([^";]+)"?/i);
  const filename = match?.[1] || fallbackFilename;

  const blobUrl = window.URL.createObjectURL(new Blob([res.data]));
  const link = document.createElement('a');
  link.href = blobUrl;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
}

export default axiosClient;
