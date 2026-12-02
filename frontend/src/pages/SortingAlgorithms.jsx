import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Play, ChevronDown, ChevronRight } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import toast from 'react-hot-toast';
import { getParcels } from '../api/parcels';
import { runSort } from '../api/algorithms';

export default function SortingAlgorithms() {
  const [algorithm, setAlgorithm] = useState('merge');
  const [sortBy, setSortBy] = useState('priority');
  const [order, setOrder] = useState('desc');
  const [result, setResult] = useState(null);
  const [comparison, setComparison] = useState([]);
  const [showTrace, setShowTrace] = useState(false);
  const [running, setRunning] = useState(false);

  const { data: parcels = [] } = useQuery({
    queryKey: ['parcels'],
    queryFn: () => getParcels(),
  });

  const handleRun = async () => {
    if (parcels.length === 0) return toast.error('No parcels in database');
    setRunning(true);
    try {
      const res = await runSort({ algorithm, parcels, sort_by: sortBy, order });
      setResult(res);

      // Run all 3 to compare real timings on the same dataset
      const [m, q, i] = await Promise.all([
        runSort({ algorithm: 'merge', parcels, sort_by: sortBy, order }),
        runSort({ algorithm: 'quick', parcels, sort_by: sortBy, order }),
        runSort({ algorithm: 'insertion', parcels, sort_by: sortBy, order }),
      ]);
      setComparison([
        { name: 'Merge Sort', time_ms: m.execution_time_ms },
        { name: 'Quick Sort', time_ms: q.execution_time_ms },
        { name: 'Insertion Sort', time_ms: i.execution_time_ms },
      ]);
      toast.success('Sorting complete');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Sorting failed');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Sorting Algorithms — Parcel Prioritization</h2>
        <p className="text-sm text-slate-500">
          Manually implemented Merge Sort, Quick Sort (median-of-three), and Insertion Sort with deterministic ID tie-breaking.
        </p>
      </div>

      {/* Controls */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-wrap items-end gap-4 shadow-sm">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Algorithm</label>
          <select value={algorithm} onChange={(e) => setAlgorithm(e.target.value)} className="px-3 py-2 border rounded-lg text-sm">
            <option value="merge">Merge Sort</option>
            <option value="quick">Quick Sort</option>
            <option value="insertion">Insertion Sort</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Sort By</label>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="px-3 py-2 border rounded-lg text-sm">
            <option value="priority">Delivery Priority</option>
            <option value="deadline">Delivery Deadline</option>
            <option value="weight">Parcel Weight</option>
            <option value="value">Parcel Reward/Value</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Order</label>
          <select value={order} onChange={(e) => setOrder(e.target.value)} className="px-3 py-2 border rounded-lg text-sm">
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </div>
        <button
          onClick={handleRun}
          disabled={running}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg"
        >
          <Play className="w-4 h-4" /> {running ? 'Running...' : 'Execute Sort'}
        </button>
      </div>

      {result && (
        <>
          {/* Metrics & Complexity */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-slate-900">{result.complexity?.name}</h3>
                <span className="px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold">
                  {result.execution_time_ms} ms
                </span>
              </div>
              <p className="text-xs text-slate-600">{result.complexity?.description}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-2">
                <div className="p-2.5 bg-slate-50 rounded-lg"><div className="text-slate-400">Best</div><div className="font-semibold">{result.complexity?.time_best}</div></div>
                <div className="p-2.5 bg-slate-50 rounded-lg"><div className="text-slate-400">Average</div><div className="font-semibold">{result.complexity?.time_average}</div></div>
                <div className="p-2.5 bg-slate-50 rounded-lg"><div className="text-slate-400">Worst</div><div className="font-semibold">{result.complexity?.time_worst}</div></div>
                <div className="p-2.5 bg-slate-50 rounded-lg"><div className="text-slate-400">Space</div><div className="font-semibold">{result.complexity?.space}</div></div>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">Runtime Comparison ({parcels.length} parcels)</h3>
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparison}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 11 }} unit=" ms" />
                    <Tooltip />
                    <Bar dataKey="time_ms" fill="#2563eb" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Collapsible Trace */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <button
              onClick={() => setShowTrace(!showTrace)}
              className="flex items-center gap-2 text-sm font-semibold text-slate-800"
            >
              {showTrace ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              Execution Trace ({result.steps?.length || 0} steps)
            </button>
            {showTrace && (
              <div className="mt-3 max-h-60 overflow-y-auto space-y-1.5 text-xs font-mono bg-slate-900 text-slate-200 p-3 rounded-lg">
                {(result.steps || []).slice(0, 60).map((s, idx) => (
                  <div key={idx}>{JSON.stringify(s)}</div>
                ))}
              </div>
            )}
          </div>

          {/* Sorted Parcels Table */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="px-4 py-3 border-b font-semibold text-sm text-slate-800">Sorted Parcels</div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs text-slate-600 uppercase border-b">
                  <tr>
                    <th className="px-4 py-2.5">#</th>
                    <th className="px-4 py-2.5">Name</th>
                    <th className="px-4 py-2.5">Priority</th>
                    <th className="px-4 py-2.5">Deadline</th>
                    <th className="px-4 py-2.5">Weight</th>
                    <th className="px-4 py-2.5">Value</th>
                    <th className="px-4 py-2.5">Destination</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {result.sorted_parcels.map((p, idx) => (
                    <tr key={p.id || idx} className="hover:bg-slate-50">
                      <td className="px-4 py-2 text-slate-400">{idx + 1}</td>
                      <td className="px-4 py-2 font-medium">{p.name}</td>
                      <td className="px-4 py-2">P{p.priority}</td>
                      <td className="px-4 py-2">{p.deadline}</td>
                      <td className="px-4 py-2">{p.weight} kg</td>
                      <td className="px-4 py-2">${p.value}</td>
                      <td className="px-4 py-2">{p.destination}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
