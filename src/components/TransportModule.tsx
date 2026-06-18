import React, { useState, useEffect } from 'react';
import { Bus, Plus, Trash2, Search, RefreshCw, CheckCircle, X, Users, MapPin, Clock, Car, User, Sunrise, Sunset, Armchair } from 'lucide-react';
import { Student } from '../types';

export interface TransportRoute {
  id: string;
  routeName: string;
  driverName: string;
  vehicleReg: string;
  capacity: number;
  morningTime: string;
  afternoonTime: string;
  termFee: number;
  status: 'Active' | 'Suspended';
  stops: string[];
  studentIds: string[];
  notes: string;
  createdAt: string;
}

const USD = (n: number) => `$${Number(n).toFixed(2)}`;
const todayStr = () => new Date().toISOString().slice(0, 10);

interface Props { students: Student[]; currentUserRole: string; currentUserName: string; }

export default function TransportModule({ students, currentUserRole, currentUserName }: Props) {
  const [routes, setRoutes]             = useState<TransportRoute[]>([]);
  const [loading, setLoading]           = useState(true);
  const [saveStatus, setSaveStatus]     = useState<'idle'|'saving'|'saved'|'error'>('idle');
  const [searchQ, setSearchQ]           = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [isAdding, setIsAdding]         = useState(false);
  const [selectedRoute, setSelectedRoute] = useState<TransportRoute | null>(null);
  const [assignStudentId, setAssignStudentId] = useState('');
  const [stopInput, setStopInput]       = useState('');
  const [page, setPage]                 = useState(1);
  const PAGE_SIZE = 10;

  const canEdit = ['Super Admin', 'Administrator'].includes(currentUserRole);

  const [form, setForm] = useState({
    routeName: '', driverName: '', vehicleReg: '', capacity: 40,
    morningTime: '06:30', afternoonTime: '16:30', termFee: 80, notes: '',
  });

  useEffect(() => {
    fetch('/api/load-all').then(r => r.json()).then(d => {
      if (Array.isArray(d.transportRoutes)) setRoutes(d.transportRoutes);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const persist = (route: TransportRoute) => {
    setSaveStatus('saving');
    fetch('/api/transport-routes', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(route),
    }).then(r => r.json()).then(d => {
      setSaveStatus(d.success ? 'saved' : 'error');
      setTimeout(() => setSaveStatus('idle'), 2500);
    }).catch(() => setSaveStatus('error'));
  };

  const remove = (id: string) => {
    if (!confirm('Delete this transport route?')) return;
    setRoutes(prev => prev.filter(r => r.id !== id));
    if (selectedRoute?.id === id) setSelectedRoute(null);
    fetch(`/api/transport-routes/${id}`, { method: 'DELETE' }).catch(() => {});
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.routeName || !form.driverName) { alert('Route name and driver required'); return; }
    const route: TransportRoute = {
      id: `tr_${Date.now()}`, ...form, capacity: Number(form.capacity),
      termFee: Number(form.termFee), status: 'Active',
      stops: [], studentIds: [], createdAt: todayStr(),
    };
    setRoutes(prev => [route, ...prev]);
    persist(route);
    setIsAdding(false);
    setForm(f => ({ ...f, routeName: '', driverName: '', vehicleReg: '', notes: '' }));
  };

  const assignStudent = (routeId: string) => {
    if (!assignStudentId) return;
    setRoutes(prev => prev.map(r => {
      if (r.id !== routeId) return r;
      if (r.studentIds.includes(assignStudentId)) { alert('Student already on this route'); return r; }
      const updated = { ...r, studentIds: [...r.studentIds, assignStudentId] };
      persist(updated);
      if (selectedRoute?.id === routeId) setSelectedRoute(updated);
      return updated;
    }));
    setAssignStudentId('');
  };

  const removeStudent = (routeId: string, studentId: string) => {
    setRoutes(prev => prev.map(r => {
      if (r.id !== routeId) return r;
      const updated = { ...r, studentIds: r.studentIds.filter(id => id !== studentId) };
      persist(updated);
      if (selectedRoute?.id === routeId) setSelectedRoute(updated);
      return updated;
    }));
  };

  const addStop = (routeId: string) => {
    const stop = stopInput.trim();
    if (!stop) return;
    setRoutes(prev => prev.map(r => {
      if (r.id !== routeId) return r;
      const updated = { ...r, stops: [...r.stops, stop] };
      persist(updated);
      if (selectedRoute?.id === routeId) setSelectedRoute(updated);
      return updated;
    }));
    setStopInput('');
  };

  const toggleRouteStatus = (id: string) => {
    setRoutes(prev => prev.map(r => {
      if (r.id !== id) return r;
      const updated = { ...r, status: r.status === 'Active' ? 'Suspended' as const : 'Active' as const };
      persist(updated);
      if (selectedRoute?.id === id) setSelectedRoute(updated);
      return updated;
    }));
  };

  const filtered = routes.filter(r => {
    const q = searchQ.toLowerCase();
    return (!q || r.routeName.toLowerCase().includes(q) || r.driverName.toLowerCase().includes(q)) &&
           (statusFilter === 'All' || r.status === statusFilter);
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage   = Math.min(page, totalPages);
  const paged      = filtered.slice((safePage-1)*PAGE_SIZE, safePage*PAGE_SIZE);

  const totalPassengers = routes.filter(r => r.status === 'Active').reduce((s, r) => s + r.studentIds.length, 0);
  const totalCapacity   = routes.filter(r => r.status === 'Active').reduce((s, r) => s + r.capacity, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-slate-900">Transport Management</h2>
          <p className="text-slate-500 mt-1">Day scholar bus routes, driver assignments, and student pickup schedules.</p>
        </div>
        <div className="flex items-center gap-2">
          {loading && <RefreshCw className="w-4 h-4 text-indigo-400 animate-spin" />}
          {saveStatus === 'saving' && <span className="flex items-center gap-1 text-xs font-black text-indigo-700 bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-xl"><RefreshCw className="w-3.5 h-3.5 animate-spin" /> Saving…</span>}
          {saveStatus === 'saved'  && <span className="flex items-center gap-1 text-xs font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl"><CheckCircle className="w-3.5 h-3.5" /> Saved</span>}
          {canEdit && (
            <button onClick={() => setIsAdding(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest px-5 py-3 rounded-2xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
              <Plus className="w-4 h-4" /> Add Route
            </button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Active Routes',    value: routes.filter(r=>r.status==='Active').length, color: 'bg-indigo-600 text-white' },
          { label: 'Day Scholars',     value: totalPassengers, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
          { label: 'Seats Available',  value: Math.max(0, totalCapacity - totalPassengers), color: 'bg-blue-50 text-blue-700 border-blue-200' },
          { label: 'Suspended Routes', value: routes.filter(r=>r.status==='Suspended').length, color: 'bg-amber-50 text-amber-700 border-amber-200' },
        ].map(s => (
          <div key={s.label} className={`rounded-2xl border-2 p-4 ${s.color}`}>
            <Bus className="w-5 h-5 mb-2 opacity-70" />
            <div className="text-2xl font-black">{s.value}</div>
            <div className="text-[10px] font-black uppercase tracking-wider opacity-70 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Routes List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input value={searchQ} onChange={e => { setSearchQ(e.target.value); setPage(1); }}
                placeholder="Search route or driver…"
                className="w-full pl-10 pr-4 py-2.5 border-2 border-slate-200 rounded-xl text-sm focus:border-indigo-500 focus:outline-none" />
            </div>
            <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
              className="border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-black bg-white">
              <option>All</option><option>Active</option><option>Suspended</option>
            </select>
          </div>

          <div className="space-y-3">
            {paged.length === 0 ? (
              <div className="bg-white border-2 border-dashed border-slate-300 rounded-2xl p-10 text-center text-slate-400">
                <Bus className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="font-black">No routes found</p>
              </div>
            ) : paged.map(r => (
              <div key={r.id} onClick={() => setSelectedRoute(r.id === selectedRoute?.id ? null : r)}
                className={`bg-white border-2 rounded-2xl p-4 cursor-pointer transition-all hover:-translate-y-0.5 ${r.id === selectedRoute?.id ? 'border-indigo-500 shadow-[3px_3px_0px_#6366f1]' : 'border-slate-200 shadow-sm'}`}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Bus className="w-4 h-4 text-indigo-600" />
                      <h4 className="text-sm font-black text-slate-900">{r.routeName}</h4>
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${r.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{r.status}</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-500 font-mono">
                      <span className="flex items-center gap-1"><Car className="w-3 h-3" />{r.vehicleReg || 'No reg'}</span>
                      <span className="flex items-center gap-1"><User className="w-3 h-3" />{r.driverName || 'No driver'}</span>
                      <span className="flex items-center gap-1"><Sunrise className="w-3 h-3" />{r.morningTime} / <Sunset className="w-3 h-3" />{r.afternoonTime}</span>
                      <span className="flex items-center gap-1"><Armchair className="w-3 h-3" />{r.studentIds.length}/{r.capacity} seats</span>
                    </div>
                    <div className="flex items-center gap-3 mt-2">
                      <span className="text-[10px] font-black text-indigo-600">{USD(r.termFee)}/term</span>
                      <span className="text-[10px] text-slate-400">{r.stops.length} stops</span>
                      <span className="text-[10px] text-slate-400">{r.studentIds.length} students</span>
                    </div>
                  </div>
                  {canEdit && (
                    <div className="flex gap-1 ml-2">
                      <button onClick={e => { e.stopPropagation(); toggleRouteStatus(r.id); }}
                        className="text-[10px] font-black px-2 py-1 rounded-lg border border-slate-200 hover:border-indigo-400 text-slate-600 transition-colors">
                        {r.status === 'Active' ? 'Suspend' : 'Activate'}
                      </button>
                      <button onClick={e => { e.stopPropagation(); remove(r.id); }}
                        className="w-7 h-7 flex items-center justify-center text-red-500 hover:bg-red-50 rounded-lg border border-red-200">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
                {/* Stops preview */}
                {r.stops.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {r.stops.map(stop => (
                      <span key={stop} className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-mono">{stop}</span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between bg-white border-2 border-slate-200 rounded-xl px-4 py-2">
              <span className="text-[11px] text-slate-400 font-mono">{(safePage-1)*PAGE_SIZE+1}–{Math.min(safePage*PAGE_SIZE, filtered.length)} of {filtered.length}</span>
              <div className="flex gap-1">
                <button onClick={() => setPage(p=>Math.max(1,p-1))} disabled={safePage<=1} className="px-3 py-1 rounded-lg border border-slate-300 text-xs font-black disabled:opacity-30">← Prev</button>
                <button onClick={() => setPage(p=>Math.min(totalPages,p+1))} disabled={safePage>=totalPages} className="px-3 py-1 rounded-lg border border-slate-300 text-xs font-black disabled:opacity-30">Next →</button>
              </div>
            </div>
          )}
        </div>

        {/* Detail Panel */}
        <div className="lg:col-span-1">
          {selectedRoute ? (
            <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden sticky top-24 space-y-0">
              <div className="bg-slate-900 px-4 py-3 flex items-center justify-between">
                <span className="text-xs font-black text-white uppercase tracking-widest truncate">{selectedRoute.routeName}</span>
                <button onClick={() => setSelectedRoute(null)}><X className="w-4 h-4 text-slate-400 hover:text-white" /></button>
              </div>
              <div className="p-4 space-y-4">
                {/* Route info */}
                <div className="space-y-2 text-xs">
                  {[['Driver', selectedRoute.driverName], ['Vehicle', selectedRoute.vehicleReg], ['Morning', selectedRoute.morningTime], ['Afternoon', selectedRoute.afternoonTime], ['Term Fee', USD(selectedRoute.termFee)], ['Capacity', String(selectedRoute.capacity)]].map(([k,v]) => (
                    <div key={k} className="flex justify-between"><span className="text-slate-400 font-mono uppercase text-[10px]">{k}</span><span className="font-black text-slate-800">{v || '—'}</span></div>
                  ))}
                </div>
                {/* Stops */}
                <div>
                  <h5 className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Stops ({selectedRoute.stops.length})</h5>
                  <div className="space-y-1 max-h-32 overflow-y-auto">
                    {selectedRoute.stops.map((stop, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs">
                        <MapPin className="w-3 h-3 text-indigo-400 shrink-0" />
                        <span className="font-semibold text-slate-700">{stop}</span>
                      </div>
                    ))}
                  </div>
                  {canEdit && (
                    <div className="flex gap-2 mt-2">
                      <input value={stopInput} onChange={e => setStopInput(e.target.value)}
                        placeholder="Add stop…" className="flex-1 border border-slate-200 rounded-lg px-2 py-1.5 text-xs" />
                      <button onClick={() => addStop(selectedRoute.id)}
                        className="bg-indigo-600 text-white text-xs font-black px-3 py-1.5 rounded-lg">+</button>
                    </div>
                  )}
                </div>
                {/* Students */}
                <div>
                  <h5 className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Students ({selectedRoute.studentIds.length}/{selectedRoute.capacity})</h5>
                  <div className="space-y-1 max-h-40 overflow-y-auto">
                    {selectedRoute.studentIds.map(sid => {
                      const s = students.find(st => st.id === sid);
                      return s ? (
                        <div key={sid} className="flex items-center justify-between text-xs py-1 border-b border-slate-50">
                          <div>
                            <p className="font-black text-slate-800">{s.name}</p>
                            <p className="text-[10px] text-slate-400 font-mono">{s.gradeLevel}</p>
                          </div>
                          {canEdit && (
                            <button onClick={() => removeStudent(selectedRoute.id, sid)}
                              className="text-red-400 hover:text-red-600 transition-colors"><X className="w-3.5 h-3.5" /></button>
                          )}
                        </div>
                      ) : null;
                    })}
                    {selectedRoute.studentIds.length === 0 && <p className="text-[11px] text-slate-400 italic">No students assigned</p>}
                  </div>
                  {canEdit && selectedRoute.studentIds.length < selectedRoute.capacity && (
                    <div className="flex gap-2 mt-2">
                      <select value={assignStudentId} onChange={e => setAssignStudentId(e.target.value)}
                        className="flex-1 border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-semibold">
                        <option value="">— Assign student —</option>
                        {students.filter(s => s.status === 'Active' && !selectedRoute.studentIds.includes(s.id))
                          .map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                      <button onClick={() => assignStudent(selectedRoute.id)}
                        className="bg-emerald-600 text-white text-xs font-black px-3 py-1.5 rounded-lg">+</button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center text-slate-400 sticky top-24">
              <Bus className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm font-black">Select a route</p>
              <p className="text-xs mt-1">Click any route to manage stops and students</p>
            </div>
          )}
        </div>
      </div>

      {/* Add Route Modal */}
      {isAdding && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[6px_6px_0px_#0f172a] w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-900">Add Transport Route</h3>
              <button onClick={() => setIsAdding(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleAdd} className="space-y-3">
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Route Name *</label>
                <input value={form.routeName} onChange={e => setForm(f => ({...f, routeName: e.target.value}))}
                  placeholder="e.g. Route 1 – Harare North" className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Driver Name *</label>
                  <input value={form.driverName} onChange={e => setForm(f => ({...f, driverName: e.target.value}))}
                    placeholder="e.g. Mr. Chigumba" className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" required />
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Vehicle Reg</label>
                  <input value={form.vehicleReg} onChange={e => setForm(f => ({...f, vehicleReg: e.target.value}))}
                    placeholder="e.g. ABC 1234" className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Morning Time</label>
                  <input type="time" value={form.morningTime} onChange={e => setForm(f => ({...f, morningTime: e.target.value}))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Afternoon Time</label>
                  <input type="time" value={form.afternoonTime} onChange={e => setForm(f => ({...f, afternoonTime: e.target.value}))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Capacity</label>
                  <input type="number" min="1" value={form.capacity} onChange={e => setForm(f => ({...f, capacity: Number(e.target.value)}))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Term Fee ($)</label>
                <input type="number" min="0" value={form.termFee} onChange={e => setForm(f => ({...f, termFee: Number(e.target.value)}))}
                  className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" className="flex-1 bg-indigo-600 text-white font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a]">Save Route</button>
                <button type="button" onClick={() => setIsAdding(false)} className="flex-1 bg-slate-100 text-slate-700 font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-200">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
