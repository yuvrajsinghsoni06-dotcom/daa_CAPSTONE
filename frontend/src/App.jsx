import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import Layout from './components/Layout';

import Dashboard from './pages/Dashboard';
import ParcelManagement from './pages/ParcelManagement';
import DeliveryLocations from './pages/DeliveryLocations';
import SortingAlgorithms from './pages/SortingAlgorithms';
import KnapsackOptimization from './pages/KnapsackOptimization';
import GraphShortestPath from './pages/GraphShortestPath';
import RouteOptimization from './pages/RouteOptimization';
import CourierPlan from './pages/CourierPlan';
import Benchmark from './pages/Benchmark';
import AlgorithmLearning from './pages/AlgorithmLearning';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/parcels" element={<ParcelManagement />} />
            <Route path="/locations" element={<DeliveryLocations />} />
            <Route path="/sorting" element={<SortingAlgorithms />} />
            <Route path="/knapsack" element={<KnapsackOptimization />} />
            <Route path="/dijkstra" element={<GraphShortestPath />} />
            <Route path="/tsp" element={<RouteOptimization />} />
            <Route path="/courier-plan" element={<CourierPlan />} />
            <Route path="/benchmark" element={<Benchmark />} />
            <Route path="/learning" element={<AlgorithmLearning />} />
          </Routes>
        </Layout>
        <Toaster position="bottom-right" />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
