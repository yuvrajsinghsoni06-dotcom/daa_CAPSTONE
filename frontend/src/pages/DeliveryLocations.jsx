import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, RefreshCw, MapPin, GitCommit } from 'lucide-react';
import toast from 'react-hot-toast';
import ResponsiveGraph from '../components/ResponsiveGraph';
import {
  getGraph,
  createLocation,
  updateLocation,
  deleteLocation,
  createEdge,
  deleteEdge,
  loadSampleNetwork,
} from '../api/locations';

export default function DeliveryLocations() {
  const qc = useQueryClient();
  const [locForm, setLocForm] = useState({ name: '', is_depot: false, x_coord: 0, y_coord: 0 });
  const [edgeForm, setEdgeForm] = useState({ from_location: '', to_location: '', distance: 1.0, is_directed: false });

  const { data: graph = { locations: [], edges: [] }, isLoading } = useQuery({
    queryKey: ['graph'],
    queryFn: getGraph,
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['graph'] });
    qc.invalidateQueries({ queryKey: ['dashboard-stats'] });
  };

  const addLocMut = useMutation({
    mutationFn: createLocation,
    onSuccess: () => { toast.success('Location added'); setLocForm({ name: '', is_depot: false, x_coord: 0, y_coord: 0 }); refresh(); },
    onError: (e) => toast.error(e.response?.data?.detail || 'Failed to add location'),
  });

  const delLocMut = useMutation({
    mutationFn: deleteLocation,
    onSuccess: () => { toast.success('Location deleted'); refresh(); },
  });

  const toggleDepotMut = useMutation({
    mutationFn: ({ id, is_depot }) => updateLocation(id, { is_depot }),
    onSuccess: () => { toast.success('Depot updated'); refresh(); },
  });

  const addEdgeMut = useMutation({
    mutationFn: createEdge,
    onSuccess: () => { toast.success('Road connection added'); refresh(); },
    onError: (e) => toast.error(e.response?.data?.detail || 'Failed to add edge'),
  });

  const delEdgeMut = useMutation({
    mutationFn: deleteEdge,
    onSuccess: () => { toast.success('Connection removed'); refresh(); },
  });

  const sampleMut = useMutation({
    mutationFn: loadSampleNetwork,
    onSuccess: (res) => { toast.success(res.message || 'Sample network loaded'); refresh(); },
    onError: (e) => toast.error(e.response?.data?.detail || 'Failed to load sample'),
  });

  const graphData = useMemo(() => {
    const nodes = graph.locations.map((l) => {
      const hasCoords = l.x_coord !== undefined && l.x_coord !== null;
      return {
        id: l.name,
        name: l.name,
        is_depot: l.is_depot,
        fx: hasCoords ? l.x_coord * 28 : undefined,
        fy: hasCoords ? l.y_coord * 28 : undefined,
      };
    });
    const links = graph.edges.map((e) => ({
      source: e.from_location,
      target: e.to_location,
      distance: e.distance,
      is_directed: e.is_directed,
    }));
    return { nodes, links };
  }, [graph]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Delivery Locations & Road Network</h2>
          <p className="text-sm text-slate-500">
            {graph.locations.length} nodes • {graph.edges.length} weighted edges (Adjacency-List Graph)
          </p>
        </div>
        <button
          onClick={() => sampleMut.mutate()}
          disabled={sampleMut.isPending}
          className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white text-sm font-semibold rounded-xl shadow-sm transition"
        >
          <RefreshCw className={`w-4 h-4 ${sampleMut.isPending ? 'animate-spin' : ''}`} /> Load Sample Network
        </button>
      </div>

      {/* Interactive Graph Visualization */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-bold text-slate-800">Interactive Road Network Graph</h3>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-amber-500 inline-block ring-2 ring-amber-200" /> Warehouse / Depot</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-blue-600 inline-block ring-2 ring-blue-200" /> Delivery Location</span>
          </div>
        </div>
        {!isLoading && graphData.nodes.length > 0 ? (
          <ResponsiveGraph
            graphData={graphData}
            height={340}
            linkDirectionalArrowLength={(l) => (l.is_directed ? 6 : 0)}
            linkCanvasObject={(link, ctx) => {
              const start = link.source;
              const end = link.target;
              if (typeof start !== 'object' || typeof end !== 'object') return;
              const midX = (start.x + end.x) / 2;
              const midY = (start.y + end.y) / 2;
              ctx.font = '5px Sans-Serif';
              ctx.fillStyle = '#475569';
              ctx.textAlign = 'center';
              ctx.fillText(`${link.distance} km`, midX, midY);
            }}
            nodeCanvasObject={(node, ctx, globalScale) => {
              const label = node.name;
              const fontSize = Math.max(4, 11 / globalScale);
              ctx.beginPath();
              ctx.arc(node.x, node.y, node.is_depot ? 7 : 5, 0, 2 * Math.PI, false);
              ctx.fillStyle = node.is_depot ? '#f59e0b' : '#2563eb';
              ctx.fill();
              ctx.font = `600 ${fontSize}px Inter, Sans-Serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'top';
              ctx.fillStyle = '#0f172a';
              ctx.fillText(label, node.x, node.y + 8);
            }}
          />
        ) : (
          <div className="h-72 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-slate-400 text-sm">
            No locations in graph. Add locations or click "Load Sample Network".
          </div>
        )}
      </div>

      {/* Forms + Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Locations */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-blue-600" /> Locations
          </h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!locForm.name.trim()) return toast.error('Location name required');
              addLocMut.mutate({
                name: locForm.name.trim(),
                is_depot: locForm.is_depot,
                x_coord: Number(locForm.x_coord) || 0,
                y_coord: Number(locForm.y_coord) || 0,
              });
            }}
            className="grid grid-cols-2 sm:grid-cols-4 gap-2"
          >
            <input
              placeholder="Location Name"
              className="col-span-2 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              value={locForm.name}
              onChange={(e) => setLocForm({ ...locForm, name: e.target.value })}
            />
            <input
              type="number"
              placeholder="X"
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              value={locForm.x_coord}
              onChange={(e) => setLocForm({ ...locForm, x_coord: e.target.value })}
            />
            <input
              type="number"
              placeholder="Y"
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              value={locForm.y_coord}
              onChange={(e) => setLocForm({ ...locForm, y_coord: e.target.value })}
            />
            <label className="col-span-2 flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={locForm.is_depot}
                onChange={(e) => setLocForm({ ...locForm, is_depot: e.target.checked })}
              />
              Set as Warehouse/Depot
            </label>
            <button type="submit" className="col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition">
              <Plus className="w-3.5 h-3.5" /> Add Location
            </button>
          </form>

          <div className="max-h-64 overflow-y-auto divide-y text-sm">
            {graph.locations.map((l) => (
              <div key={l.id} className="py-2.5 flex items-center justify-between">
                <div>
                  <span className="font-medium text-slate-800">{l.name}</span>
                  {l.is_depot && <span className="ml-2 px-2 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-800 rounded-full">DEPOT</span>}
                  <span className="ml-2 text-xs text-slate-400">({l.x_coord}, {l.y_coord})</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={() => toggleDepotMut.mutate({ id: l.id, is_depot: !l.is_depot })}
                    className="text-xs font-medium text-blue-600 hover:underline"
                  >
                    {l.is_depot ? 'Unset Depot' : 'Make Depot'}
                  </button>
                  <button
                    onClick={() => { if (window.confirm(`Delete ${l.name} and its edges?`)) delLocMut.mutate(l.id); }}
                    className="text-rose-600 hover:text-rose-800"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Edges */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <GitCommit className="w-4 h-4 text-indigo-600" /> Road Connections (Edges)
          </h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!edgeForm.from_location || !edgeForm.to_location) return toast.error('Select both locations');
              if (edgeForm.from_location === edgeForm.to_location) return toast.error('Source and destination must differ');
              if (Number(edgeForm.distance) <= 0) return toast.error('Distance must be > 0');
              addEdgeMut.mutate({
                ...edgeForm,
                distance: Number(edgeForm.distance),
              });
            }}
            className="grid grid-cols-2 sm:grid-cols-3 gap-2"
          >
            <select
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              value={edgeForm.from_location}
              onChange={(e) => setEdgeForm({ ...edgeForm, from_location: e.target.value })}
            >
              <option value="">From...</option>
              {graph.locations.map((l) => <option key={l.id} value={l.name}>{l.name}</option>)}
            </select>
            <select
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              value={edgeForm.to_location}
              onChange={(e) => setEdgeForm({ ...edgeForm, to_location: e.target.value })}
            >
              <option value="">To...</option>
              {graph.locations.map((l) => <option key={l.id} value={l.name}>{l.name}</option>)}
            </select>
            <input
              type="number"
              step="0.1"
              min="0.1"
              placeholder="Dist (km)"
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              value={edgeForm.distance}
              onChange={(e) => setEdgeForm({ ...edgeForm, distance: e.target.value })}
            />
            <label className="col-span-2 flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={edgeForm.is_directed}
                onChange={(e) => setEdgeForm({ ...edgeForm, is_directed: e.target.checked })}
              />
              Directed (One-way road)
            </label>
            <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold transition">
              <Plus className="w-3.5 h-3.5" /> Add Edge
            </button>
          </form>

          <div className="max-h-64 overflow-y-auto divide-y text-sm">
            {graph.edges.map((ed) => (
              <div key={ed.id} className="py-2.5 flex items-center justify-between">
                <div>
                  <span className="font-medium text-slate-800">{ed.from_location}</span>
                  <span className="mx-1.5 text-slate-400">{ed.is_directed ? '→' : '↔'}</span>
                  <span className="font-medium text-slate-800">{ed.to_location}</span>
                  <span className="ml-2 text-xs text-blue-600 font-semibold">{ed.distance} km</span>
                </div>
                <button onClick={() => delEdgeMut.mutate(ed.id)} className="text-rose-600 hover:text-rose-800">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
