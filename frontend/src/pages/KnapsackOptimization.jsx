import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Play, CheckCircle2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { getParcels } from '../api/parcels';
import { runKnapsack } from '../api/algorithms';

export default function KnapsackOptimization() {
  const [capacity, setCapacity] = useState(15);
  const [result, setResult] = useState(null);
  const [showFullTable, setShowFullTable] = useState(false);
  const [running, setRunning] = useState(false);

  const { data: parcels = [] } = useQuery({
    queryKey: ['parcels'],
    queryFn: () => getParcels(),
  });

  const handleRun = async () => {
    if (parcels.length === 0) return toast.error('No parcels in database');
    if (Number(capacity) <= 0) return toast.error('Capacity must be positive');
    setRunning(true);
    try {
      const res = await runKnapsack({ capacity: Number(capacity), parcels });
      setResult(res);
      toast.success('0/1 Knapsack optimization complete');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Knapsack failed');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">0/1 Knapsack Dynamic Programming</h2>
        <p className="text-sm text-slate-500">
          Maximizes total parcel value within vehicle capacity using DP state transition: dp[i][w] = max(dp[i-1][w], dp[i-1][w-w_i] + v_i).
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-wrap items-end gap-4 shadow-sm">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Vehicle Capacity (kg)</label>
          <input
            type="number"
            min="0.5"
            step="0.5"
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            className="w-36 px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </div>
        <button
          onClick={handleRun}
          disabled={running}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-sm transition"
        >
          <Play className="w-4 h-4 fill-current" /> {running ? 'Computing DP...' : 'Run 0/1 Knapsack'}
        </button>
      </div>

      {result && (
        <>
          {/* Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm"><div className="text-xs text-slate-500">Optimal Value</div><div className="text-xl font-bold text-emerald-600">${result.total_value}</div></div>
            <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm"><div className="text-xs text-slate-500">Packed Weight</div><div className="text-xl font-bold text-slate-900">{result.total_weight} kg</div></div>
            <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm"><div className="text-xs text-slate-500">Remaining Cap.</div><div className="text-xl font-bold text-slate-700">{result.remaining_capacity} kg</div></div>
            <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm"><div className="text-xs text-slate-500">Efficiency</div><div className="text-xl font-bold text-blue-600">{result.efficiency_percent}%</div></div>
            <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm"><div className="text-xs text-slate-500">Execution Time</div><div className="text-xl font-bold text-purple-600">{result.execution_time_ms} ms</div></div>
          </div>

          {/* Selected vs Rejected */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-emerald-200 overflow-hidden shadow-sm">
              <div className="px-4 py-3 bg-emerald-50 border-b border-emerald-200 flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                <CheckCircle2 className="w-4 h-4" /> Selected Parcels ({result.selected_parcels.length})
              </div>
              <div className="divide-y max-h-72 overflow-y-auto">
                {result.selected_parcels.map((p, idx) => (
                  <div key={p.id || idx} className="px-4 py-2.5 flex items-center justify-between text-sm">
                    <div>
                      <div className="font-medium text-slate-900">{p.name}</div>
                      <div className="text-xs text-slate-500">{p.destination}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-emerald-700">${p.value}</div>
                      <div className="text-xs text-slate-500">{p.weight} kg</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-rose-200 overflow-hidden shadow-sm">
              <div className="px-4 py-3 bg-rose-50 border-b border-rose-200 flex items-center gap-2 text-rose-800 font-semibold text-sm">
                <XCircle className="w-4 h-4" /> Rejected Parcels ({result.rejected_parcels.length})
              </div>
              <div className="divide-y max-h-72 overflow-y-auto">
                {result.rejected_parcels.map((p, idx) => (
                  <div key={p.id || idx} className="px-4 py-2.5 flex items-center justify-between text-sm">
                    <div>
                      <div className="font-medium text-slate-900">{p.name}</div>
                      <div className="text-xs text-slate-500">{p.destination}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-rose-700">${p.value}</div>
                      <div className="text-xs text-slate-500">{p.weight} kg</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* DP Table */}
          {result.dp_table && result.dp_table.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-slate-900">
                  DP Table (Rows: items i, Columns: capacity w in kg • Optimal = ${result.optimal_value})
                </h3>
                <button
                  onClick={() => setShowFullTable(!showFullTable)}
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  {showFullTable ? 'Show Compact' : 'Show All Rows'}
                </button>
              </div>
              <div className="overflow-x-auto max-h-80">
                <table className="text-[11px] font-mono border-collapse w-full">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700">
                      <th className="px-2 py-1.5 border text-left">Item \ Cap</th>
                      {(result.dp_col_weights || result.dp_table[0].map((_, idx) => idx)).map((wLabel, cIdx) => (
                        <th key={cIdx} className="px-2 py-1.5 border text-center">{wLabel}kg</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(showFullTable ? result.dp_table : result.dp_table.slice(0, 11)).map((row, rIdx, arr) => {
                      const isLastRow = rIdx === arr.length - 1;
                      return (
                        <tr key={rIdx}>
                          <td className="px-2 py-1 bg-slate-50 border font-bold text-slate-700">i={rIdx}</td>
                          {row.map((val, cIdx) => {
                            const isOptimal = isLastRow && cIdx === row.length - 1;
                            return (
                              <td
                                key={cIdx}
                                className={`px-2 py-1 border text-center ${
                                  isOptimal ? 'bg-emerald-100 text-emerald-900 font-bold' : ''
                                }`}
                              >
                                {val}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Backtracking Trace */}
          {result.backtrack_steps && result.backtrack_steps.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 mb-3">DP Backtracking Decisions</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                {result.backtrack_steps.map((b, i) => (
                  <div
                    key={i}
                    className={`p-3 rounded-xl border ${
                      b.decision === 'selected'
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <div className="font-bold">{b.item}</div>
                    <div className="mt-0.5">
                      {b.decision.toUpperCase()} • {b.weight}kg • ${b.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
