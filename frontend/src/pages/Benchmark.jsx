import React, { useState, useMemo } from 'react';
import { Play } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from 'recharts';
import toast from 'react-hot-toast';
import { runBenchmark } from '../api/benchmark';

const ALL_ALGOS = [
  { id: 'merge_sort', label: 'Merge Sort' },
  { id: 'quick_sort', label: 'Quick Sort' },
  { id: 'insertion_sort', label: 'Insertion Sort' },
  { id: 'knapsack_01', label: '0/1 Knapsack DP' },
  { id: 'dijkstra', label: "Dijkstra's Algorithm" },
  { id: 'nearest_neighbor_tsp', label: 'Nearest Neighbor TSP' },
];

const ALL_SIZES = [10, 50, 100, 500, 1000];

const COMPLEXITY_MAP = {
  merge_sort: 'O(n log n)',
  quick_sort: 'O(n log n) avg / O(n²) worst',
  insertion_sort: 'O(n²)',
  knapsack_01: 'O(n · W)',
  dijkstra: 'O((V + E) log V)',
  nearest_neighbor_tsp: 'O(k²)',
};

export default function Benchmark() {
  const [selectedAlgos, setSelectedAlgos] = useState(['merge_sort', 'quick_sort', 'insertion_sort', 'knapsack_01', 'dijkstra', 'nearest_neighbor_tsp']);
  const [selectedSizes, setSelectedSizes] = useState([10, 50, 100, 500]);
  const [repetitions, setRepetitions] = useState(3);
  const [results, setResults] = useState([]);
  const [running, setRunning] = useState(false);

  const toggle = (list, setList, val) => {
    setList(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  const handleRun = async () => {
    if (selectedAlgos.length === 0 || selectedSizes.length === 0) {
      return toast.error('Select at least one algorithm and one size');
    }
    setRunning(true);
    try {
      const res = await runBenchmark({
        algorithms: selectedAlgos,
        sizes: [...selectedSizes].sort((a, b) => a - b),
        repetitions: Number(repetitions) || 3,
      });
      setResults(res.results || []);
      toast.success(`Completed ${res.total_runs} benchmark runs`);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Benchmark failed');
    } finally {
      setRunning(false);
    }
  };

  const sortChartData = useMemo(() => {
    const bySize = {};
    results
      .filter((r) => ['merge_sort', 'quick_sort', 'insertion_sort'].includes(r.algorithm))
      .forEach((r) => {
        bySize[r.input_size] = bySize[r.input_size] || { size: r.input_size };
        bySize[r.input_size][r.algorithm] = r.median_time_ms;
      });
    return Object.values(bySize).sort((a, b) => a.size - b.size);
  }, [results]);

  const otherChartData = (algoId) =>
    results
      .filter((r) => r.algorithm === algoId)
      .map((r) => ({ size: r.input_size, median_ms: r.median_time_ms }))
      .sort((a, b) => a.size - b.size);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Performance Testing & Benchmarking</h2>
        <p className="text-sm text-slate-500">
          Live Python execution measured with time.perf_counter() over reproducible seeded datasets (dataset generation excluded from timing).
        </p>
      </div>

      {/* Config */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 shadow-sm">
        <div>
          <div className="text-xs font-semibold text-slate-600 mb-2">Algorithms</div>
          <div className="flex flex-wrap gap-2">
            {ALL_ALGOS.map((a) => (
              <button
                key={a.id}
                onClick={() => toggle(selectedAlgos, setSelectedAlgos, a.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                  selectedAlgos.includes(a.id) ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 text-slate-700 border-slate-300'
                }`}
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-6">
          <div>
            <div className="text-xs font-semibold text-slate-600 mb-2">Dataset Sizes</div>
            <div className="flex flex-wrap gap-2">
              {ALL_SIZES.map((s) => (
                <button
                  key={s}
                  onClick={() => toggle(selectedSizes, setSelectedSizes, s)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                    selectedSizes.includes(s) ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-700 border-slate-300'
                  }`}
                >
                  n = {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Repetitions</label>
            <input type="number" min="1" max="10" value={repetitions} onChange={(e) => setRepetitions(e.target.value)} className="w-20 px-3 py-1.5 border rounded-lg text-sm" />
          </div>

          <button onClick={handleRun} disabled={running} className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">
            <Play className="w-4 h-4" /> {running ? 'Running Benchmarks...' : 'Run Benchmark'}
          </button>
        </div>
      </div>

      {results.length > 0 && (
        <>
          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {sortChartData.length > 0 && (
              <div className="bg-white rounded-xl border p-5 shadow-sm">
                <h3 className="text-sm font-semibold mb-3">Merge vs Quick vs Insertion Sort (Median ms)</h3>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={sortChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="size" />
                      <YAxis unit=" ms" />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="merge_sort" stroke="#2563eb" strokeWidth={2} name="Merge Sort" />
                      <Line type="monotone" dataKey="quick_sort" stroke="#16a34a" strokeWidth={2} name="Quick Sort" />
                      <Line type="monotone" dataKey="insertion_sort" stroke="#dc2626" strokeWidth={2} name="Insertion Sort" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {[
              { id: 'knapsack_01', title: '0/1 Knapsack DP (Median ms)', color: '#9333ea' },
              { id: 'dijkstra', title: "Dijkstra's Algorithm (Median ms)", color: '#0891b2' },
              { id: 'nearest_neighbor_tsp', title: 'Nearest Neighbor TSP (Median ms)', color: '#ea580c' },
            ].map((cfg) => {
              const data = otherChartData(cfg.id);
              if (data.length === 0) return null;
              return (
                <div key={cfg.id} className="bg-white rounded-xl border p-5 shadow-sm">
                  <h3 className="text-sm font-semibold mb-3">{cfg.title}</h3>
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={data}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="size" />
                        <YAxis unit=" ms" />
                        <Tooltip />
                        <Line type="monotone" dataKey="median_ms" stroke={cfg.color} strokeWidth={2} name="Median ms" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Results Table */}
          <div className="bg-white rounded-xl border overflow-hidden shadow-sm">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-600 uppercase border-b">
                <tr>
                  <th className="px-4 py-2.5">Algorithm</th>
                  <th className="px-4 py-2.5">Input Size</th>
                  <th className="px-4 py-2.5">Median (ms)</th>
                  <th className="px-4 py-2.5">Reps</th>
                  <th className="px-4 py-2.5">Complexity</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {results.map((r, i) => (
                  <tr key={i}>
                    <td className="px-4 py-2 font-medium">{r.algorithm}</td>
                    <td className="px-4 py-2">{r.input_size}</td>
                    <td className="px-4 py-2 font-semibold text-blue-600">{r.median_time_ms}</td>
                    <td className="px-4 py-2">{r.repetitions}</td>
                    <td className="px-4 py-2 text-xs text-slate-500">{r.complexity || COMPLEXITY_MAP[r.algorithm] || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white rounded-xl border p-5 text-sm text-slate-600 space-y-2">
            <h3 className="font-semibold text-slate-900">Performance Analysis</h3>
            <p>
              Insertion Sort grows quadratically O(n²) and diverges sharply above n = 100, whereas Merge Sort and Quick Sort scale at O(n log n).
              0/1 Knapsack scales pseudo-polynomially as O(n·W) with both item count and capacity.
              Dijkstra's Algorithm scales as O((V+E) log V) with a binary heap, while Nearest Neighbor TSP scales as O(k²) over the k delivery stops once shortest-path distances are known.
              Note: actual measured runtimes depend on host CPU load, Python interpreter overhead, and dataset structure.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
