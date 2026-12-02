import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Package,
  MapPin,
  CheckCircle2,
  XCircle,
  Weight,
  Gauge,
  Route,
  Navigation,
  Clock,
  ArrowRight,
  Play,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { getDashboardStats, runOptimize } from '../api/algorithms';
import { getBenchmarkHistory } from '../api/benchmark';
import toast from 'react-hot-toast';

export default function Dashboard() {
  const [capacity, setCapacity] = useState(15);
  const [planResult, setPlanResult] = useState(null);
  const [optimizing, setOptimizing] = useState(false);

  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: getDashboardStats,
  });

  const { data: benchmarks = [] } = useQuery({
    queryKey: ['benchmark-history'],
    queryFn: getBenchmarkHistory,
  });

  const priorityData = useMemo(() => {
    if (!stats?.priority_distribution) return [];
    return Object.entries(stats.priority_distribution).map(([prio, count]) => ({
      priority: `P${prio}`,
      count,
    }));
  }, [stats]);

  const handleQuickOptimize = async () => {
    if (Number(capacity) <= 0) return toast.error('Capacity must be positive');
    setOptimizing(true);
    try {
      const res = await runOptimize({
        capacity: Number(capacity) || 15,
        sort_algorithm: 'merge',
        sort_by: 'priority',
        return_to_depot: true,
      });
      setPlanResult(res);
      toast.success('Courier plan optimized using live Python algorithms!');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Optimization failed');
    } finally {
      setOptimizing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-32 bg-slate-200 rounded-2xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="h-24 bg-slate-200 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  const totalParcels = stats?.total_parcels ?? 0;
  const selectedCount = planResult ? planResult.selected_count : '—';
  const rejectedCount = planResult ? totalParcels - planResult.selected_count : '—';
  const usedWeight = planResult ? `${planResult.summary.used_weight} kg` : '—';
  const efficiency = planResult ? `${planResult.summary.efficiency_percent}%` : '—';
  const routeDist = planResult ? `${planResult.summary.total_distance} km` : '—';
  const stops = planResult ? planResult.summary.stops : '—';
  const execTime = planResult
    ? `${(
        (planResult.timings.sort_ms || 0) +
        (planResult.timings.knapsack_ms || 0) +
        (planResult.timings.dijkstra_ms || 0) +
        (planResult.timings.tsp_ms || 0)
      ).toFixed(3)} ms`
    : '—';

  const cards = [
    { label: 'Total Parcels', value: totalParcels, icon: Package, color: 'text-blue-600 bg-blue-50 ring-blue-100' },
    { label: 'Delivery Locations', value: stats?.total_locations ?? 0, icon: MapPin, color: 'text-indigo-600 bg-indigo-50 ring-indigo-100' },
    { label: 'Selected Parcels', value: selectedCount, icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50 ring-emerald-100' },
    { label: 'Unselected Parcels', value: rejectedCount, icon: XCircle, color: 'text-rose-600 bg-rose-50 ring-rose-100' },
    { label: 'Package Capacity', value: `${capacity} kg`, icon: Gauge, color: 'text-amber-600 bg-amber-50 ring-amber-100' },
    { label: 'Total Packed Weight', value: usedWeight, icon: Weight, color: 'text-cyan-600 bg-cyan-50 ring-cyan-100' },
    { label: 'Packing Efficiency', value: efficiency, icon: Sparkles, color: 'text-purple-600 bg-purple-50 ring-purple-100' },
    { label: 'Route Distance', value: routeDist, icon: Route, color: 'text-teal-600 bg-teal-50 ring-teal-100' },
    { label: 'Delivery Stops', value: stops, icon: Navigation, color: 'text-orange-600 bg-orange-50 ring-orange-100' },
    { label: 'Algorithm Exec Time', value: execTime, icon: Clock, color: 'text-slate-700 bg-slate-100 ring-slate-200' },
  ];

  const workflowSteps = [
    { step: '01', title: 'Register', desc: 'Parcels & Road Graph', to: '/parcels' },
    { step: '02', title: 'Prioritize', desc: 'Merge / Quick / Insertion', to: '/sorting' },
    { step: '03', title: 'Pack Box', desc: '0/1 Knapsack DP', to: '/knapsack' },
    { step: '04', title: 'Shortest Paths', desc: "Dijkstra's Algorithm", to: '/dijkstra' },
    { step: '05', title: 'Route TSP', desc: 'Nearest Neighbor', to: '/tsp' },
    { step: '06', title: 'Final Plan', desc: 'Integrated Output', to: '/courier-plan' },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white p-6 shadow-lg">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-medium mb-2.5">
              <TrendingUp className="w-3.5 h-3.5" /> Intelligent Courier Operations
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight">Courier Operations Dashboard</h2>
            <p className="text-sm text-slate-300 mt-1">
              Active Depot: <span className="font-semibold text-white">{stats?.depot || 'Not set'}</span> •{' '}
              {stats?.total_edges ?? 0} road connections • {totalParcels} parcels queued
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 bg-white/10 backdrop-blur-md p-3 rounded-xl border border-white/15">
            <label className="text-xs font-medium text-slate-200 flex items-center gap-2">
              Capacity (kg)
              <input
                type="number"
                min="1"
                step="0.5"
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="w-20 px-2.5 py-1.5 bg-white text-slate-900 rounded-lg text-sm font-semibold focus:ring-2 focus:ring-blue-400 outline-none"
              />
            </label>
            <button
              onClick={handleQuickOptimize}
              disabled={optimizing}
              className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white text-sm font-semibold rounded-lg shadow-md disabled:opacity-60 transition"
            >
              <Play className="w-4 h-4 fill-current" />
              {optimizing ? 'Optimizing...' : 'Run Quick Plan'}
            </button>
          </div>
        </div>
      </div>

      {/* 10 Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-sm hover:shadow-md hover:border-slate-300 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{c.label}</span>
                <div className={`p-2 rounded-lg ring-1 ${c.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2.5 text-2xl font-bold text-slate-900 tracking-tight">{c.value}</div>
            </div>
          );
        })}
      </div>

      {/* Workflow Pipeline */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-900">Integrated Courier Planning Workflow</h3>
          <Link to="/courier-plan" className="text-xs font-semibold text-blue-600 hover:text-blue-700">
            Launch Full Workspace →
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {workflowSteps.map((w) => (
            <Link
              key={w.step}
              to={w.to}
              className="group p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-blue-400 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <span className="text-[11px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                  STEP {w.step}
                </span>
                <div className="text-sm font-bold text-slate-800 group-hover:text-blue-700 mt-2">{w.title}</div>
                <div className="text-xs text-slate-500 mt-0.5">{w.desc}</div>
              </div>
              <div className="mt-3 flex items-center text-xs font-semibold text-blue-600">
                Open <ArrowRight className="w-3.5 h-3.5 ml-1 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Bottom 3-Card Grid: Execution Summary, Priority Chart, Recent Benchmarks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Execution Summary */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 mb-3">Execution Summary</h3>
          {planResult ? (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-xs text-slate-500">Sort ({planResult.sort_result.algorithm})</div>
                  <div className="font-bold text-slate-800 mt-0.5">{planResult.timings.sort_ms} ms</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-xs text-slate-500">0/1 Knapsack DP</div>
                  <div className="font-bold text-slate-800 mt-0.5">{planResult.timings.knapsack_ms} ms</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-xs text-slate-500">All-Pairs Dijkstra</div>
                  <div className="font-bold text-slate-800 mt-0.5">{planResult.timings.dijkstra_ms} ms</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-xs text-slate-500">Nearest Neighbor TSP</div>
                  <div className="font-bold text-slate-800 mt-0.5">{planResult.timings.tsp_ms} ms</div>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-100 text-blue-900 text-xs leading-relaxed">
                <strong>Route:</strong> {planResult.route_result.route.join(' → ')}
              </div>
            </div>
          ) : (
            <div className="text-sm text-slate-500 py-8 text-center">
              Click <strong>Run Quick Plan</strong> above or visit{' '}
              <Link to="/courier-plan" className="text-blue-600 font-medium hover:underline">Complete Courier Plan</Link> to execute.
            </div>
          )}
        </div>

        {/* Priority Distribution */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 mb-3">Parcel Priority Distribution</h3>
          {priorityData.length > 0 ? (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={priorityData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="priority" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} name="Parcels" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="text-sm text-slate-400 py-8 text-center">No parcel data</div>
          )}
        </div>

        {/* Recent Benchmarks */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-bold text-slate-900">Recent Benchmarks</h3>
            <Link to="/benchmark" className="text-xs font-semibold text-blue-600 hover:underline">
              View All →
            </Link>
          </div>
          {benchmarks.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-slate-500 border-b">
                  <tr>
                    <th className="py-2">Algorithm</th>
                    <th className="py-2">Size</th>
                    <th className="py-2">Median</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {benchmarks.slice(0, 5).map((b) => (
                    <tr key={b.id}>
                      <td className="py-2 font-medium text-slate-800">{b.algorithm}</td>
                      <td className="py-2">{b.input_size}</td>
                      <td className="py-2 font-semibold text-blue-600">{b.median_time_ms.toFixed(3)} ms</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-sm text-slate-500 py-8 text-center">
              No benchmarks recorded yet. Run one on the Benchmarking page.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
