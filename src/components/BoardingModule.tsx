import React, { useState, useEffect } from 'react';
import { Home, Plus, Trash2, Search, RefreshCw, CheckCircle, X, Users, BedDouble, AlertTriangle } from 'lucide-react';
import { Student } from '../types';

// ── Types ──────────────────────────────────────────────────────────────────
export interface HostelAllocation {
  id: string;
  studentId: string;
  studentName: string;
  hostelName: string;
  roomNumber: string;
  bedSlot: string;
  term: string;
  year: number;
  fee: number;
  status: 'Active' | 'Suspended' | 'Vacated';
  notes: string;
  allocatedAt: string;
  allocatedBy: string;
}

const HOSTELS = ['Boys Block A', 'Boys Block B', 'Girls Block A', 'Girls Block B', 'Junior Hostel'];
const TERMS   = ['Term 1', 'Term 2', 'Term 3'];
const BED_SLOTS = ['A', 'B', 'C', 'D'];
const USD = (n: number) => `$${Number(n).toFixed(2)}`;
const todayStr = () => new Date().toISOString().slice(0, 10);

// ── Component ──────────────────────────────────────────────────────────────
interface Props { students: Student[]; currentUserRole: string; currentUserName: string; }

export default function BoardingModule({ students, currentUserRole, currentUserName }: Props) {
  const [allocations, setAllocations]   = useState<HostelAllocation[]>([]);
  const [loading, setLoading]           = useState(true);
  const [saveStatus, setSaveStatus]     = useState<'idle'|'saving'|'saved'|'error'>('idle');
  const [searchQ, setSearchQ]           = useState('');
  const [hostelFilter, setHostelFilter] = useState('All');
  const [termFilter, setTermFilter]     = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [isAdding, setIsAdding]         = useState(false);
  const [page, setPage]                 = useState(1);
  const PAGE_SIZE = 15;

  const canEdit = ['Super Admin', 'Administrator'].includes(currentUserRole);

  const [form, setForm] = useState({
    studentId: '', hostelName: 'Boys Block A', roomNumber: '', bedSlot: 'A',
    term: 'Term 1', year: new Date().getFullYear(), fee: 150, notes: '',
  });

  useEffect(() => {
    fetch('/api/load-all').then(r => r.json()).then(d => {
      if (Array.isArray(d.hostelAllocations)) setAllocations(d.hostelAllocations);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const save = (alloc: HostelAllocation) => {
    setSaveStatus('saving');
    fetch('/api/hostel-allocations', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(alloc),
    }).then(r => r.json()).then(d => {
      setSaveStatus(d.success ? 'saved' : 'error');
      setTimeout(() => setSaveStatus('idle'), 2500);
    }).catch(() => setSaveStatus('error'));
  };

  const remove = (id: string) => {
    if (!confirm('Remove this hostel allocation?')) return;
    setAllocations(prev => prev.filter(a => a.id !== id));
    fetch(`/api/hostel-allocations/${id}`, { method: 'DELETE' }).catch(() => {});
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.studentId || !form.roomNumber) { alert('Student and room number required'); return; }
    const student = students.find(s => s.id === form.studentId);
    if (!student) return;
    // Check for duplicate active allocation
    const dup = allocations.find(a => a.studentId === form.studentId && a.term === form.term && a.year === form.year && a.status === 'Active');
    if (dup) { alert(`${student.name} already has an active allocation in ${form.term} ${form.year} (${dup.hostelName} ${dup.roomNumber})`); return; }

    const newAlloc: HostelAllocation = {
      id: `ha_${Date.now()}`, studentId: form.studentId, studentName: student.name,
      hostelName: form.hostelName, roomNumber: form.roomNumber, bedSlot: form.bedSlot,
      term: form.term, year: form.year, fee: Number(form.fee),
      status: 'Active', notes: form.notes, allocatedAt: todayStr(), allocatedBy: currentUserName,
    };
    setAllocations(prev => [newAlloc, ...prev]);
    save(newAlloc);
    setIsAdding(false);
    setForm(f => ({ ...f, studentId: '', roomNumber: '', notes: '' }));
  };

  const toggleStatus = (id: string, status: HostelAllocation['status']) => {
    setAllocations(prev => prev.map(a => {
      if (a.id !== id) return a;
      const updated = { ...a, status };
      save(updated);
      return updated;
    }));
  };

  const filtered = allocations.filter(a => {
    const q = searchQ.toLowerCase();
    return (
      (!q || a.studentName.toLowerCase().includes(q) || a.roomNumber.toLowerCase().includes(q)) &&
      (hostelFilter === 'All' || a.hostelName === hostelFilter) &&
      (termFilter === 'All' || a.term === termFilter) &&
      (statusFilter === 'All' || a.status === statusFilter)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage   = Math.min(page, totalPages);
  const paged      = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const stats = {
    total:     allocations.filter(a => a.status === 'Active').length,
    boys:      allocations.filter(a => a.status === 'Active' && a.hostelName.toLowerCase().includes('boy')).length,
    girls:     allocations.filter(a => a.status === 'Active' && a.hostelName.toLowerCase().includes('girl')).length,
    suspended: allocations.filter(a => a.status === 'Suspended').length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-slate-900">Boarding & Hostel</h2>
          <p className="text-slate-500 mt-1">Hostel room allocations and boarding student management — saved to MySQL.</p>
        </div>
        <div className="flex items-center gap-2">
          {loading && <RefreshCw className="w-4 h-4 text-indigo-400 animate-spin" />}
          {saveStatus === 'saving' && <span className="flex items-center gap-1 text-xs font-black text-indigo-700 bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-xl"><RefreshCw className="w-3.5 h-3.5 animate-spin" /> Saving…</span>}
          {saveStatus === 'saved'  && <span className="flex items-center gap-1 text-xs font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl"><CheckCircle className="w-3.5 h-3.5" /> Saved</span>}
          {saveStatus === 'error'  && <span className="text-xs font-black text-red-700 bg-red-50 border border-red-200 px-3 py-1.5 rounded-xl">⚠ Save failed</span>}
          {canEdit && (
            <button onClick={() => setIsAdding(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest px-5 py-3 rounded-2xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
              <Plus className="w-4 h-4" /> Allocate Room
            </button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Active Boarders', value: stats.total,     color: 'bg-indigo-600 text-white', icon: Users },
          { label: 'Boys',           value: stats.boys,      color: 'bg-blue-50 text-blue-700 border-blue-200', icon: BedDouble },
          { label: 'Girls',          value: stats.girls,     color: 'bg-pink-50 text-pink-700 border-pink-200', icon: BedDouble },
          { label: 'Suspended',      value: stats.suspended, color: 'bg-amber-50 text-amber-700 border-amber-200', icon: AlertTriangle },
        ].map(s => { const Icon = s.icon; return (
          <div key={s.label} className={`rounded-2xl border-2 p-4 ${s.color}`}>
            <Icon className="w-5 h-5 mb-2 opacity-70" />
            <div className="text-2xl font-black">{s.value}</div>
            <div className="text-[10px] font-black uppercase tracking-wider opacity-70 mt-0.5">{s.label}</div>
          </div>
        ); })}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input value={searchQ} onChange={e => { setSearchQ(e.target.value); setPage(1); }}
            placeholder="Search student or room…"
            className="w-full pl-10 pr-4 py-2.5 border-2 border-slate-200 rounded-xl text-sm focus:border-indigo-500 focus:outline-none" />
        </div>
        {[
          { val: hostelFilter, set: (v: string) => { setHostelFilter(v); setPage(1); }, opts: ['All', ...HOSTELS], label: 'All Hostels' },
          { val: termFilter,   set: (v: string) => { setTermFilter(v);   setPage(1); }, opts: ['All', ...TERMS],   label: 'All Terms' },
          { val: statusFilter, set: (v: string) => { setStatusFilter(v); setPage(1); }, opts: ['All', 'Active', 'Suspended', 'Vacated'], label: 'All Status' },
        ].map((f, i) => (
          <select key={i} value={f.val} onChange={e => f.set(e.target.value)}
            className="border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-black bg-white focus:border-indigo-500 focus:outline-none">
            {f.opts.map(o => <option key={o}>{o}</option>)}
          </select>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px]">
            <thead>
              <tr className="bg-slate-900 text-white">
                {['Student', 'Hostel', 'Room / Bed', 'Term / Year', 'Fee', 'Status', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-[10px] font-black uppercase tracking-widest">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                  <Home className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="font-black">No allocations found</p>
                </td></tr>
              ) : paged.map(a => (
                <tr key={a.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3">
                    <p className="text-sm font-black text-slate-900">{a.studentName}</p>
                    <p className="text-[10px] text-slate-400 font-mono">{a.studentId}</p>
                  </td>
                  <td className="px-4 py-3 text-sm font-semibold text-slate-700">{a.hostelName}</td>
                  <td className="px-4 py-3">
                    <span className="text-sm font-black text-slate-900">Room {a.roomNumber}</span>
                    {a.bedSlot && <span className="ml-1 text-[10px] bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded font-black">Bed {a.bedSlot}</span>}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-600 font-mono">{a.term} {a.year}</td>
                  <td className="px-4 py-3 text-sm font-black text-emerald-700">{USD(a.fee)}</td>
                  <td className="px-4 py-3">
                    <span className={`text-[10px] font-black uppercase px-2 py-1 rounded-full border ${
                      a.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                      a.status === 'Suspended' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                      'bg-slate-100 text-slate-500 border-slate-200'}`}>
                      {a.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {canEdit && (
                      <div className="flex items-center gap-1.5">
                        {a.status === 'Active' && (
                          <button onClick={() => toggleStatus(a.id, 'Suspended')}
                            className="text-[10px] font-black text-amber-700 bg-amber-50 hover:bg-amber-100 px-2 py-1 rounded-lg border border-amber-200 transition-colors">
                            Suspend
                          </button>
                        )}
                        {a.status === 'Suspended' && (
                          <button onClick={() => toggleStatus(a.id, 'Active')}
                            className="text-[10px] font-black text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2 py-1 rounded-lg border border-emerald-200 transition-colors">
                            Reactivate
                          </button>
                        )}
                        <button onClick={() => toggleStatus(a.id, 'Vacated')}
                          className="text-[10px] font-black text-slate-500 bg-slate-50 hover:bg-slate-100 px-2 py-1 rounded-lg border border-slate-200 transition-colors">
                          Vacate
                        </button>
                        <button onClick={() => remove(a.id)}
                          className="w-7 h-7 flex items-center justify-center text-red-500 hover:bg-red-50 rounded-lg border border-red-200 transition-colors">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t-2 border-slate-200 bg-slate-50">
            <span className="text-[11px] font-black text-slate-400 font-mono">{(safePage-1)*PAGE_SIZE+1}–{Math.min(safePage*PAGE_SIZE, filtered.length)} of {filtered.length}</span>
            <div className="flex items-center gap-1">
              <button onClick={() => setPage(p => Math.max(1, p-1))} disabled={safePage<=1} className="px-3 py-1.5 rounded-xl border-2 border-slate-300 text-xs font-black disabled:opacity-30 hover:border-indigo-500 transition-all">← Prev</button>
              {Array.from({length: totalPages}, (_,i) => i+1).map(p => (
                <button key={p} onClick={() => setPage(p)} className={`w-8 h-8 rounded-xl text-[11px] font-black border-2 transition-all ${p===safePage?'bg-indigo-600 text-white border-slate-900':'bg-white text-slate-600 border-slate-300 hover:border-indigo-400'}`}>{p}</button>
              ))}
              <button onClick={() => setPage(p => Math.min(totalPages, p+1))} disabled={safePage>=totalPages} className="px-3 py-1.5 rounded-xl border-2 border-slate-300 text-xs font-black disabled:opacity-30 hover:border-indigo-500 transition-all">Next →</button>
            </div>
          </div>
        )}
      </div>

      {/* Add Modal */}
      {isAdding && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[6px_6px_0px_#0f172a] w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-900">Allocate Hostel Room</h3>
              <button onClick={() => setIsAdding(false)}><X className="w-5 h-5 text-slate-400 hover:text-slate-700" /></button>
            </div>
            <form onSubmit={handleAdd} className="space-y-3">
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Student *</label>
                <select value={form.studentId} onChange={e => setForm(f => ({...f, studentId: e.target.value}))}
                  className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold" required>
                  <option value="">— Select Student —</option>
                  {students.filter(s => s.status === 'Active').map(s => <option key={s.id} value={s.id}>{s.name} ({s.gradeLevel})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Hostel *</label>
                  <select value={form.hostelName} onChange={e => setForm(f => ({...f, hostelName: e.target.value}))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                    {HOSTELS.map(h => <option key={h}>{h}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Room No. *</label>
                  <input value={form.roomNumber} onChange={e => setForm(f => ({...f, roomNumber: e.target.value}))}
                    placeholder="e.g. 12A" className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" required />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Bed Slot</label>
                  <select value={form.bedSlot} onChange={e => setForm(f => ({...f, bedSlot: e.target.value}))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                    {BED_SLOTS.map(b => <option key={b}>{b}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Term</label>
                  <select value={form.term} onChange={e => setForm(f => ({...f, term: e.target.value}))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                    {TERMS.map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Fee ($)</label>
                  <input type="number" min="0" value={form.fee} onChange={e => setForm(f => ({...f, fee: Number(e.target.value)}))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Notes</label>
                <textarea value={form.notes} onChange={e => setForm(f => ({...f, notes: e.target.value}))}
                  rows={2} placeholder="Optional notes…" className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm resize-none" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" className="flex-1 bg-indigo-600 text-white font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a]">
                  Save Allocation
                </button>
                <button type="button" onClick={() => setIsAdding(false)} className="flex-1 bg-slate-100 text-slate-700 font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-200">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
