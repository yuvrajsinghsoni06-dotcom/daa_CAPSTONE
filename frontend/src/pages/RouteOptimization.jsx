import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Play, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import ResponsiveGraph from '../components/ResponsiveGraph';
import { getGraph } from '../api/locations';
import { runTSP } from '../api/algorithms';

export default function RouteOptimization() {
  const [depot, setDepot] = useState('');
  const [selectedDests, setSelectedDests] = useState([]);
  const [returnToDepot, setReturnToDepot] = useState(true);
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);

  const { data: graph = { locations: [], edges: [] } } = useQuery({
    queryKey: ['graph'],
    queryFn: getGraph,
  });

  const activeDepot = depot || graph.locations.find((l) => l.is_depot)?.name || graph.locations[0]?.name || '';

  const toggleDest = (name) => {
    setSelectedDests((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]));
  };

  const handleRun = async () => {
    const dests = selectedDests.length > 0
      ? selectedDests
      : graph.locations.filter((l) => l.name !== activeDepot).map((l) => l.name);
    if (!activeDepot || dests.length === 0) return toast.error('Need depot and at least 1 destination');
    setRunning(true);
    try {
      const res = await runTSP({ depot: activeDepot, destinations: dests, graph, return_to_depot: returnToDepot });
      setResult(res);
      toast.success('Nearest Neighbor TSP route generated');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'TSP failed');
    } finally {
      setRunning(false);
    }
  };

  const routeEdgeSet = useMemo(() => {
    const set = new Set();
    if (result?.legs) {
      for (const leg of result.legs) {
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
        is_depot: l.name === activeDepot,
        visited: result?.route?.includes(l.name),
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
  }), [graph, activeDepot, result, routeEdgeSet]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Route Optimization — Nearest Neighbor TSP</h2>
        <p className="text-sm text-slate-500">
          Approximation heuristic using Dijkstra shortest-path distances between stops. Does not guarantee global TSP optimality.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Starting Depot</label>
            <select value={activeDepot} onChange={(e) => setDepot(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg text-sm">
              {graph.locations.map((l) => <option key={l.id} value={l.name}>{l.name}</option>)}
            </select>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 pb-2.5">
            <input type="checkbox" checked={returnToDepot} onChange={(e) => setReturnToDepot(e.target.checked)} />
            Return to Depot
          </label>
          <button onClick={handleRun} disabled={running} className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow-sm transition">
            <Play className="w-4 h-4 fill-current" /> {running ? 'Computing...' : 'Generate TSP Route'}
          </button>
        </div>

        <div>
          <div className="text-xs font-semibold text-slate-600 mb-2">
            Destinations to Visit (leave all unchecked to visit all non-depot locations):
          </div>
          <div className="flex flex-wrap gap-2">
            {graph.locations.filter((l) => l.name !== activeDepot).map((l) => (
              <button
                key={l.id}
                onClick={() => toggleDest(l.name)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition ${
                  selectedDests.includes(l.name)
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {l.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-slate-800">TSP Delivery Graph (Highlighted Route Edges)</h3>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-amber-500 inline-block" /> Depot</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-emerald-600 inline-block" /> Visited Stop</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-slate-400 inline-block" /> Unvisited</span>
          </div>
        </div>
        {graphData.nodes.length > 0 ? (
          <ResponsiveGraph
            graphData={graphData}
            height={300}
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
        ) : (
          <div className="h-64 flex items-center justify-center text-slate-400 text-sm">No graph loaded.</div>
        )}
      </div>

      {result && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-slate-900">Ordered Delivery Route</h3>
            <div className="flex items-center gap-3 text-xs font-semibold">
              <span className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full">Total: {result.total_distance} km</span>
              <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full">{result.execution_time_ms} ms</span>
            </div>
          </div>

          {!result.is_complete && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" /> Unreachable locations: {result.unreachable.join(', ')}
            </div>
          )}

          <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl text-sm font-medium text-slate-800">
            {result.route.join(' → ')}
          </div>

          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-600 uppercase border-b">
              <tr>
                <th className="px-4 py-2.5">Leg</th>
                <th className="px-4 py-2.5">From</th>
                <th className="px-4 py-2.5">To</th>
                <th className="px-4 py-2.5">Road Path</th>
                <th className="px-4 py-2.5">Distance</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {result.legs.map((leg) => (
                <tr key={leg.leg_number}>
                  <td className="px-4 py-2.5 text-slate-500">#{leg.leg_number}</td>
                  <td className="px-4 py-2.5 font-medium">{leg.from}</td>
                  <td className="px-4 py-2.5 font-medium">{leg.to}</td>
                  <td className="px-4 py-2.5 text-xs text-slate-500">{(leg.path || [leg.from, leg.to]).join(' → ')}</td>
                  <td className="px-4 py-2.5 text-blue-600 font-semibold">{leg.distance} km</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
