import React, { useState, useEffect, useCallback } from 'react';
import {
  Database, RefreshCw, ChevronLeft, ChevronRight,
  Search, AlertTriangle, CheckCircle, Table2, X,
  Eye, EyeOff,
} from 'lucide-react';

// ── Table definitions ──────────────────────────────────────────────────────
interface TableDef {
  key: string;
  label: string;
  endpoint: string;
  icon: string;
  // columns to hide by default (e.g. huge base64 fields)
  hiddenByDefault?: string[];
}

const TABLES: TableDef[] = [
  { key: 'students',             label: 'Students',              endpoint: '/api/db-view/students',             icon: '🎓' },
  { key: 'attendance',           label: 'Attendance',            endpoint: '/api/db-view/attendance',           icon: '📅' },
  { key: 'biometric_enrollments',label: 'Biometric Enrollments', endpoint: '/api/db-view/biometric_enrollments', icon: '👁️', hiddenByDefault: ['facePhoto', 'faceDescriptor'] },
  { key: 'biometric_records',    label: 'Biometric Records',     endpoint: '/api/db-view/biometric_records',    icon: '🔏' },
  { key: 'grades',               label: 'Grades',                endpoint: '/api/db-view/grades',               icon: '📊' },
  { key: 'exam_results',         label: 'Exam Results',          endpoint: '/api/db-view/exam_results',         icon: '📝' },
  { key: 'users',                label: 'User Accounts',         endpoint: '/api/db-view/users',                icon: '👤' },
  { key: 'payroll',              label: 'Payroll',               endpoint: '/api/db-view/payroll',              icon: '💰' },
  { key: 'library',              label: 'Library Books',         endpoint: '/api/db-view/library',              icon: '📚' },
  { key: 'notices',              label: 'Notices',               endpoint: '/api/db-view/notices',              icon: '📢' },
  { key: 'lesson_plans',         label: 'Lesson Plans',          endpoint: '/api/db-view/lesson_plans',         icon: '📋' },
  { key: 'notifications',        label: 'Notification Logs',     endpoint: '/api/db-view/notifications',        icon: '🔔' },
  { key: 'assets',               label: 'Assets',                endpoint: '/api/db-view/assets',               icon: '🗄️' },
  { key: 'schools',              label: 'Registered Schools',    endpoint: '/api/db-view/schools',              icon: '🏫' },
];

const PAGE_SIZE = 20;

// ── Component ──────────────────────────────────────────────────────────────
export default function DatabaseViewer() {
  const [activeTable, setActiveTable]   = useState<TableDef>(TABLES[0]);
  const [rows, setRows]                 = useState<Record<string, any>[]>([]);
  const [columns, setColumns]           = useState<string[]>([]);
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState<string | null>(null);
  const [total, setTotal]               = useState(0);
  const [page, setPage]                 = useState(1);
  const [search, setSearch]             = useState('');
  const [dbStatus, setDbStatus]         = useState<'checking' | 'connected' | 'offline'>('checking');
  const [hiddenCols, setHiddenCols]     = useState<Set<string>>(new Set());
  const [expandedCell, setExpandedCell] = useState<{ row: number; col: string } | null>(null);

  // ── DB status check ──────────────────────────────────────────────────────
  useEffect(() => {
    fetch('/api/db-status')
      .then(r => r.json())
      .then(d => setDbStatus(d.connected ? 'connected' : 'offline'))
      .catch(() => setDbStatus('offline'));
  }, []);

  // ── Fetch table data ─────────────────────────────────────────────────────
  const fetchTable = useCallback(async (table: TableDef, pg: number, q: string) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(pg), limit: String(PAGE_SIZE) });
      if (q) params.set('search', q);
      const res = await fetch(`${table.endpoint}?${params}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      const data = await res.json();
      const rowData: Record<string, any>[] = data.rows || [];
      setRows(rowData);
      setTotal(data.total || rowData.length);
      // Derive columns from first row or meta
      const cols: string[] = data.columns || (rowData.length > 0 ? Object.keys(rowData[0]) : []);
      setColumns(cols);
      // Apply default hidden columns
      setHiddenCols(new Set(table.hiddenByDefault || []));
    } catch (e: any) {
      setError(e.message);
      setRows([]);
      setColumns([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setPage(1);
    setSearch('');
    fetchTable(activeTable, 1, '');
  }, [activeTable, fetchTable]);

  const handleSearch = (q: string) => {
    setSearch(q);
    setPage(1);
    fetchTable(activeTable, 1, q);
  };

  const handlePage = (p: number) => {
    setPage(p);
    fetchTable(activeTable, p, search);
  };

  const toggleCol = (col: string) => {
    setHiddenCols(prev => {
      const next = new Set(prev);
      if (next.has(col)) next.delete(col); else next.add(col);
      return next;
    });
  };

  const visibleCols = columns.filter(c => !hiddenCols.has(c));
  const totalPages  = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // ── Cell rendering ───────────────────────────────────────────────────────
  const renderCell = (val: any, col: string, rowIdx: number) => {
    if (val === null || val === undefined) {
      return <span className="text-slate-300 italic text-[10px]">null</span>;
    }
    const str = String(val);

    // Face photo — show thumbnail
    if (col === 'facePhoto' && str.startsWith('data:image')) {
      return (
        <img src={str} alt="face" className="w-8 h-10 object-cover rounded border border-slate-200" />
      );
    }

    // Face descriptor — show shortened
    if (col === 'faceDescriptor' && str.length > 20) {
      return (
        <span className="text-[10px] font-mono text-indigo-600">
          128D [{str.slice(0, 30)}…]
        </span>
      );
    }

    // Long JSON — expandable
    if (str.length > 60) {
      const isExpanded = expandedCell?.row === rowIdx && expandedCell?.col === col;
      return (
        <div>
          {isExpanded
            ? <span className="text-[10px] font-mono break-all">{str}</span>
            : <span className="text-[10px] font-mono">{str.slice(0, 55)}…</span>
          }
          <button
            onClick={() => setExpandedCell(isExpanded ? null : { row: rowIdx, col })}
            className="ml-1 text-[9px] text-indigo-500 hover:text-indigo-700 font-black underline"
          >
            {isExpanded ? 'less' : 'more'}
          </button>
        </div>
      );
    }

    // Boolean-ish tinyint
    if ((col === 'active' || col === 'available') && (str === '1' || str === '0')) {
      return (
        <span className={`inline-flex items-center gap-1 text-[10px] font-black px-1.5 py-0.5 rounded-full ${
          str === '1' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'
        }`}>
          {str === '1' ? '✓ Yes' : '✗ No'}
        </span>
      );
    }

    return <span className="text-[11px]">{str}</span>;
  };

  return (
    <div className="space-y-4">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a]">
            <Database className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-900 uppercase tracking-widest">MySQL Database Viewer</h1>
            <p className="text-[10px] text-slate-500 font-black uppercase tracking-wider">
              Live data from <span className="font-mono text-indigo-600">mwanalearn</span>
            </p>
          </div>
        </div>
        {/* DB status badge */}
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border-2 text-xs font-black ${
          dbStatus === 'connected' ? 'bg-emerald-50 border-emerald-400 text-emerald-700'
          : dbStatus === 'offline'  ? 'bg-red-50 border-red-400 text-red-700'
          : 'bg-amber-50 border-amber-400 text-amber-700'
        }`}>
          {dbStatus === 'connected' && <><span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" /> MySQL Connected</>}
          {dbStatus === 'offline'   && <><AlertTriangle className="w-3.5 h-3.5" /> MySQL Offline</>}
          {dbStatus === 'checking'  && <><span className="w-2 h-2 bg-amber-400 rounded-full animate-pulse" /> Checking…</>}
        </div>
      </div>

      {/* Offline warning */}
      {dbStatus === 'offline' && (
        <div className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-4 flex gap-3 items-start">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-black text-amber-800">MySQL is not running</p>
            <p className="text-xs text-amber-700 mt-1">Start MySQL in XAMPP Control Panel, then refresh this page. Data shown below is from in-memory fallback.</p>
          </div>
        </div>
      )}

      {/* Table tabs */}
      <div className="flex flex-wrap gap-1.5">
        {TABLES.map(t => (
          <button
            key={t.key}
            onClick={() => setActiveTable(t)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-black border-2 transition-all ${
              activeTable.key === t.key
                ? 'bg-indigo-600 text-white border-slate-900 shadow-[2px_2px_0px_#0f172a]'
                : 'bg-white text-slate-700 border-slate-300 hover:border-indigo-400 hover:text-indigo-700'
            }`}
          >
            <span>{t.icon}</span> {t.label}
          </button>
        ))}
      </div>

      {/* Table panel */}
      <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[3px_3px_0px_#0f172a] overflow-hidden">

        {/* Panel toolbar */}
        <div className="flex items-center gap-3 px-4 py-3 border-b-2 border-slate-200 bg-slate-50">
          <span className="text-base">{activeTable.icon}</span>
          <span className="text-sm font-black text-slate-800 uppercase tracking-widest flex-1">{activeTable.label}</span>

          {/* Column visibility */}
          {columns.length > 0 && (
            <div className="flex items-center gap-1 flex-wrap">
              {columns.map(col => (
                <button
                  key={col}
                  onClick={() => toggleCol(col)}
                  title={hiddenCols.has(col) ? `Show ${col}` : `Hide ${col}`}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded-lg text-[9px] font-black border transition-all ${
                    hiddenCols.has(col)
                      ? 'bg-slate-200 text-slate-400 border-slate-300 line-through'
                      : 'bg-white text-slate-600 border-slate-300 hover:border-indigo-400'
                  }`}
                >
                  {hiddenCols.has(col) ? <EyeOff className="w-2.5 h-2.5" /> : <Eye className="w-2.5 h-2.5" />}
                  {col}
                </button>
              ))}
            </div>
          )}

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={e => handleSearch(e.target.value)}
              placeholder="Search…"
              className="pl-7 pr-3 py-1.5 border-2 border-slate-300 rounded-xl text-[11px] font-black focus:border-indigo-500 focus:outline-none w-36"
            />
            {search && (
              <button onClick={() => handleSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2">
                <X className="w-3 h-3 text-slate-400 hover:text-red-500" />
              </button>
            )}
          </div>

          {/* Refresh */}
          <button
            onClick={() => fetchTable(activeTable, page, search)}
            disabled={loading}
            className="p-1.5 rounded-xl border-2 border-slate-300 hover:border-indigo-500 text-slate-500 hover:text-indigo-600 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Row count */}
        <div className="px-4 py-2 bg-indigo-50 border-b border-slate-200 flex items-center justify-between">
          <span className="text-[10px] font-black text-indigo-700 uppercase tracking-wider">
            {loading ? 'Loading…' : `${total} row${total !== 1 ? 's' : ''} total · showing ${rows.length}`}
          </span>
          {search && (
            <span className="text-[10px] font-black text-amber-600">Filtered by "{search}"</span>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="px-4 py-3 bg-red-50 border-b border-red-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
            <span className="text-xs font-black text-red-700">{error}</span>
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center py-16 gap-3 text-slate-400">
              <RefreshCw className="w-5 h-5 animate-spin" />
              <span className="text-sm font-black">Loading table data…</span>
            </div>
          ) : rows.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-slate-400">
              <Table2 className="w-10 h-10 opacity-30" />
              <span className="text-sm font-black">{error ? 'Failed to load' : 'No records found'}</span>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white">
                  <th className="px-3 py-2 text-[10px] font-black uppercase tracking-wider w-10 text-center">#</th>
                  {visibleCols.map(col => (
                    <th key={col} className="px-3 py-2 text-[10px] font-black uppercase tracking-wider whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i} className={`border-b border-slate-100 ${i % 2 === 0 ? 'bg-white' : 'bg-slate-50'} hover:bg-indigo-50 transition-colors`}>
                    <td className="px-3 py-2 text-[10px] text-slate-400 font-black text-center">
                      {(page - 1) * PAGE_SIZE + i + 1}
                    </td>
                    {visibleCols.map(col => (
                      <td key={col} className="px-3 py-2 max-w-[220px] align-top">
                        {renderCell(row[col], col, i)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t-2 border-slate-200 bg-slate-50">
            <button
              disabled={page <= 1}
              onClick={() => handlePage(page - 1)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl border-2 border-slate-300 text-[11px] font-black text-slate-600 hover:border-indigo-500 hover:text-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(totalPages, 7) }, (_, idx) => {
                const p = idx + 1;
                return (
                  <button
                    key={p}
                    onClick={() => handlePage(p)}
                    className={`w-7 h-7 rounded-lg text-[11px] font-black border-2 transition-all ${
                      p === page
                        ? 'bg-indigo-600 text-white border-slate-900 shadow-[1px_1px_0px_#0f172a]'
                        : 'bg-white text-slate-600 border-slate-300 hover:border-indigo-400'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
              {totalPages > 7 && <span className="text-[11px] text-slate-400 font-black">… {totalPages}</span>}
            </div>
            <button
              disabled={page >= totalPages}
              onClick={() => handlePage(page + 1)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl border-2 border-slate-300 text-[11px] font-black text-slate-600 hover:border-indigo-500 hover:text-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
