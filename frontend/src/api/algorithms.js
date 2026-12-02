import { api } from './client';

export const runSort = (data) => api.post('/api/algorithms/sort', data).then(r => r.data);
export const runKnapsack = (data) => api.post('/api/algorithms/knapsack', data).then(r => r.data);
export const runDijkstra = (data) => api.post('/api/algorithms/dijkstra', data).then(r => r.data);
export const runTSP = (data) => api.post('/api/algorithms/tsp', data).then(r => r.data);
export const runOptimize = (data) => api.post('/api/algorithms/optimize', data).then(r => r.data);
export const getDashboardStats = () => api.get('/api/algorithms/stats').then(r => r.data);
