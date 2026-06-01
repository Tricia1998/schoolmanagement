import React, { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle, AlertCircle, X, Download, RefreshCw } from 'lucide-react';

// ── Types ──────────────────────────────────────────────────────────────────
type ImportType = 'students' | 'accounts' | 'grades' | 'attendance';

interface ImportResult {
  total: number;
  imported: number;
  errors: string[];
}

interface TemplateField {
  key: string;
  label: string;
  required: boolean;
  example: string;
}

const TEMPLATES: Record<ImportType, { label: string; icon: string; color: string; fields: TemplateField[] }> = {
  students: {
    label: 'Students',
    icon: '🎓',
    color: 'bg-indigo-50 border-indigo-200 text-indigo-700',
    fields: [
      { key: 'id',           label: 'ID',             required: true,  example: 'std100' },
      { key: 'name',         label: 'Full Name',       required: true,  example: 'Amara Osei' },
      { key: 'gradeLevel',   label: 'Grade Level',     required: true,  example: 'Form 3' },
      { key: 'gender',       label: 'Gender',          required: true,  example: 'Female' },
      { key: 'parentName',   label: 'Parent Name',     required: true,  example: 'Kwame Osei' },
      { key: 'parentEmail',  label: 'Parent Email',    required: true,  example: 'kwame@example.com' },
      { key: 'parentPhone',  label: 'Parent Phone',    required: false, example: '+254712345678' },
      { key: 'totalFees',    label: 'Total Fees (KES)', required: false, example: '45000' },
      { key: 'paidFees',     label: 'Paid Fees (KES)', required: false, example: '20000' },
      { key: 'status',       label: 'Status',          required: false, example: 'Active' },
    ],
  },
  accounts: {
    label: 'User Accounts',
    icon: '👤',
    color: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    fields: [
      { key: 'id',              label: 'ID',               required: true,  example: 'acc100' },
      { key: 'name',            label: 'Full Name',         required: true,  example: 'Ms. Fatima Diallo' },
      { key: 'email',           label: 'Email',             required: true,  example: 'fatima@school.edu' },
      { key: 'role',            label: 'Role',              required: true,  example: 'Teacher' },
      { key: 'subjectArea',     label: 'Subject Area',      required: false, example: 'Kiswahili' },
      { key: 'linkedStudentId', label: 'Linked Student ID', required: false, example: 'std001' },
    ],
  },
  grades: {
    label: 'Grades',
    icon: '📊',
    color: 'bg-amber-50 border-amber-200 text-amber-700',
    fields: [
      { key: 'studentId',    label: 'Student ID',    required: true, example: 'std001' },
      { key: 'assignmentId', label: 'Assignment ID', required: true, example: 'asg001' },
      { key: 'score',        label: 'Score',         required: true, example: '78' },
    ],
  },
  attendance: {
    label: 'Attendance',
    icon: '📅',
    color: 'bg-rose-50 border-rose-200 text-rose-700',
    fields: [
      { key: 'id',        label: 'Record ID',  required: true,  example: 'att100' },
      { key: 'studentId', label: 'Student ID', required: true,  example: 'std001' },
      { key: 'date',      label: 'Date',       required: true,  example: '2026-06-01' },
      { key: 'status',    label: 'Status',     required: true,  example: 'Present' },
      { key: 'notes',     label: 'Notes',      required: false, example: 'Late arrival' },
    ],
  },
};

// ── CSV parser ─────────────────────────────────────────────────────────────
function parseCSV(text: string): Record<string, string>[] {
  const lines = text.trim().split('\n').filter(l => l.trim());
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  return lines.slice(1).map(line => {
    const values = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
    const row: Record<string, string> = {};
    headers.forEach((h, i) => { row[h] = values[i] ?? ''; });
    return row;
  });
}

// ── CSV template generator ─────────────────────────────────────────────────
function generateCSVTemplate(type: ImportType): string {
  const { fields } = TEMPLATES[type];
  const header = fields.map(f => f.key).join(',');
  const example = fields.map(f => f.example).join(',');
  return `${header}\n${example}`;
}

function downloadTemplate(type: ImportType) {
  const csv = generateCSVTemplate(type);
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `mwanalearn_${type}_template.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ── Component ──────────────────────────────────────────────────────────────
interface Props {
  currentUserRole: string;
  onImportComplete?: (type: ImportType, count: number) => void;
}

export default function ImportModule({ currentUserRole, onImportComplete }: Props) {
  const [activeType, setActiveType] = useState<ImportType>('students');
  const [preview, setPreview] = useState<Record<string, string>[]>([]);
  const [fileName, setFileName] = useState('');
  const [result, setResult] = useState<ImportResult | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [parseError, setParseError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const canImport = ['Super Admin', 'Administrator'].includes(currentUserRole);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setResult(null);
    setParseError('');

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      try {
        let records: Record<string, string>[] = [];
        if (file.name.endsWith('.json')) {
          records = JSON.parse(text);
          if (!Array.isArray(records)) throw new Error('JSON must be an array of objects');
        } else {
          records = parseCSV(text);
        }
        if (records.length === 0) throw new Error('No data rows found in file');
        setPreview(records);
      } catch (err: any) {
        setParseError(err.message);
        setPreview([]);
      }
    };
    reader.readAsText(file);
  };

  const handleImport = async () => {
    if (preview.length === 0) return;
    setIsImporting(true);
    setResult(null);

    try {
      const response = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: activeType, records: preview }),
      });
      const data: ImportResult = await response.json();
      setResult(data);
      if (data.imported > 0) onImportComplete?.(activeType, data.imported);
    } catch (err: any) {
      setResult({ total: preview.length, imported: 0, errors: [err.message] });
    } finally {
      setIsImporting(false);
    }
  };

  const handleReset = () => {
    setPreview([]);
    setFileName('');
    setResult(null);
    setParseError('');
    if (fileRef.current) fileRef.current.value = '';
  };

  const template = TEMPLATES[activeType];
  const previewCols = template.fields.map(f => f.key);

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-slate-900">Data Import</h2>
          <p className="text-slate-500 mt-1">Bulk-import students, accounts, grades, and attendance from CSV or JSON files.</p>
        </div>
        {!canImport && (
          <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl px-4 py-2 text-xs font-black text-amber-800">
            ⚠️ Super Admin or Administrator access required
          </div>
        )}
      </div>

      {/* Type selector */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(Object.keys(TEMPLATES) as ImportType[]).map(type => {
          const t = TEMPLATES[type];
          const isActive = activeType === type;
          return (
            <button
              key={type}
              onClick={() => { setActiveType(type); handleReset(); }}
              className={`rounded-2xl border-2 p-4 text-left transition-all hover:-translate-y-0.5 ${
                isActive
                  ? 'bg-indigo-600 text-white border-slate-900 shadow-[4px_4px_0px_#0f172a]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
              }`}
            >
              <div className="text-2xl mb-1">{t.icon}</div>
              <div className={`text-xs font-black uppercase tracking-widest ${isActive ? 'text-indigo-100' : 'text-slate-500'}`}>Import</div>
              <div className="text-sm font-black mt-0.5">{t.label}</div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left: Field reference + template download */}
        <div className="space-y-4">
          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[3px_3px_0px_#0f172a] overflow-hidden">
            <div className="bg-slate-900 px-5 py-3">
              <span className="text-xs font-black uppercase tracking-widest text-white">{template.icon} {template.label} — Fields</span>
            </div>
            <div className="divide-y divide-slate-100">
              {template.fields.map(f => (
                <div key={f.key} className="px-4 py-2.5 flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-black text-slate-900">{f.key}</span>
                    <span className="text-[10px] text-slate-400 block">{f.label}</span>
                  </div>
                  <div className="text-right shrink-0">
                    {f.required
                      ? <span className="text-[9px] font-black bg-red-100 text-red-700 px-1.5 py-0.5 rounded uppercase">Required</span>
                      : <span className="text-[9px] font-black bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded uppercase">Optional</span>
                    }
                    <span className="text-[9px] text-slate-400 font-mono block mt-0.5">{f.example}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={() => downloadTemplate(activeType)}
            className="w-full flex items-center justify-center gap-2 py-3 bg-white border-2 border-slate-900 rounded-2xl text-xs font-black uppercase tracking-widest text-slate-700 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all"
          >
            <Download className="w-4 h-4" />
            Download CSV Template
          </button>
        </div>

        {/* Right: Upload + preview + import */}
        <div className="lg:col-span-2 space-y-4">

          {/* Upload zone */}
          <div
            onClick={() => canImport && fileRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all ${
              canImport
                ? 'border-slate-300 hover:border-indigo-400 hover:bg-indigo-50/30 cursor-pointer'
                : 'border-slate-200 bg-slate-50 cursor-not-allowed opacity-60'
            }`}
          >
            <Upload className="w-10 h-10 mx-auto text-slate-300 mb-3" />
            <p className="text-sm font-black text-slate-700">
              {fileName ? fileName : 'Click to upload CSV or JSON file'}
            </p>
            <p className="text-xs text-slate-400 mt-1">Supports .csv and .json formats</p>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.json"
              className="hidden"
              onChange={handleFileChange}
              disabled={!canImport}
            />
          </div>

          {/* Parse error */}
          {parseError && (
            <div className="bg-red-50 border-2 border-red-300 rounded-2xl px-5 py-3 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-black text-red-800">File parse error</p>
                <p className="text-xs text-red-600 mt-0.5">{parseError}</p>
              </div>
            </div>
          )}

          {/* Preview table */}
          {preview.length > 0 && !result && (
            <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[3px_3px_0px_#0f172a] overflow-hidden">
              <div className="bg-slate-900 px-5 py-3 flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-widest text-white">
                  Preview — {preview.length} row{preview.length !== 1 ? 's' : ''} detected
                </span>
                <button onClick={handleReset} className="text-slate-400 hover:text-white transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="overflow-x-auto max-h-64">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
                    <tr>
                      {previewCols.map(col => (
                        <th key={col} className="px-3 py-2 text-left font-black text-slate-500 uppercase tracking-wider whitespace-nowrap">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {preview.slice(0, 20).map((row, i) => (
                      <tr key={i} className="hover:bg-slate-50/50">
                        {previewCols.map(col => (
                          <td key={col} className="px-3 py-2 text-slate-700 font-mono whitespace-nowrap max-w-[160px] truncate">
                            {row[col] ?? <span className="text-slate-300">—</span>}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {preview.length > 20 && (
                <div className="px-5 py-2 bg-slate-50 border-t border-slate-100 text-xs text-slate-400 font-semibold">
                  Showing first 20 of {preview.length} rows
                </div>
              )}

              {/* Import button */}
              <div className="px-5 py-4 border-t border-slate-100 flex gap-3">
                <button
                  onClick={handleImport}
                  disabled={isImporting || !canImport}
                  className="flex-1 flex items-center justify-center gap-2 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-black text-xs uppercase tracking-widest rounded-xl border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] transition-all"
                >
                  {isImporting
                    ? <><RefreshCw className="w-4 h-4 animate-spin" /> Importing...</>
                    : <><Upload className="w-4 h-4" /> Import {preview.length} Records</>
                  }
                </button>
                <button
                  onClick={handleReset}
                  className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-xs uppercase tracking-widest rounded-xl border-2 border-slate-200 transition-all"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Result */}
          {result && (
            <div className={`border-2 rounded-2xl overflow-hidden shadow-[3px_3px_0px_#0f172a] ${result.errors.length === 0 ? 'border-emerald-400' : 'border-amber-400'}`}>
              <div className={`px-5 py-3 flex items-center gap-3 ${result.errors.length === 0 ? 'bg-emerald-600' : 'bg-amber-500'}`}>
                {result.errors.length === 0
                  ? <CheckCircle className="w-5 h-5 text-white" />
                  : <AlertCircle className="w-5 h-5 text-white" />
                }
                <span className="text-xs font-black uppercase tracking-widest text-white">
                  {result.errors.length === 0 ? 'Import Successful' : 'Import Completed with Warnings'}
                </span>
              </div>
              <div className="bg-white p-5 space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Total Rows',  value: result.total,    color: 'text-slate-700' },
                    { label: 'Imported',    value: result.imported, color: 'text-emerald-700' },
                    { label: 'Errors',      value: result.errors.length, color: result.errors.length > 0 ? 'text-red-700' : 'text-slate-400' },
                  ].map(s => (
                    <div key={s.label} className="text-center">
                      <div className={`text-2xl font-black ${s.color}`}>{s.value}</div>
                      <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">{s.label}</div>
                    </div>
                  ))}
                </div>

                {result.errors.length > 0 && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-3 space-y-1 max-h-32 overflow-y-auto">
                    {result.errors.map((err, i) => (
                      <p key={i} className="text-xs text-red-700 font-mono">{err}</p>
                    ))}
                  </div>
                )}

                <button
                  onClick={handleReset}
                  className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-xs uppercase tracking-widest rounded-xl border-2 border-slate-200 transition-all"
                >
                  Import Another File
                </button>
              </div>
            </div>
          )}

          {/* Empty state */}
          {preview.length === 0 && !parseError && !result && (
            <div className="bg-white border-2 border-slate-200 rounded-2xl p-8 text-center text-slate-400 space-y-2">
              <FileText className="w-10 h-10 mx-auto opacity-30" />
              <p className="font-black text-sm">No file loaded yet</p>
              <p className="text-xs">Download the CSV template above, fill it in, then upload it here.</p>
            </div>
          )}
        </div>
      </div>

      {/* Instructions */}
      <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-6">
        <h4 className="text-sm font-black text-slate-900 mb-3">📋 How to Import</h4>
        <ol className="text-xs text-slate-600 space-y-1.5 list-decimal pl-4">
          <li>Select the data type you want to import (Students, Accounts, Grades, or Attendance).</li>
          <li>Click <strong>Download CSV Template</strong> to get a pre-formatted file with the correct column headers.</li>
          <li>Fill in your data — required fields must not be empty.</li>
          <li>Save the file as <strong>.csv</strong> (comma-separated) or <strong>.json</strong> (array of objects).</li>
          <li>Upload the file using the upload zone above and review the preview.</li>
          <li>Click <strong>Import Records</strong> — data is saved to Oracle DB if connected, or to in-memory store as fallback.</li>
          <li>Existing records with the same ID are <strong>updated</strong>; new IDs are <strong>inserted</strong>.</li>
        </ol>
      </div>

    </div>
  );
}
