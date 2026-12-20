import axios from 'axios';

export const portal = import.meta.env.BASE_URL === '/datalake/';
const API_URL = portal ? '/datalake' : import.meta.env.VITE_API_URL || 'http://localhost:5001';

export const api = axios.create({ baseURL: API_URL, withCredentials: true });
api.interceptors.response.use(response => response, error => {
  if (error.response?.status === 401 && !window.location.pathname.startsWith('/login') && !error.config?.url?.startsWith('/api/auth/me')) window.location.assign(portal ? '/ouvrir/datalake' : '/login');
  return Promise.reject(error);
});

export const adminApi = {
  dashboard: () => api.get('/api/admin/dashboard'),
  storageStatus: () => api.get('/api/admin/storage/status'),
  storageTest: () => api.post('/api/admin/storage/test'),
  storageObjects: (prefix = '') => api.get('/api/admin/storage/objects', { params: { prefix } }),
  storageExplorer: () => api.get('/api/admin/storage/explorer'),
  storageDownload: (key: string) =>
    api.get('/api/admin/storage/objects/download', { params: { key }, responseType: 'blob' }),
  storageObjectContent: (key: string) =>
    api.get('/api/admin/storage/objects/content', { params: { key }, responseType: 'blob' }),
  storageObjectPreview: (key: string) => api.get('/api/admin/storage/objects/preview', { params: { key } }),
  storageDelete: (key: string) => api.delete('/api/admin/storage/objects', { params: { key } }),
  pelagicSettings: () => api.get('/api/admin/pelagic/settings'),
  pelagicUpdateSettings: (data: unknown) => api.put('/api/admin/pelagic/settings', data),
  pelagicTest: () => api.post('/api/admin/pelagic/test'),
  pelagicSchedule: () => api.get('/api/admin/pelagic/schedule'),
  pelagicUpdateSchedule: (data: unknown) => api.put('/api/admin/pelagic/schedule', data),
  pelagicSchedules: () => api.get('/api/admin/pelagic/schedules'),
  pelagicCreateSchedule: (data: unknown) => api.post('/api/admin/pelagic/schedules', data),
  pelagicUpdateNamedSchedule: (id: string, data: unknown) => api.put(`/api/admin/pelagic/schedules/${id}`, data),
  pelagicDuplicateSchedule: (id: string) => api.post(`/api/admin/pelagic/schedules/${id}/duplicate`),
  pelagicRunSchedule: (id: string) => api.post(`/api/admin/pelagic/schedules/${id}/run`),
  pelagicDeleteSchedule: (id: string) => api.delete(`/api/admin/pelagic/schedules/${id}`),
  pelagicMonths: (fromYear = 2020) => api.get('/api/admin/pelagic/months', { params: { fromYear } }),
  pelagicImportMonth: (year: number, month: number, data?: unknown) =>
    api.post(`/api/admin/pelagic/months/${year}/${month}/sync`, data),
  pelagicUpdateMonthPlan: (year: number, month: number, intervalDays: number) =>
    api.put(`/api/admin/pelagic/months/${year}/${month}/plan`, { intervalDays }),
  pelagicSync: (data: unknown) => api.post('/api/admin/pelagic/sync', data),
  pelagicSyncNow: () => api.post('/api/admin/pelagic/sync/now'),
  pelagicJobs: (params: Record<string, string | number>) => api.get('/api/admin/pelagic/jobs', { params }),
  pelagicJob: (id: string) => api.get(`/api/admin/pelagic/jobs/${id}`),
  pelagicJobMapPreview: (id: string) => api.get(`/api/admin/pelagic/jobs/${id}/map-preview`),
  pelagicJobMapRow: (id: string, row: number) => api.get(`/api/admin/pelagic/jobs/${id}/map-row`, { params: { row } }),
  pelagicRetry: (id: string) => api.post(`/api/admin/pelagic/jobs/${id}/retry`),
  pelagicCancel: (id: string) => api.post(`/api/admin/pelagic/jobs/${id}/cancel`),
  maintenanceSummary: () => api.get('/api/admin/maintenance/summary'),
};

export async function downloadStorageObject(key: string): Promise<void> {
  const response = await adminApi.storageDownload(key);
  const url = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = key.split('/').pop() || 'data.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
