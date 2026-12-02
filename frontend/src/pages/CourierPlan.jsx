import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Play, Download, AlertTriangle, CheckCircle2, XCircle, Route } from 'lucide-react';
import toast from 'react-hot-toast';
import ResponsiveGraph from '../components/ResponsiveGraph';
import { getGraph } from '../api/locations';
import { runOptimize } from '../api/algorithms';

export default function CourierPlan() {
  const [capacity, setCapacity] = useState(15);
  const [sortAlgo, setSortAlgo] = useState('merge');
  const [sortBy, setSortBy] = useState('priority');
  const [depot, setDepot] = useState('');
  const [returnToDepot, setReturnToDepot] = useState(true);
  const [activeTab, setActiveTab] = useState('selected');
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);

  const { data: graph = { locations: [], edges: [] } } = useQuery({
    queryKey: ['graph'],
    queryFn: getGraph,
  });
  const locations = graph.locations;

  const routeEdgeSet = useMemo(() => {
    const set = new Set();
    if (result?.route_result?.legs) {
      for (const leg of result.route_result.legs) {
        const pathNodes = leg.path && leg.path.length > 1 ? leg.path : [leg.from, leg.to];
        for (let i = 0; i < pathNodes.length - 1; i++) {
          set.add(`${pathNodes[i]}->${pathNodes[i + 1]}`);
          set.add(`${pathNodes[i + 1]}->${pathNodes[i]}`);
        }
      }
    }
    return set;
  }, [result]);

  const graphData = useMemo(() => ({
    nodes: graph.locations.map((l) => {
      const hasCoords = l.x_coord !== undefined && l.x_coord !== null;
      return {
        id: l.name,
        name: l.name,
        is_depot: l.name === (result?.route_result?.route?.[0] || depot) || l.is_depot,
        visited: result?.route_result?.route?.includes(l.name),
        fx: hasCoords ? l.x_coord * 28 : undefined,
        fy: hasCoords ? l.y_coord * 28 : undefined,
      };
    }),
    links: graph.edges.map((e) => ({
      source: e.from_location,
      target: e.to_location,
      distance: e.distance,
      highlighted: routeEdgeSet.has(`${e.from_location}->${e.to_location}`),
    })),
  }), [graph, result, depot, routeEdgeSet]);

  const handleRun = async () => {
    if (Number(capacity) <= 0) return toast.error('Capacity must be positive');
    setRunning(true);
    try {
      const res = await runOptimize({
        capacity: Number(capacity),
        sort_algorithm: sortAlgo,
        sort_by: sortBy,
        depot: depot || null,
        return_to_depot: returnToDepot,
      });
      setResult(res);
      toast.success('Complete courier optimization finished!');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Optimization failed');
    } finally {
      setRunning(false);
    }
  };

  const exportPlan = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'courier_plan.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Complete Courier Optimization Plan</h2>
          <p className="text-sm text-slate-500">
            Integrates Sorting → 0/1 Knapsack Packing → Destination Extraction → Dijkstra → Nearest Neighbor TSP.
          </p>
        </div>
        {result && (
          <button onClick={exportPlan} className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium hover:bg-slate-50">
            <Download className="w-4 h-4" /> Export Plan JSON
          </button>
        )}
      </div>

      {/* Config Panel */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-end shadow-sm">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Capacity (kg)</label>
          <input type="number" min="0.5" step="0.5" value={capacity} onChange={(e) => setCapacity(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Sort Algorithm</label>
          <select value={sortAlgo} onChange={(e) => setSortAlgo(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm">
            <option value="merge">Merge Sort</option>
            <option value="quick">Quick Sort</option>
            <option value="insertion">Insertion Sort</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Sort Criterion</label>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm">
            <option value="priority">Priority</option>
            <option value="deadline">Deadline</option>
            <option value="value">Value</option>
            <option value="weight">Weight</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Starting Depot</label>
          <select value={depot} onChange={(e) => setDepot(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm">
            <option value="">Auto-detect Depot</option>
            {locations.map((l) => <option key={l.id} value={l.name}>{l.name}</option>)}
          </select>
        </div>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-700 pb-2">
          <input type="checkbox" checked={returnToDepot} onChange={(e) => setReturnToDepot(e.target.checked)} />
          Return to Depot
        </label>
        <button onClick={handleRun} disabled={running} className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg">
          <Play className="w-4 h-4" /> {running ? 'Optimizing...' : 'Run Optimization'}
        </button>
      </div>

      {result && (
        <>
          {/* Disclaimer Banner */}
          <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900">
            <strong>Optimization Note:</strong> 0/1 Knapsack DP guarantees optimal parcel packing for the given capacity, while Nearest Neighbor TSP produces a fast heuristic delivery route (not guaranteed globally optimal). Only destinations of selected parcels are visited.
          </div>

          {!result.route_result.is_complete && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Incomplete Route! Unreachable destinations: <strong>{result.route_result.unreachable.join(', ')}</strong></span>
            </div>
          )}

          {/* Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div className="bg-white p-4 rounded-xl border"><div className="text-xs text-slate-500">Total Reward</div><div className="text-xl font-bold text-emerald-600">${result.summary.total_value}</div></div>
            <div className="bg-white p-4 rounded-xl border"><div className="text-xs text-slate-500">Packed Weight</div><div className="text-xl font-bold">{result.summary.used_weight} / {result.summary.capacity} kg</div></div>
            <div className="bg-white p-4 rounded-xl border"><div className="text-xs text-slate-500">Efficiency</div><div className="text-xl font-bold text-blue-600">{result.summary.efficiency_percent}%</div></div>
            <div className="bg-white p-4 rounded-xl border"><div className="text-xs text-slate-500">Route Distance</div><div className="text-xl font-bold text-indigo-600">{result.summary.total_distance} km</div></div>
            <div className="bg-white p-4 rounded-xl border"><div className="text-xs text-slate-500">Selected / Total</div><div className="text-xl font-bold">{result.selected_count} / {result.total_parcels}</div></div>
          </div>

          {/* Tabs */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="flex border-b bg-slate-50">
              {[
                { id: 'selected', label: `Selected Parcels (${result.selected_count})` },
                { id: 'rejected', label: `Rejected Parcels (${result.knapsack_result.rejected_parcels.length})` },
                { id: 'route', label: `Route Plan (${result.route_result.legs.length} legs)` },
                { id: 'perf', label: 'Performance & Complexity' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`px-4 py-3 text-xs sm:text-sm font-medium border-b-2 transition ${
                    activeTab === t.id ? 'border-blue-600 text-blue-600 bg-white' : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="p-4">
              {activeTab === 'selected' && (
                <div className="divide-y text-sm">
                  {result.selected_parcels.map((p, i) => (
                    <div key={p.id || i} className="py-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span className="font-medium">{p.name}</span>
                        <span className="text-xs text-slate-500">→ {p.destination}</span>
                      </div>
                      <div className="text-xs font-semibold text-slate-700">{p.weight} kg • ${p.value} • P{p.priority}</div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'rejected' && (
                <div className="divide-y text-sm">
                  {result.knapsack_result.rejected_parcels.map((p, i) => (
                    <div key={p.id || i} className="py-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <XCircle className="w-4 h-4 text-rose-500" />
                        <span className="font-medium">{p.name}</span>
                        <span className="text-xs text-slate-500">→ {p.destination}</span>
                      </div>
                      <div className="text-xs text-slate-600">{p.weight} kg • ${p.value}</div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'route' && (
                <div className="space-y-4">
                  <div className="p-3 bg-slate-50 rounded-lg text-sm font-medium flex items-center gap-2">
                    <Route className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>{result.route_result.route.join(' → ')}</span>
                  </div>
                  {graphData.nodes.length > 0 && (
                    <ResponsiveGraph
                      graphData={graphData}
                      height={260}
                      linkColor={(l) => (l.highlighted ? '#16a34a' : '#cbd5e1')}
                      linkWidth={(l) => (l.highlighted ? 3.5 : 1.5)}
                      nodeCanvasObject={(node, ctx, globalScale) => {
                        ctx.beginPath();
                        ctx.arc(node.x, node.y, node.is_depot ? 7 : 5, 0, 2 * Math.PI);
                        ctx.fillStyle = node.is_depot ? '#f59e0b' : node.visited ? '#16a34a' : '#94a3b8';
                        ctx.fill();
                        ctx.font = `600 ${Math.max(4, 11 / globalScale)}px Inter, Sans-Serif`;
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'top';
                        ctx.fillStyle = '#0f172a';
                        ctx.fillText(node.name, node.x, node.y + 8);
                      }}
                    />
                  )}
                  <div className="divide-y text-sm">
                    {result.route_result.legs.map((leg) => (
                      <div key={leg.leg_number} className="py-2 flex items-center justify-between">
                        <div>
                          <span className="text-slate-400 mr-2">Leg {leg.leg_number}:</span>
                          <span className="font-medium">{leg.from} → {leg.to}</span>
                          {result.destination_parcels?.[leg.to] && (
                            <span className="ml-2 text-xs text-emerald-700">
                              ({result.destination_parcels[leg.to].map((p) => p.name).join(', ')})
                            </span>
                          )}
                        </div>
                        <span className="font-semibold text-blue-600">{leg.distance} km</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'perf' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                  <div className="p-4 bg-slate-50 rounded-lg"><div className="text-xs text-slate-500">Sort ({result.sort_result.algorithm})</div><div className="text-lg font-bold">{result.timings.sort_ms} ms</div><div className="text-xs text-slate-400 mt-1">O(n log n) / O(n²)</div></div>
                  <div className="p-4 bg-slate-50 rounded-lg"><div className="text-xs text-slate-500">0/1 Knapsack DP</div><div className="text-lg font-bold">{result.timings.knapsack_ms} ms</div><div className="text-xs text-slate-400 mt-1">O(n · W)</div></div>
                  <div className="p-4 bg-slate-50 rounded-lg"><div className="text-xs text-slate-500">All-Pairs Dijkstra</div><div className="text-lg font-bold">{result.timings.dijkstra_ms} ms</div><div className="text-xs text-slate-400 mt-1">O(V(V + E) log V)</div></div>
                  <div className="p-4 bg-slate-50 rounded-lg"><div className="text-xs text-slate-500">Nearest Neighbor TSP</div><div className="text-lg font-bold">{result.timings.tsp_ms} ms</div><div className="text-xs text-slate-400 mt-1">O(k²) stops</div></div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
