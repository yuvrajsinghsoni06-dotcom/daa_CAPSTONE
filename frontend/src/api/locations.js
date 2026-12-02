import { api } from './client';

export const getLocations = () => api.get('/api/locations').then(r => r.data);
export const createLocation = (data) => api.post('/api/locations', data).then(r => r.data);
export const updateLocation = (id, data) => api.put(`/api/locations/${id}`, data).then(r => r.data);
export const deleteLocation = (id) => api.delete(`/api/locations/${id}`).then(r => r.data);

export const getEdges = () => api.get('/api/edges').then(r => r.data);
export const createEdge = (data) => api.post('/api/edges', data).then(r => r.data);
export const deleteEdge = (id) => api.delete(`/api/edges/${id}`).then(r => r.data);

export const getGraph = () => api.get('/api/graph').then(r => r.data);
export const deleteAllLocations = () => api.delete('/api/locations/all').then(r => r.data);
export const loadSampleNetwork = () => api.post('/api/graph/sample').then(r => r.data);
