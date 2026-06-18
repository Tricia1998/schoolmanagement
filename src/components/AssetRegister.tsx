import React, { useState } from 'react';
import { Check, Plus, Search, X } from 'lucide-react';
import { Asset, AssetCategory, AssetStatus } from '../types';

interface Props {
  assets: Asset[];
  setAssets: React.Dispatch<React.SetStateAction<Asset[]>>;
  saveAsset: (asset: Asset) => Promise<void>;
  currentUserRole: string;
}

const EMPTY_ASSET: Asset = {
  id: '',
  name: '',
  category: 'Furniture',
  serialNumber: '',
  purchaseDate: new Date().toISOString().slice(0, 10),
  purchasePrice: 0,
  currentValue: 0,
  status: 'Available',
  location: '',
  assignedTo: '',
  notes: '',
};

const statusBadge = (s: AssetStatus) =>
  s === 'Available'   ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
  s === 'In Use'      ? 'bg-indigo-100 text-indigo-800 border-indigo-200' :
  s === 'Maintenance' ? 'bg-amber-100 text-amber-800 border-amber-200' :
  s === 'Retired'     ? 'bg-slate-100 text-slate-600 border-slate-200' :
                        'bg-rose-100 text-rose-800 border-rose-200';

const CATEGORIES: AssetCategory[] = ['Furniture','Technology','Sports Equipment','Library','Laboratory','Transport','Other'];
const STATUSES: AssetStatus[]     = ['Available','In Use','Maintenance','Retired','Lost'];

// ── Small reusable text / number input ────────────────────────────────────
function FieldInput({ label, value, onChange, type = 'text', placeholder = '' }: {
  label: string; value: string | number;
  onChange: (v: string) => void;
  type?: string; placeholder?: string;
}) {
  return (
    <div>
      <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">{label}</label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full mt-1 px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg bg-white focus:border-indigo-400 focus:outline-none"
      />
    </div>
  );
}

// ── All form fields for add / edit ─────────────────────────────────────────
function AssetFormFields({ draft, setDraft }: {
  draft: Asset;
  setDraft: React.Dispatch<React.SetStateAction<Asset>>;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <FieldInput label="Name *" value={draft.name} onChange={v => setDraft(d => ({ ...d, name: v }))} placeholder="e.g. Dell Laptop" />
      <div>
        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Category *</label>
        <select
          value={draft.category}
          onChange={e => setDraft(d => ({ ...d, category: e.target.value as AssetCategory }))}
          className="w-full mt-1 px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg bg-white focus:border-indigo-400 focus:outline-none"
        >
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div>
        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Status *</label>
        <select
          value={draft.status}
          onChange={e => setDraft(d => ({ ...d, status: e.target.value as AssetStatus }))}
          className="w-full mt-1 px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg bg-white focus:border-indigo-400 focus:outline-none"
        >
          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <FieldInput label="Location *"        value={draft.location}           onChange={v => setDraft(d => ({ ...d, location: v }))}                              placeholder="e.g. Room 3A" />
      <FieldInput label="Serial Number"     value={draft.serialNumber ?? ''}  onChange={v => setDraft(d => ({ ...d, serialNumber: v }))}                          placeholder="Optional" />
      <FieldInput label="Purchase Date"     value={draft.purchaseDate}        onChange={v => setDraft(d => ({ ...d, purchaseDate: v }))}                           type="date" />
      <FieldInput label="Purchase Price ($)" value={draft.purchasePrice}      onChange={v => setDraft(d => ({ ...d, purchasePrice: parseFloat(v) || 0 }))}         type="number" />
      <FieldInput label="Current Value ($)"  value={draft.currentValue}       onChange={v => setDraft(d => ({ ...d, currentValue: parseFloat(v) || 0 }))}          type="number" />
      <div className="sm:col-span-2">
        <FieldInput label="Assigned To" value={draft.assignedTo ?? ''} onChange={v => setDraft(d => ({ ...d, assignedTo: v }))} placeholder="Name or department" />
      </div>
      <div className="sm:col-span-2">
        <FieldInput label="Notes" value={draft.notes ?? ''} onChange={v => setDraft(d => ({ ...d, notes: v }))} placeholder="Optional notes" />
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────
export default function AssetRegister({ assets, setAssets, saveAsset, currentUserRole }: Props) {
  const canEdit = currentUserRole === 'Super Admin' || currentUserRole === 'Administrator';

  const [assetSearch,       setAssetSearch]       = useState('');
  const [assetCatFilter,    setAssetCatFilter]    = useState<string>('All');
  const [assetStatusFilter, setAssetStatusFilter] = useState<string>('All');
  const [editingId,         setEditingId]         = useState<string | null>(null);
  const [editDraft,         setEditDraft]         = useState<Asset>({ ...EMPTY_ASSET });
  const [isAdding,          setIsAdding]          = useState(false);
  const [addDraft,          setAddDraft]          = useState<Asset>({ ...EMPTY_ASSET });
  const [savingId,          setSavingId]          = useState<string | null>(null);
  const [deleteConfirmId,   setDeleteConfirmId]   = useState<string | null>(null);

  const filtered = assets.filter(a => {
    const q           = assetSearch.toLowerCase();
    const matchSearch = !q
      || a.name.toLowerCase().includes(q)
      || (a.serialNumber ?? '').toLowerCase().includes(q)
      || a.location.toLowerCase().includes(q)
      || (a.assignedTo ?? '').toLowerCase().includes(q);
    const matchCat    = assetCatFilter    === 'All' || a.category === assetCatFilter;
    const matchStatus = assetStatusFilter === 'All' || a.status   === assetStatusFilter;
    return matchSearch && matchCat && matchStatus;
  });

  const handleSaveEdit = async (id: string) => {
    setSavingId(id);
    setAssets(prev => prev.map(a => a.id === id ? editDraft : a));
    await saveAsset(editDraft);
    setSavingId(null);
    setEditingId(null);
  };

  const handleAddSave = async () => {
    const newId  = 'asset_' + Date.now();
    const toSave = { ...addDraft, id: newId };
    setSavingId('__new__');
    setAssets(prev => [...prev, toSave]);
    await saveAsset(toSave);
    setSavingId(null);
    setIsAdding(false);
    setAddDraft({ ...EMPTY_ASSET });
  };

  const handleDelete = async (id: string) => {
    setAssets(prev => prev.filter(a => a.id !== id));
    try { await fetch(`/api/assets/${id}`, { method: 'DELETE' }); }
    catch (e) { console.error('Asset delete error', e); }
    setDeleteConfirmId(null);
    if (editingId === id) setEditingId(null);
  };

  return (
    <div className="space-y-6" id="asset-register">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-slate-900">Asset Register</h2>
          <p className="text-slate-500 mt-1">Track school assets, equipment, furniture, and inventory items.</p>
        </div>
        {canEdit && (
          <button
            onClick={() => { setAddDraft({ ...EMPTY_ASSET }); setIsAdding(true); setEditingId(null); }}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest px-4 py-2.5 rounded-xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all"
          >
            <Plus className="w-4 h-4" /> Add Asset
          </button>
        )}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total',       value: assets.length,                                         cls: 'text-slate-900' },
          { label: 'Available',   value: assets.filter(a => a.status === 'Available').length,   cls: 'text-emerald-600' },
          { label: 'In Use',      value: assets.filter(a => a.status === 'In Use').length,      cls: 'text-indigo-600' },
          { label: 'Maintenance', value: assets.filter(a => a.status === 'Maintenance').length, cls: 'text-amber-600' },
        ].map(c => (
          <div key={c.label} className="bg-white p-5 rounded-2xl border-2 border-slate-200">
            <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">{c.label}</div>
            <div className={`text-3xl font-black mt-1 ${c.cls}`}>{c.value}</div>
          </div>
        ))}
      </div>

      {/* Add form */}
      {isAdding && canEdit && (
        <div className="bg-white border-2 border-indigo-400 rounded-3xl shadow-[4px_4px_0px_#6366f1] overflow-hidden">
          <div className="px-6 py-4 bg-indigo-600 text-white flex items-center justify-between">
            <h3 className="font-black tracking-tight">New Asset</h3>
            <button onClick={() => setIsAdding(false)} className="p-1.5 hover:bg-indigo-500 rounded-lg transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-6 space-y-4">
            <AssetFormFields draft={addDraft} setDraft={setAddDraft} />
            <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                onClick={() => setIsAdding(false)}
                className="px-4 py-2 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-black uppercase tracking-widest transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleAddSave}
                disabled={!addDraft.name.trim() || !addDraft.location.trim() || savingId === '__new__'}
                className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-black uppercase tracking-widest border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] transition-all"
              >
                {savingId === '__new__'
                  ? <><div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" /> Saving…</>
                  : <><Check className="w-3.5 h-3.5" /> Save Asset</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search & filter bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={assetSearch}
            onChange={e => setAssetSearch(e.target.value)}
            placeholder="Search by name, serial, location, assignee…"
            className="w-full pl-10 pr-4 py-2.5 border-2 border-slate-200 rounded-xl text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <select
          value={assetCatFilter}
          onChange={e => setAssetCatFilter(e.target.value)}
          className="border-2 border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold bg-white focus:border-indigo-500 focus:outline-none"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select
          value={assetStatusFilter}
          onChange={e => setAssetStatusFilter(e.target.value)}
          className="border-2 border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold bg-white focus:border-indigo-500 focus:outline-none"
        >
          <option value="All">All Statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Asset table */}
      <div className="bg-white border-2 border-slate-200 rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-900 text-white">
              <tr>
                <th className="px-5 py-4 text-[10px] font-black uppercase tracking-widest">Asset Name</th>
                <th className="px-5 py-4 text-[10px] font-black uppercase tracking-widest">Category</th>
                <th className="px-5 py-4 text-[10px] font-black uppercase tracking-widest">Serial #</th>
                <th className="px-5 py-4 text-[10px] font-black uppercase tracking-widest">Status</th>
                <th className="px-5 py-4 text-[10px] font-black uppercase tracking-widest">Location</th>
                <th className="px-5 py-4 text-[10px] font-black uppercase tracking-widest">Value</th>
                {canEdit && <th className="px-5 py-4 text-[10px] font-black uppercase tracking-widest">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={canEdit ? 7 : 6} className="px-6 py-12 text-center text-slate-400 text-sm">
                    {assets.length === 0
                      ? 'No assets registered yet. Click "Add Asset" to get started.'
                      : 'No assets match your search or filters.'}
                  </td>
                </tr>
              ) : filtered.map(asset => (
                <React.Fragment key={asset.id}>
                  <tr className={`hover:bg-slate-50/70 transition-colors ${editingId === asset.id ? 'bg-indigo-50/40' : ''}`}>
                    <td className="px-5 py-4">
                      <div className="font-bold text-slate-900 text-sm">{asset.name}</div>
                      {asset.assignedTo && <div className="text-[10px] text-slate-400 mt-0.5">Assigned: {asset.assignedTo}</div>}
                    </td>
                    <td className="px-5 py-4">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700">{asset.category}</span>
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600 font-mono">{asset.serialNumber || '—'}</td>
                    <td className="px-5 py-4">
                      <span className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-wider rounded-full border ${statusBadge(asset.status)}`}>
                        {asset.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">{asset.location}</td>
                    <td className="px-5 py-4 text-sm font-black text-slate-900">${Number(asset.currentValue).toLocaleString()}</td>
                    {canEdit && (
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          {editingId === asset.id ? (
                            <>
                              <button
                                onClick={() => handleSaveEdit(asset.id)}
                                disabled={savingId === asset.id}
                                className="flex items-center gap-1 text-[11px] font-black text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 px-2.5 py-1.5 rounded-lg border border-emerald-700 transition-colors"
                              >
                                {savingId === asset.id
                                  ? <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                  : <Check className="w-3 h-3" />} Save
                              </button>
                              <button
                                onClick={() => setEditingId(null)}
                                className="text-[11px] font-black text-slate-600 bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 rounded-lg border border-slate-200 transition-colors"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => { setEditDraft({ ...asset }); setEditingId(asset.id); setIsAdding(false); }}
                                className="text-[11px] font-black text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1.5 rounded-lg border border-indigo-200 transition-colors"
                              >
                                Edit
                              </button>
                              {deleteConfirmId === asset.id ? (
                                <div className="flex items-center gap-1">
                                  <button onClick={() => handleDelete(asset.id)} className="text-[11px] font-black text-white bg-rose-600 hover:bg-rose-700 px-2.5 py-1.5 rounded-lg border border-rose-700 transition-colors">
                                    Confirm
                                  </button>
                                  <button onClick={() => setDeleteConfirmId(null)} className="text-[11px] font-black text-slate-600 bg-slate-100 hover:bg-slate-200 px-2 py-1.5 rounded-lg border border-slate-200">
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => setDeleteConfirmId(asset.id)}
                                  className="text-[11px] font-black text-rose-700 bg-rose-50 hover:bg-rose-100 px-2.5 py-1.5 rounded-lg border border-rose-200 transition-colors"
                                >
                                  Delete
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                  {/* Inline edit form row */}
                  {editingId === asset.id && (
                    <tr className="bg-indigo-50/30">
                      <td colSpan={canEdit ? 7 : 6} className="px-5 py-5">
                        <AssetFormFields draft={editDraft} setDraft={setEditDraft} />
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length > 0 && (
          <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Showing {filtered.length} of {assets.length} asset{assets.length !== 1 ? 's' : ''}</span>
            <span>
              Total current value:{' '}
              <strong className="text-slate-900">
                ${assets.reduce((s, a) => s + Number(a.currentValue), 0).toLocaleString()}
              </strong>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
