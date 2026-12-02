import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Play, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import ResponsiveGraph from '../components/ResponsiveGraph';
import { getGraph } from '../api/locations';
import { runDijkstra } from '../api/algorithms';

export default function GraphShortestPath() {
  const [source, setSource] = useState('');
  const [target, setTarget] = useState('');
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);

  const { data: graph = { locations: [], edges: [] } } = useQuery({
    queryKey: ['graph'],
    queryFn: getGraph,
  });

  const handleRun = async () => {
    const src = source || graph.locations[0]?.name;
    if (!src) return toast.error('Load or add locations first');
    setRunning(true);
    try {
      const res = await runDijkstra({
        source: src,
        target: target || null,
        graph,
      });
      setResult(res);
      toast.success("Dijkstra's algorithm executed");
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Dijkstra failed');
    } finally {
      setRunning(false);
    }
  };

  const pathEdgeSet = useMemo(() => {
    const set = new Set();
    if (result?.path && result.path.length > 1) {
      for (let i = 0; i < result.path.length - 1; i++) {
        set.add(`${result.path[i]}->${result.path[i + 1]}`);
        set.add(`${result.path[i + 1]}->${result.path[i]}`);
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
        is_depot: l.is_depot,
        inPath: result?.path?.includes(l.name),
        fx: hasCoords ? l.x_coord * 28 : undefined,
        fy: hasCoords ? l.y_coord * 28 : undefined,
      };
    }),
    links: graph.edges.map((e) => ({
      source: e.from_location,
      target: e.to_location,
      distance: e.distance,
      highlighted: pathEdgeSet.has(`${e.from_location}->${e.to_location}`),
    })),
  }), [graph, result, pathEdgeSet]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Graph & Shortest Path — Dijkstra's Algorithm</h2>
        <p className="text-sm text-slate-500">
          Time Complexity: O((V + E) log V) using adjacency list + binary min-heap (<code className="text-xs bg-slate-100 px-1 py-0.5 rounded">heapq</code>). Non-negative weights only.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-wrap items-end gap-4 shadow-sm">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Source Location</label>
          <select value={source} onChange={(e) => setSource(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg text-sm">
            <option value="">Default ({graph.locations[0]?.name || 'None'})</option>
            {graph.locations.map((l) => <option key={l.id} value={l.name}>{l.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Target Location (Optional)</label>
          <select value={target} onChange={(e) => setTarget(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg text-sm">
            <option value="">All Reachable</option>
            {graph.locations.map((l) => <option key={l.id} value={l.name}>{l.name}</option>)}
          </select>
        </div>
        <button onClick={handleRun} disabled={running} className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow-sm transition">
          <Play className="w-4 h-4 fill-current" /> {running ? 'Running...' : "Run Dijkstra's"}
        </button>
      </div>

      {/* Graph Visualization */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-slate-800">Shortest Path Network View</h3>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-emerald-600 inline-block" /> Shortest Path</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-amber-500 inline-block" /> Depot</span>
          </div>
        </div>
        {graphData.nodes.length > 0 ? (
          <ResponsiveGraph
            graphData={graphData}
            height={300}
            linkColor={(l) => (l.highlighted ? '#16a34a' : '#cbd5e1')}
            linkWidth={(l) => (l.highlighted ? 4 : 1.5)}
            nodeCanvasObject={(node, ctx, globalScale) => {
              ctx.beginPath();
              ctx.arc(node.x, node.y, node.inPath ? 7 : 5, 0, 2 * Math.PI);
              ctx.fillStyle = node.inPath ? '#16a34a' : node.is_depot ? '#f59e0b' : '#2563eb';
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Shortest Path Result</h3>
              <span className="text-xs font-semibold px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full">{result.execution_time_ms} ms</span>
            </div>
            {result.path ? (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-900">
                <div><strong>Path:</strong> {result.path.join(' → ')}</div>
                <div className="mt-1"><strong>Total Distance:</strong> {result.path_distance} km</div>
              </div>
            ) : target ? (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" /> Target "{target}" is unreachable from "{result.source}".
              </div>
            ) : null}

            <h4 className="text-xs font-semibold text-slate-600 uppercase pt-2">All Distances from {result.source}</h4>
            <div className="max-h-60 overflow-y-auto divide-y text-sm">
              {Object.entries(result.distances).map(([node, dist]) => (
                <div key={node} className="py-2 flex justify-between">
                  <span className="font-medium text-slate-700">{node}</span>
                  <span className={dist === null ? 'text-rose-600 font-semibold' : 'font-semibold text-slate-900'}>
                    {dist === null ? 'Unreachable' : `${dist} km`}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
            <h3 className="font-bold text-slate-900 mb-3">Algorithm Execution Steps ({result.steps.length})</h3>
            <div className="max-h-72 overflow-y-auto space-y-1.5 text-xs font-mono bg-slate-950 text-slate-200 p-4 rounded-xl">
              {result.steps.map((s, idx) => (
                <div key={idx}>
                  Step {s.step}: [{s.action.toUpperCase()}] {s.node} (dist={s.distance}{s.via ? `, via=${s.via}` : ''})
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
