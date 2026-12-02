import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Trash2, Edit2, Upload, Download, X } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getParcels,
  createParcel,
  updateParcel,
  deleteParcel,
  importParcelsCSV,
  importParcelsJSON,
  exportParcelsCSV,
  exportParcelsJSON,
} from '../api/parcels';

const EMPTY_FORM = {
  name: '',
  weight: '',
  priority: 3,
  deadline: new Date().toISOString().slice(0, 10),
  destination: '',
  value: '',
  category: '',
};

export default function ParcelManagement() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [destFilter, setDestFilter] = useState('');
  const [sortBy, setSortBy] = useState('id');
  const [order, setOrder] = useState('asc');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const { data: parcels = [], isLoading } = useQuery({
    queryKey: ['parcels'],
    queryFn: () => getParcels(),
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['parcels'] });
    qc.invalidateQueries({ queryKey: ['dashboard-stats'] });
  };

  const createMut = useMutation({
    mutationFn: createParcel,
    onSuccess: () => { toast.success('Parcel added'); invalidate(); closeModal(); },
    onError: (e) => toast.error(e.response?.data?.detail || 'Failed to add parcel'),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }) => updateParcel(id, data),
    onSuccess: () => { toast.success('Parcel updated'); invalidate(); closeModal(); },
    onError: (e) => toast.error(e.response?.data?.detail || 'Failed to update parcel'),
  });

  const deleteMut = useMutation({
    mutationFn: deleteParcel,
    onSuccess: () => { toast.success('Parcel deleted'); invalidate(); },
    onError: (e) => toast.error(e.response?.data?.detail || 'Failed to delete'),
  });

  const destinations = useMemo(
    () => [...new Set(parcels.map((p) => p.destination).filter(Boolean))],
    [parcels]
  );

  const filtered = useMemo(() => {
    let list = [...parcels];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.destination.toLowerCase().includes(q) ||
          (p.category || '').toLowerCase().includes(q)
      );
    }
    if (priorityFilter) {
      list = list.filter((p) => String(p.priority) === priorityFilter);
    }
    if (destFilter) {
      list = list.filter((p) => p.destination === destFilter);
    }
    list.sort((a, b) => {
      const va = a[sortBy] ?? '';
      const vb = b[sortBy] ?? '';
      const cmp = va < vb ? -1 : va > vb ? 1 : 0;
      return order === 'asc' ? cmp : -cmp;
    });
    return list;
  }, [parcels, search, priorityFilter, destFilter, sortBy, order]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      weight: p.weight,
      priority: p.priority,
      deadline: p.deadline,
      destination: p.destination,
      value: p.value,
      category: p.category || '',
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const w = parseFloat(form.weight);
    const v = parseFloat(form.value);
    const pr = parseInt(form.priority, 10);
    if (!form.name.trim() || !form.destination.trim()) {
      return toast.error('Name and destination are required');
    }
    if (isNaN(w) || w <= 0) return toast.error('Weight must be positive');
    if (isNaN(v) || v < 0) return toast.error('Value must be non-negative');
    if (pr < 1 || pr > 5) return toast.error('Priority must be 1 to 5');

    const payload = {
      name: form.name.trim(),
      weight: w,
      priority: pr,
      deadline: form.deadline,
      destination: form.destination.trim(),
      value: v,
      category: form.category.trim() || null,
    };
    if (editingId) updateMut.mutate({ id: editingId, data: payload });
    else createMut.mutate(payload);
  };

  const handleImport = async (e, type) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = type === 'csv' ? await importParcelsCSV(file) : await importParcelsJSON(file);
      toast.success(`Imported ${res.created ?? res.imported ?? 0} parcels`);
      invalidate();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Import failed');
    }
    e.target.value = '';
  };

  const handleExport = async (type) => {
    try {
      const blob = type === 'csv' ? await exportParcelsCSV() : await exportParcelsJSON();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `parcels.${type}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Export failed');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Parcel Management</h2>
          <p className="text-sm text-slate-500">{parcels.length} registered parcels in database</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50">
            <Upload className="w-3.5 h-3.5" /> Import CSV
            <input type="file" accept=".csv" className="hidden" onChange={(e) => handleImport(e, 'csv')} />
          </label>
          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50">
            <Upload className="w-3.5 h-3.5" /> Import JSON
            <input type="file" accept=".json" className="hidden" onChange={(e) => handleImport(e, 'json')} />
          </label>
          <button onClick={() => handleExport('csv')} className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50">
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button onClick={() => handleExport('json')} className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50">
            <Download className="w-3.5 h-3.5" /> JSON
          </button>
          <button onClick={openAdd} className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-medium shadow-sm">
            <Plus className="w-4 h-4" /> Add Parcel
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search name, destination..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-9 pr-3 py-1.5 border border-slate-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select
          value={priorityFilter}
          onChange={(e) => { setPriorityFilter(e.target.value); setPage(1); }}
          className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
        >
          <option value="">All Priorities</option>
          {[5, 4, 3, 2, 1].map((p) => <option key={p} value={p}>Priority {p}</option>)}
        </select>
        <select
          value={destFilter}
          onChange={(e) => { setDestFilter(e.target.value); setPage(1); }}
          className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
        >
          <option value="">All Destinations</option>
          {destinations.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <div className="flex gap-2">
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg text-sm">
            <option value="id">Sort: ID</option>
            <option value="priority">Sort: Priority</option>
            <option value="weight">Sort: Weight</option>
            <option value="value">Sort: Value</option>
            <option value="deadline">Sort: Deadline</option>
          </select>
          <button
            onClick={() => setOrder(order === 'asc' ? 'desc' : 'asc')}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-medium bg-slate-50 hover:bg-slate-100"
          >
            {order.toUpperCase()}
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Weight (kg)</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Deadline</th>
                <th className="px-4 py-3">Destination</th>
                <th className="px-4 py-3">Value ($)</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {isLoading ? (
                <tr><td colSpan="9" className="p-8 text-center text-slate-400">Loading parcels...</td></tr>
              ) : paged.length === 0 ? (
                <tr><td colSpan="9" className="p-8 text-center text-slate-400">No parcels match your filters.</td></tr>
              ) : (
                paged.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 text-slate-500">#{p.id}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-900">{p.name}</td>
                    <td className="px-4 py-2.5">{p.weight}</td>
                    <td className="px-4 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        p.priority >= 4 ? 'bg-rose-100 text-rose-700' : p.priority === 3 ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700'
                      }`}>
                        P{p.priority}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{p.deadline}</td>
                    <td className="px-4 py-2.5">{p.destination}</td>
                    <td className="px-4 py-2.5 font-medium">${p.value}</td>
                    <td className="px-4 py-2.5 text-slate-500">{p.category || '—'}</td>
                    <td className="px-4 py-2.5 text-right space-x-2">
                      <button onClick={() => openEdit(p)} className="text-blue-600 hover:text-blue-800 p-1"><Edit2 className="w-4 h-4 inline" /></button>
                      <button
                        onClick={() => { if (window.confirm(`Delete "${p.name}"?`)) deleteMut.mutate(p.id); }}
                        className="text-rose-600 hover:text-rose-800 p-1"
                      >
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t flex items-center justify-between text-xs text-slate-600">
          <span>Showing {paged.length} of {filtered.length} parcels</span>
          <div className="flex items-center gap-2">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-2.5 py-1 border rounded disabled:opacity-40">Prev</button>
            <span>Page {page} / {totalPages}</span>
            <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="px-2.5 py-1 border rounded disabled:opacity-40">Next</button>
          </div>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">{editingId ? 'Edit Parcel' : 'Add New Parcel'}</h3>
              <button onClick={closeModal}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Parcel Name *</label>
                <input className="w-full px-3 py-2 border rounded-lg text-sm" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Weight (kg) *</label>
                  <input type="number" step="0.1" min="0.1" className="w-full px-3 py-2 border rounded-lg text-sm" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} required />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Value ($) *</label>
                  <input type="number" step="0.1" min="0" className="w-full px-3 py-2 border rounded-lg text-sm" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Priority (1-5)</label>
                  <select className="w-full px-3 py-2 border rounded-lg text-sm" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                    {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Deadline *</label>
                  <input type="date" className="w-full px-3 py-2 border rounded-lg text-sm" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} required />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Destination *</label>
                <input className="w-full px-3 py-2 border rounded-lg text-sm" value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} required />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Category (Optional)</label>
                <input className="w-full px-3 py-2 border rounded-lg text-sm" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={closeModal} className="px-4 py-2 border rounded-lg text-sm">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">
                  {editingId ? 'Save Changes' : 'Create Parcel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
