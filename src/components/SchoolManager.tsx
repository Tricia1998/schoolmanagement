import React, { useState, useEffect, useCallback } from 'react';
import {
  Building2, Plus, RefreshCw, Search, Edit2, Trash2, Check, X,
  AlertTriangle, Shield, Crown, Users, GraduationCap, Clock,
  CheckCircle, XCircle, ChevronDown, ChevronUp, Key,
} from 'lucide-react';

// ── Types ──────────────────────────────────────────────────────────────────
export interface SchoolRecord {
  id: string;
  name: string;
  address?: string;
  phone?: string;
  email?: string;
  principalName?: string;
  plan: string;
  planExpiry?: string | null;
  status: 'active' | 'suspended' | 'cancelled';
  studentCount: number;
  staffCount: number;
  createdAt?: string;
  createdBy?: string;
  notes?: string;
}

const PLAN_LABELS: Record<string, { label: string; cls: string }> = {
  trial:    { label: 'Trial',    cls: 'bg-slate-100 text-slate-600 border-slate-300' },
  basic:    { label: 'Basic',    cls: 'bg-blue-100 text-blue-700 border-blue-300' },
  standard: { label: 'Standard', cls: 'bg-indigo-100 text-indigo-700 border-indigo-300' },
  premium:  { label: 'Premium',  cls: 'bg-amber-100 text-amber-700 border-amber-300' },
};

const STATUS_LABELS: Record<string, { label: string; cls: string; icon: React.ReactNode }> = {
  active:    { label: 'Active',    cls: 'bg-emerald-100 text-emerald-700 border-emerald-300', icon: <CheckCircle className="w-3 h-3" /> },
  suspended: { label: 'Suspended', cls: 'bg-amber-100 text-amber-700 border-amber-300',       icon: <Clock className="w-3 h-3" /> },
  cancelled: { label: 'Cancelled', cls: 'bg-rose-100 text-rose-700 border-rose-300',          icon: <XCircle className="w-3 h-3" /> },
};

const PLATFORM_KEY = localStorage.getItem('sms_platform_key') || '';
// Always read the latest key from localStorage so the header is current
// even after the user enters their key in the gate form.
const authHeaders = () => ({
  'Content-Type': 'application/json',
  'x-platform-key': localStorage.getItem('sms_platform_key') || '',
});

const EMPTY_FORM = {
  id: '', name: '', address: '', phone: '', email: '',
  principalName: '', plan: 'trial', planExpiry: '', password: '', notes: '',
};

// ── Component ──────────────────────────────────────────────────────────────
export default function SchoolManager() {
  const [schools, setSchools]         = useState<SchoolRecord[]>([]);
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState<string | null>(null);
  const [search, setSearch]           = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterPlan, setFilterPlan]   = useState('All');
  const [showForm, setShowForm]       = useState(false);
  const [form, setForm]               = useState({ ...EMPTY_FORM });
  const [formError, setFormError]     = useState<string | null>(null);
  const [saving, setSaving]           = useState(false);
  const [deletingId, setDeletingId]   = useState<string | null>(null);
  const [expanded, setExpanded]       = useState<string | null>(null);
  const [editingId, setEditingId]     = useState<string | null>(null);
  const [editForm, setEditForm]       = useState<any>({});
  const [platformKey, setPlatformKey] = useState(PLATFORM_KEY);
  const [keyInput, setKeyInput]       = useState('');
  const [statsLoading, setStatsLoading] = useState<string | null>(null);

  // ── Fetch schools ────────────────────────────────────────────────────────
  const fetchSchools = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const res = await fetch('/api/schools', { headers: authHeaders() });
      const data = await res.json();
      if (!data.success) { setError(data.error || 'Failed to load schools.'); setLoading(false); return; }
      setSchools(data.schools);
    } catch (e: any) { setError('Server unreachable.'); }
    setLoading(false);
  }, [platformKey]);

  useEffect(() => { if (platformKey) fetchSchools(); }, [fetchSchools]);

  // ── Refresh stats for one school ─────────────────────────────────────────
  const refreshStats = async (id: string) => {
    setStatsLoading(id);
    try {
      const res = await fetch(`/api/schools/${id}/stats`, { headers: authHeaders() });
      const data = await res.json();
      if (data.success) {
        setSchools(prev => prev.map(s => s.id === id ? { ...s, studentCount: data.studentCount, staffCount: data.staffCount } : s));
      }
    } catch {}
    setStatsLoading(null);
  };

  // ── Create school ────────────────────────────────────────────────────────
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault(); setFormError(null);
    if (!form.id.trim() || !form.name.trim() || !form.password.trim()) {
      setFormError('School ID, name and password are required.'); return;
    }
    if (!/^[a-z0-9-]+$/.test(form.id)) {
      setFormError('School ID must be lowercase letters, numbers and hyphens only.'); return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/schools', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!data.success) { setFormError(data.error || 'Failed to create school.'); setSaving(false); return; }
      setSchools(prev => [data.school, ...prev]);
      setForm({ ...EMPTY_FORM }); setShowForm(false);
    } catch { setFormError('Server error.'); }
    setSaving(false);
  };

  // ── Update school ────────────────────────────────────────────────────────
  const handleUpdate = async (id: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/schools/${id}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify(editForm),
      });
      const data = await res.json();
      if (!data.success) { alert('Update failed: ' + data.error); setSaving(false); return; }
      setSchools(prev => prev.map(s => s.id === id ? { ...s, ...data.school } : s));
      setEditingId(null);
    } catch { alert('Server error.'); }
    setSaving(false);
  };

  // ── Delete school ────────────────────────────────────────────────────────
  const handleDelete = async (id: string) => {
    if (!confirm(`Delete school "${id}" from the registry?\n\nNote: this removes the school registration only. All scoped data rows remain in the database.`)) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/schools/${id}`, { method: 'DELETE', headers: authHeaders() });
      const data = await res.json();
      if (data.success) setSchools(prev => prev.filter(s => s.id !== id));
      else alert('Delete failed: ' + data.error);
    } catch { alert('Server error.'); }
    setDeletingId(null);
  };

  // ── Filtered list ────────────────────────────────────────────────────────
  const visible = schools.filter(s => {
    const q = search.toLowerCase();
    const matchSearch = !q || s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q)
      || (s.email ?? '').toLowerCase().includes(q) || (s.principalName ?? '').toLowerCase().includes(q);
    const matchStatus = filterStatus === 'All' || s.status === filterStatus;
    const matchPlan   = filterPlan   === 'All' || s.plan   === filterPlan;
    return matchSearch && matchStatus && matchPlan;
  });

  const totalStudents = schools.reduce((n, s) => n + (s.studentCount || 0), 0);
  const totalStaff    = schools.reduce((n, s) => n + (s.staffCount || 0), 0);
  const active        = schools.filter(s => s.status === 'active').length;

  // ── Platform key gate ────────────────────────────────────────────────────
  if (!platformKey) {
    return (
      <div className="max-w-md mx-auto mt-16 bg-white border-2 border-slate-900 rounded-3xl shadow-[6px_6px_0px_#0f172a] p-8 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-slate-900 rounded-2xl flex items-center justify-center">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900">Platform Admin</h2>
            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Schools Registry</p>
          </div>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          Enter the platform admin key to manage registered schools. This key is set via the <code className="bg-slate-100 px-1 rounded font-mono text-xs">PLATFORM_ADMIN_KEY</code> environment variable.
        </p>
        <form onSubmit={e => { e.preventDefault(); if (keyInput.trim()) { localStorage.setItem('sms_platform_key', keyInput.trim()); setPlatformKey(keyInput.trim()); } }}>
          <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">Platform Admin Key</label>
          <div className="flex gap-2">
            <input type="password" value={keyInput} onChange={e => setKeyInput(e.target.value)}
              placeholder="Enter platform key…" required
              className="flex-1 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:border-indigo-400" />
            <button type="submit"
              className="px-4 py-2.5 bg-slate-900 hover:bg-slate-700 text-white rounded-xl text-xs font-black uppercase tracking-widest border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] transition-all flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5" /> Unlock
            </button>
          </div>
        </form>
      </div>
    );
  }

  // ── Main render ───────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-slate-900 flex items-center gap-2">
            <Building2 className="w-8 h-8 text-indigo-600" /> Schools Registry
          </h2>
          <p className="text-slate-500 mt-1 text-sm">Central management of all schools on this platform. Each school's data is fully isolated by school ID.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchSchools} disabled={loading}
            className="px-3 py-2.5 bg-white border-2 border-slate-200 hover:border-indigo-400 text-slate-600 rounded-xl transition-all flex items-center gap-1.5 text-xs font-black uppercase tracking-widest">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button onClick={() => { setShowForm(true); setFormError(null); setForm({ ...EMPTY_FORM }); }}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest px-4 py-2.5 rounded-xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
            <Plus className="w-4 h-4" /> Register School
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Schools',   value: schools.length, cls: 'text-slate-900' },
          { label: 'Active',          value: active,         cls: 'text-emerald-600' },
          { label: 'Total Students',  value: totalStudents,  cls: 'text-indigo-600' },
          { label: 'Total Staff',     value: totalStaff,     cls: 'text-amber-600' },
        ].map(c => (
          <div key={c.label} className="bg-white border-2 border-slate-200 rounded-2xl p-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{c.label}</p>
            <p className={`text-3xl font-black mt-1 ${c.cls}`}>{c.value.toLocaleString()}</p>
          </div>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div className="bg-rose-50 border-2 border-rose-300 rounded-2xl p-4 flex gap-3 items-start">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-black text-rose-800">{error}</p>
            <button onClick={() => { localStorage.removeItem('sms_platform_key'); setPlatformKey(''); }}
              className="text-[10px] text-rose-500 hover:text-rose-700 font-black underline mt-1">Clear key & re-authenticate</button>
          </div>
        </div>
      )}

      {/* Register form */}
      {showForm && (
        <div className="bg-white border-2 border-indigo-400 rounded-3xl shadow-[4px_4px_0px_#6366f1] overflow-hidden">
          <div className="px-6 py-4 bg-indigo-600 text-white flex items-center justify-between">
            <h3 className="font-black tracking-tight">Register New School</h3>
            <button onClick={() => setShowForm(false)} className="p-1.5 hover:bg-indigo-500 rounded-lg transition-colors"><X className="w-4 h-4" /></button>
          </div>
          <form onSubmit={handleCreate} className="p-6 space-y-4">
            {formError && (
              <div className="bg-rose-50 border-2 border-rose-300 rounded-xl p-3 flex gap-2 text-xs font-semibold text-rose-800">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />{formError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[
                { label: 'School ID (slug) *', key: 'id',            placeholder: 'e.g. greenview-primary', hint: 'lowercase, hyphens only' },
                { label: 'School Name *',       key: 'name',          placeholder: 'e.g. Greenview Primary School' },
                { label: 'Principal Name',       key: 'principalName', placeholder: 'e.g. Mrs. Jane Doe' },
                { label: 'Email',                key: 'email',         placeholder: 'admin@school.edu', type: 'email' },
                { label: 'Phone',                key: 'phone',         placeholder: '+263 77 100 0000' },
                { label: 'Address',              key: 'address',       placeholder: '123 Main Street, Harare' },
              ].map(f => (
                <div key={f.key}>
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">{f.label}</label>
                  <input type={(f as any).type || 'text'} value={(form as any)[f.key]}
                    onChange={e => setForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                    placeholder={f.placeholder}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-indigo-400" />
                  {f.hint && <p className="text-[9px] text-slate-400 mt-0.5 font-mono">{f.hint}</p>}
                </div>
              ))}
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">Plan</label>
                <select value={form.plan} onChange={e => setForm(p => ({ ...p, plan: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-indigo-400">
                  {['trial', 'basic', 'standard', 'premium'].map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">Plan Expiry</label>
                <input type="date" value={form.planExpiry} onChange={e => setForm(p => ({ ...p, planExpiry: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:border-indigo-400" />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">School Password *</label>
                <input type="password" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  placeholder="Min 8 characters"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-indigo-400" />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">Notes</label>
              <textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                rows={2} placeholder="Optional notes about this school…"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold resize-none focus:outline-none focus:border-indigo-400" />
            </div>
            <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setShowForm(false)}
                className="px-4 py-2 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-black uppercase tracking-widest transition-all">Cancel</button>
              <button type="submit" disabled={saving}
                className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-black uppercase tracking-widest border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] transition-all">
                {saving ? <><div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />Saving…</> : <><Check className="w-3.5 h-3.5" />Register School</>}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, ID, email, principal…"
            className="w-full pl-10 pr-4 py-2.5 border-2 border-slate-200 rounded-xl text-sm focus:border-indigo-500 focus:outline-none" />
        </div>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
          className="border-2 border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold bg-white focus:border-indigo-500 focus:outline-none">
          <option value="All">All Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select value={filterPlan} onChange={e => setFilterPlan(e.target.value)}
          className="border-2 border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold bg-white focus:border-indigo-500 focus:outline-none">
          <option value="All">All Plans</option>
          {['trial', 'basic', 'standard', 'premium'].map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
        </select>
      </div>

      {/* Schools list */}
      {loading ? (
        <div className="bg-white border-2 border-slate-200 rounded-3xl p-16 flex flex-col items-center gap-3 text-slate-400">
          <RefreshCw className="w-8 h-8 animate-spin" /><p className="font-black text-sm">Loading schools…</p>
        </div>
      ) : visible.length === 0 ? (
        <div className="bg-white border-2 border-slate-200 rounded-3xl p-16 text-center">
          <Building2 className="w-12 h-12 text-slate-200 mx-auto mb-4" />
          <p className="font-black text-slate-400">{schools.length === 0 ? 'No schools registered yet.' : 'No schools match your filters.'}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map(school => {
            const plan   = PLAN_LABELS[school.plan]   || PLAN_LABELS.trial;
            const status = STATUS_LABELS[school.status] || STATUS_LABELS.active;
            const expired = school.planExpiry ? school.planExpiry < new Date().toISOString().slice(0, 10) : false;
            const isEditing = editingId === school.id;
            const isOpen    = expanded === school.id;
            return (
              <div key={school.id} className={`bg-white border-2 rounded-2xl overflow-hidden transition-all ${isOpen ? 'border-indigo-400 shadow-[4px_4px_0px_#6366f1]' : 'border-slate-200 hover:border-slate-300'}`}>
                {/* Card header */}
                <div className="flex items-center gap-3 px-5 py-4 cursor-pointer" onClick={() => setExpanded(isOpen ? null : school.id)}>
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-black text-sm border border-indigo-200 shrink-0">
                    {school.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-black text-slate-900 truncate">{school.name}</p>
                    <p className="text-[10px] text-slate-400 font-mono mt-0.5">ID: {school.id}{school.principalName ? ` · ${school.principalName}` : ''}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border flex items-center gap-1 ${status.cls}`}>{status.icon}{status.label}</span>
                    <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border ${plan.cls}`}>{plan.label}</span>
                    {expired && <span className="text-[10px] font-black px-2 py-1 rounded-full bg-rose-100 text-rose-700 border border-rose-300">Expired</span>}
                    <button type="button" onClick={e => { e.stopPropagation(); setEditingId(school.id); setEditForm({ name: school.name, address: school.address || '', phone: school.phone || '', email: school.email || '', principalName: school.principalName || '', plan: school.plan, planExpiry: school.planExpiry || '', status: school.status, password: '', notes: school.notes || '' }); }}
                      className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"><Edit2 className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={e => { e.stopPropagation(); handleDelete(school.id); }} disabled={deletingId === school.id}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors disabled:opacity-50">
                      {deletingId === school.id ? <div className="w-3.5 h-3.5 border-2 border-rose-400 border-t-transparent rounded-full animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                    </button>
                    {isOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                  </div>
                </div>

                {/* Edit form */}
                {isEditing && (
                  <div className="border-t border-indigo-100 bg-indigo-50/30 px-5 py-4 space-y-3">
                    <p className="text-[10px] font-black uppercase tracking-widest text-indigo-600">Edit School Details</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {[
                        { label: 'School Name',     key: 'name' },
                        { label: 'Principal Name',  key: 'principalName' },
                        { label: 'Email',           key: 'email', type: 'email' },
                        { label: 'Phone',           key: 'phone' },
                        { label: 'Address',         key: 'address' },
                        { label: 'Plan Expiry',     key: 'planExpiry', type: 'date' },
                      ].map(f => (
                        <div key={f.key}>
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">{f.label}</label>
                          <input type={f.type || 'text'} value={editForm[f.key] || ''}
                            onChange={e => setEditForm((p: any) => ({ ...p, [f.key]: e.target.value }))}
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-indigo-400" />
                        </div>
                      ))}
                      <div>
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">Plan</label>
                        <select value={editForm.plan || 'trial'} onChange={e => setEditForm((p: any) => ({ ...p, plan: e.target.value }))}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-indigo-400">
                          {['trial', 'basic', 'standard', 'premium'].map(pl => <option key={pl} value={pl}>{pl.charAt(0).toUpperCase() + pl.slice(1)}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">Status</label>
                        <select value={editForm.status || 'active'} onChange={e => setEditForm((p: any) => ({ ...p, status: e.target.value }))}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-indigo-400">
                          {['active', 'suspended', 'cancelled'].map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">New Password (leave blank to keep)</label>
                        <input type="password" value={editForm.password || ''} placeholder="••••••••"
                          onChange={e => setEditForm((p: any) => ({ ...p, password: e.target.value }))}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-indigo-400" />
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">Notes</label>
                      <textarea value={editForm.notes || ''} onChange={e => setEditForm((p: any) => ({ ...p, notes: e.target.value }))}
                        rows={2} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold resize-none focus:outline-none focus:border-indigo-400" />
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button onClick={() => handleUpdate(school.id)} disabled={saving}
                        className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-black uppercase tracking-widest border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] transition-all">
                        {saving ? <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Check className="w-3.5 h-3.5" />} Save
                      </button>
                      <button onClick={() => setEditingId(null)}
                        className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-black uppercase tracking-widest transition-all">
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* Expanded detail */}
                {isOpen && !isEditing && (
                  <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-4 space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="bg-white border border-slate-200 rounded-xl p-3">
                        <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">Students</p>
                        <p className="text-xl font-black text-indigo-600 mt-0.5 flex items-center gap-1.5">
                          <GraduationCap className="w-4 h-4" />{school.studentCount.toLocaleString()}
                        </p>
                      </div>
                      <div className="bg-white border border-slate-200 rounded-xl p-3">
                        <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">Staff</p>
                        <p className="text-xl font-black text-emerald-600 mt-0.5 flex items-center gap-1.5">
                          <Users className="w-4 h-4" />{school.staffCount.toLocaleString()}
                        </p>
                      </div>
                      <div className="bg-white border border-slate-200 rounded-xl p-3">
                        <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">Plan Expiry</p>
                        <p className={`text-sm font-black mt-0.5 font-mono ${expired ? 'text-rose-600' : 'text-slate-700'}`}>
                          {school.planExpiry || '—'}
                        </p>
                      </div>
                      <div className="bg-white border border-slate-200 rounded-xl p-3">
                        <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">Registered</p>
                        <p className="text-sm font-black text-slate-700 mt-0.5 font-mono">
                          {school.createdAt ? new Date(school.createdAt).toLocaleDateString() : '—'}
                        </p>
                      </div>
                    </div>
                    {/* Contact info */}
                    <div className="text-xs text-slate-500 space-y-0.5">
                      {school.email        && <p>✉ {school.email}</p>}
                      {school.phone        && <p>📞 {school.phone}</p>}
                      {school.address      && <p>📍 {school.address}</p>}
                      {school.notes        && <p className="italic text-slate-400 mt-1">"{school.notes}"</p>}
                    </div>
                    {/* Refresh stats */}
                    <button onClick={() => refreshStats(school.id)} disabled={statsLoading === school.id}
                      className="flex items-center gap-1.5 text-[11px] font-black text-slate-500 hover:text-indigo-600 border border-slate-200 hover:border-indigo-300 bg-white rounded-xl px-3 py-1.5 transition-all">
                      <RefreshCw className={`w-3.5 h-3.5 ${statsLoading === school.id ? 'animate-spin' : ''}`} />
                      Refresh Counts
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Footer info */}
      <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-4 flex items-start gap-3">
        <Shield className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-500 space-y-1">
          <p className="font-black text-slate-700">How school isolation works</p>
          <p>Each school has a unique ID (slug). The frontend sends <code className="bg-slate-100 px-1 rounded font-mono text-[10px]">X-School-ID: &lt;id&gt;</code> on every API request after login. The server scopes all DB reads and writes to that ID — no school can ever see another school's data.</p>
          <p>Set <code className="bg-slate-100 px-1 rounded font-mono text-[10px]">PLATFORM_ADMIN_KEY</code> in your <code className="bg-slate-100 px-1 rounded font-mono text-[10px]">.env</code> to protect this management panel.</p>
        </div>
      </div>
    </div>
  );
}
