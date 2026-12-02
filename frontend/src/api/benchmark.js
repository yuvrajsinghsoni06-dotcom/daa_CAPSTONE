import { api } from './client';

export const runBenchmark = (data) => api.post('/api/benchmark/run', data).then(r => r.data);
export const getBenchmarkHistory = () => api.get('/api/benchmark/history').then(r => r.data);
export const clearBenchmarkHistory = () => api.delete('/api/benchmark/history').then(r => r.data);
