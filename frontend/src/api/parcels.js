import { api } from './client';

export const getParcels = (params) => api.get('/api/parcels', { params }).then(r => r.data);
export const createParcel = (data) => api.post('/api/parcels', data).then(r => r.data);
export const updateParcel = (id, data) => api.put(`/api/parcels/${id}`, data).then(r => r.data);
export const deleteParcel = (id) => api.delete(`/api/parcels/${id}`).then(r => r.data);
export const deleteAllParcels = () => api.delete('/api/parcels/all').then(r => r.data);

export const importParcelsCSV = (file) => {
  const form = new FormData();
  form.append('file', file);
  return api.post('/api/parcels/import/csv', form, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }).then(r => r.data);
};

export const importParcelsJSON = (file) => {
  const form = new FormData();
  form.append('file', file);
  return api.post('/api/parcels/import/json', form, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }).then(r => r.data);
};

export const exportParcelsCSV = () => api.get('/api/parcels/export/csv', { responseType: 'blob' }).then(r => r.data);
export const exportParcelsJSON = () => api.get('/api/parcels/export/json', { responseType: 'blob' }).then(r => r.data);
