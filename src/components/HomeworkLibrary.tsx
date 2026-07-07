import React, { useState, useMemo } from 'react';
import {
  BookOpen, Plus, Trash2, Search, X, Check, Calendar,
  FileText, Link, Upload, ChevronDown, AlertTriangle, Download,
  ClipboardList,
} from 'lucide-react';

// ── Types ──────────────────────────────────────────────────────────────────
export interface HomeworkItem {
  id: string;
  title: string;
  description?: string;
  subject: string;
  gradeLevel: string;
  teacherId: string;
  teacherName: string;
  centralAccountId?: string;
  dueDate: string;
  fileUrl?: string | null;
  fileType?: string | null;
  fileName?: string | null;
  createdAt?: string;
}

interface Props {
  homework: HomeworkItem[];
  setHomework: React.Dispatch<React.SetStateAction<HomeworkItem[]>>;
  currentUserId: string;
  currentUserName: string;
  currentUserRole: string;
  currentUserCentralAccountId?: string;
  /** For students — restricts view to their grade */
  linkedGradeLevel?: string;
  /** For teachers — defaults form to their subject */
  teacherSubject?: string;
}

// ── Constants ──────────────────────────────────────────────────────────────
const GRADE_LEVELS = [
  'ECD', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4',
  'Grade 5', 'Grade 6', 'Grade 7',
  'Form 1', 'Form 2', 'Form 3', 'Form 4',
];

const SUBJECTS = [
  'Mathematics', 'Science', 'English Literature',
  'History', 'Art & Design', 'Physical Education',
  'Geography', 'Religious Studies', 'Shona', 'Ndebele',
];

const EMPTY_FORM = {
  title: '',
  description: '',
  subject: 'Mathematics',
  gradeLevel: 'Grade 1',
  dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
  fileUrl: '',
  fileType: 'none' as 'none' | 'link' | 'upload',
  fileName: '',
};

// ── Helpers ────────────────────────────────────────────────────────────────
function statusBadge(dueDate: string) {
  const today = new Date().toISOString().slice(0, 10);
  const diff = Math.ceil((new Date(dueDate).getTime() - Date.now()) / 86400000);
  if (dueDate < today) return { label: 'Overdue',  cls: 'bg-rose-100 text-rose-700 border-rose-300' };
  if (diff <= 2)       return { label: 'Due Soon', cls: 'bg-amber-100 text-amber-700 border-amber-300' };
  return               { label: 'Upcoming',        cls: 'bg-emerald-100 text-emerald-700 border-emerald-300' };
}

function subjectColor(subject: string) {
  const map: Record<string, string> = {
    'Mathematics':       'bg-blue-100 text-blue-800 border-blue-200',
    'Science':           'bg-emerald-100 text-emerald-800 border-emerald-200',
    'English Literature':'bg-purple-100 text-purple-800 border-purple-200',
    'History':           'bg-amber-100 text-amber-800 border-amber-200',
    'Art & Design':      'bg-pink-100 text-pink-800 border-pink-200',
  };
  return map[subject] ?? 'bg-slate-100 text-slate-700 border-slate-200';
}

// ── Component ──────────────────────────────────────────────────────────────
export default function HomeworkLibrary({
  homework, setHomework,
  currentUserId, currentUserName, currentUserRole,
  currentUserCentralAccountId,
  linkedGradeLevel, teacherSubject,
}: Props) {
  const isAdmin   = currentUserRole === 'Super Admin' || currentUserRole === 'Administrator';
  const isTeacher = currentUserRole === 'Teacher';
  const isStudent = currentUserRole === 'Student';
  const isParent  = currentUserRole === 'Parent';
  const canPost   = isAdmin || isTeacher;

  // ── UI state ──────────────────────────────────────────────────────────────
  const [showForm,    setShowForm]    = useState(false);
  const [saving,      setSaving]      = useState(false);
  const [deleting,    setDeleting]    = useState<string | null>(null);
  const [search,      setSearch]      = useState('');
  const [filterGrade, setFilterGrade] = useState<string>(linkedGradeLevel ?? 'All');
  const [filterSubj,  setFilterSubj]  = useState<string>(teacherSubject ?? 'All');
  const [form,        setForm]        = useState({ ...EMPTY_FORM, subject: teacherSubject ?? 'Mathematics' });
  const [formError,   setFormError]   = useState<string | null>(null);
  const [expanded,    setExpanded]    = useState<string | null>(null);

  // ── Derived list ──────────────────────────────────────────────────────────
  const visible = useMemo(() => {
    let items = [...homework];
    // Students/parents only see their grade
    if ((isStudent || isParent) && linkedGradeLevel) {
      items = items.filter(h => h.gradeLevel === linkedGradeLevel);
    }
    // Teachers only see items they posted (or all if admin)
    if (isTeacher && !isAdmin) {
      items = items.filter(h => h.teacherId === currentUserId);
    }
    if (filterGrade !== 'All') items = items.filter(h => h.gradeLevel === filterGrade);
    if (filterSubj  !== 'All') items = items.filter(h => h.subject    === filterSubj);
    if (search.trim()) {
      const q = search.toLowerCase();
      items = items.filter(h =>
        h.title.toLowerCase().includes(q) ||
        h.subject.toLowerCase().includes(q) ||
        h.gradeLevel.toLowerCase().includes(q) ||
        h.teacherName.toLowerCase().includes(q) ||
        (h.description ?? '').toLowerCase().includes(q)
      );
    }
    return items.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [homework, filterGrade, filterSubj, search, linkedGradeLevel, currentUserId, isTeacher, isAdmin, isStudent, isParent]);

  // ── Summary counts ────────────────────────────────────────────────────────
  const today     = new Date().toISOString().slice(0, 10);
  const overdue   = visible.filter(h => h.dueDate < today).length;
  const dueSoon   = visible.filter(h => {
    const diff = Math.ceil((new Date(h.dueDate).getTime() - Date.now()) / 86400000);
    return diff >= 0 && diff <= 2;
  }).length;
  const upcoming  = visible.filter(h => h.dueDate >= today).length;

  // ── File input handler ────────────────────────────────────────────────────
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setFormError('File too large — max 5 MB.'); return; }
    const reader = new FileReader();
    reader.onload = ev => {
      setForm(f => ({
        ...f,
        fileUrl:  ev.target?.result as string,
        fileType: 'upload',
        fileName: file.name,
      }));
    };
    reader.readAsDataURL(file);
  };

  // ── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.title.trim()) { setFormError('Title is required.'); return; }
    if (!form.dueDate)       { setFormError('Due date is required.'); return; }
    if (form.fileType === 'link' && form.fileUrl && !form.fileUrl.startsWith('http')) {
      setFormError('Enter a valid URL starting with http:// or https://'); return;
    }
    setSaving(true);
    const item: HomeworkItem = {
      id:               'hw_' + Date.now(),
      title:            form.title.trim(),
      description:      form.description.trim() || undefined,
      subject:          form.subject,
      gradeLevel:       form.gradeLevel,
      teacherId:        currentUserId,
      teacherName:      currentUserName,
      centralAccountId: currentUserCentralAccountId,
      dueDate:          form.dueDate,
      fileUrl:          form.fileType !== 'none' ? form.fileUrl || null : null,
      fileType:         form.fileType !== 'none' ? form.fileType : null,
      fileName:         form.fileName || null,
      createdAt:        new Date().toISOString(),
    };
    try {
      await fetch('/api/homework', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item),
      });
      setHomework(prev => [item, ...prev]);
      setForm({ ...EMPTY_FORM, subject: teacherSubject ?? 'Mathematics' });
      setShowForm(false);
    } catch { setFormError('Save failed — please try again.'); }
    setSaving(false);
  };

  // ── Delete ────────────────────────────────────────────────────────────────
  const handleDelete = async (id: string) => {
    setDeleting(id);
    try {
      await fetch(`/api/homework/${id}`, { method: 'DELETE' });
      setHomework(prev => prev.filter(h => h.id !== id));
    } catch { alert('Delete failed.'); }
    setDeleting(null);
  };

  const canDelete = (h: HomeworkItem) =>
    isAdmin || (isTeacher && h.teacherId === currentUserId);

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-slate-900 flex items-center gap-2">
            <ClipboardList className="w-8 h-8 text-indigo-600" />
            Homework Library
          </h2>
          <p className="text-slate-500 mt-1 text-sm">
            {isStudent || isParent
              ? `Homework for ${linkedGradeLevel ?? 'your class'}.`
              : isTeacher
                ? 'Post and manage homework for your classes.'
                : 'All homework across all classes and subjects.'}
          </p>
        </div>
        {canPost && (
          <button onClick={() => { setShowForm(true); setFormError(null); }}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest px-4 py-2.5 rounded-xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
            <Plus className="w-4 h-4" /> Post Homework
          </button>
        )}
      </div>

      {/* ── Summary cards ── */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Visible', value: visible.length,  cls: 'text-slate-900' },
          { label: 'Due Soon',      value: dueSoon,          cls: 'text-amber-600' },
          { label: 'Overdue',       value: overdue,          cls: 'text-rose-600'  },
        ].map(c => (
          <div key={c.label} className="bg-white border-2 border-slate-200 rounded-2xl p-4 text-center">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{c.label}</p>
            <p className={`text-3xl font-black mt-1 ${c.cls}`}>{c.value}</p>
          </div>
        ))}
      </div>

      {/* ── Post form ── */}
      {showForm && canPost && (
        <div className="bg-white border-2 border-indigo-400 rounded-3xl shadow-[4px_4px_0px_#6366f1] overflow-hidden">
          <div className="px-6 py-4 bg-indigo-600 text-white flex items-center justify-between">
            <h3 className="font-black tracking-tight">Post New Homework</h3>
            <button onClick={() => setShowForm(false)} className="p-1.5 hover:bg-indigo-500 rounded-lg transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {formError && (
              <div className="bg-rose-50 border-2 border-rose-300 rounded-xl p-3 flex gap-2 items-start text-xs font-semibold text-rose-800">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />{formError}
              </div>
            )}

            {/* Title */}
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">Title *</label>
              <input type="text" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Chapter 5 Exercises" required
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-indigo-400" />
            </div>

            {/* Subject / Grade / Due date */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">Subject *</label>
                <select value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-indigo-400">
                  {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">Class / Grade *</label>
                <select value={form.gradeLevel} onChange={e => setForm(f => ({ ...f, gradeLevel: e.target.value }))}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-indigo-400">
                  {GRADE_LEVELS.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">Due Date *</label>
                <input type="date" value={form.dueDate} onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-semibold focus:outline-none focus:border-indigo-400" />
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">Instructions / Description</label>
              <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                rows={3} placeholder="Describe the homework task…"
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold resize-none focus:outline-none focus:border-indigo-400" />
            </div>

            {/* Attachment */}
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">Attachment (optional)</label>
              <div className="flex gap-2 mb-2">
                {(['none', 'link', 'upload'] as const).map(t => (
                  <button key={t} type="button" onClick={() => setForm(f => ({ ...f, fileType: t, fileUrl: '', fileName: '' }))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase border transition-all ${form.fileType === t ? 'bg-indigo-600 text-white border-slate-900' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-indigo-400'}`}>
                    {t === 'none' ? 'None' : t === 'link' ? '🔗 Link' : '📄 Upload'}
                  </button>
                ))}
              </div>
              {form.fileType === 'link' && (
                <input type="url" value={form.fileUrl} onChange={e => setForm(f => ({ ...f, fileUrl: e.target.value }))}
                  placeholder="https://…" className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-indigo-400" />
              )}
              {form.fileType === 'upload' && (
                <div>
                  <label className="flex items-center gap-2 px-4 py-2.5 bg-slate-50 border-2 border-dashed border-slate-300 rounded-xl cursor-pointer hover:border-indigo-400 transition-all">
                    <Upload className="w-4 h-4 text-slate-400" />
                    <span className="text-xs font-semibold text-slate-500">
                      {form.fileName ? form.fileName : 'Click to upload (max 5 MB)'}
                    </span>
                    <input type="file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg" onChange={handleFileChange} className="hidden" />
                  </label>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setShowForm(false)}
                className="px-4 py-2 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-black uppercase tracking-widest transition-all">
                Cancel
              </button>
              <button type="submit" disabled={saving}
                className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-black uppercase tracking-widest border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] transition-all">
                {saving
                  ? <><div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Saving…</>
                  : <><Check className="w-3.5 h-3.5" /> Post Homework</>}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Filters ── */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search title, subject, teacher…"
            className="w-full pl-10 pr-4 py-2.5 border-2 border-slate-200 rounded-xl text-sm focus:border-indigo-500 focus:outline-none" />
        </div>
        {/* Grade filter — hidden for students (auto-filtered) */}
        {!isStudent && !isParent && (
          <select value={filterGrade} onChange={e => setFilterGrade(e.target.value)}
            className="border-2 border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold bg-white focus:border-indigo-500 focus:outline-none">
            <option value="All">All Grades</option>
            {GRADE_LEVELS.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        )}
        <select value={filterSubj} onChange={e => setFilterSubj(e.target.value)}
          className="border-2 border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold bg-white focus:border-indigo-500 focus:outline-none">
          <option value="All">All Subjects</option>
          {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* ── Homework cards ── */}
      {visible.length === 0 ? (
        <div className="bg-white border-2 border-slate-200 rounded-3xl p-16 text-center">
          <ClipboardList className="w-12 h-12 text-slate-200 mx-auto mb-4" />
          <p className="font-black text-slate-400">
            {homework.length === 0 ? 'No homework posted yet.' : 'No homework matches your filters.'}
          </p>
          {canPost && homework.length === 0 && (
            <p className="text-sm text-slate-400 mt-1">Click "Post Homework" above to add the first item.</p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map(h => {
            const badge   = statusBadge(h.dueDate);
            const isOpen  = expanded === h.id;
            const isOwner = canDelete(h);
            return (
              <div key={h.id} className={`bg-white border-2 rounded-2xl overflow-hidden transition-all ${isOpen ? 'border-indigo-400 shadow-[4px_4px_0px_#6366f1]' : 'border-slate-200 hover:border-slate-300'}`}>
                {/* Card header row */}
                <div className="flex items-center gap-3 px-5 py-4 cursor-pointer" onClick={() => setExpanded(isOpen ? null : h.id)}>
                  {/* Subject badge */}
                  <span className={`text-[10px] font-black px-2.5 py-1 rounded-lg border hidden sm:block shrink-0 ${subjectColor(h.subject)}`}>
                    {h.subject}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-black text-slate-900 truncate">{h.title}</p>
                    <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                      {h.gradeLevel} · {h.teacherName} · Due <strong>{h.dueDate}</strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border ${badge.cls}`}>{badge.label}</span>
                    {isOwner && (
                      <button type="button"
                        onClick={e => { e.stopPropagation(); if (confirm('Delete this homework item?')) handleDelete(h.id); }}
                        disabled={deleting === h.id}
                        className="p-1.5 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors disabled:opacity-50">
                        {deleting === h.id
                          ? <div className="w-3.5 h-3.5 border-2 border-rose-400 border-t-transparent rounded-full animate-spin" />
                          : <Trash2 className="w-3.5 h-3.5" />}
                      </button>
                    )}
                    <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </div>
                </div>

                {/* Expanded detail */}
                {isOpen && (
                  <div className="border-t border-slate-100 px-5 py-4 space-y-3 bg-slate-50/50">
                    {/* Subject badge (mobile) */}
                    <span className={`text-[10px] font-black px-2.5 py-1 rounded-lg border sm:hidden inline-block ${subjectColor(h.subject)}`}>
                      {h.subject}
                    </span>

                    {h.description && (
                      <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{h.description}</p>
                    )}

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="bg-white border border-slate-200 rounded-xl p-3">
                        <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">Class</p>
                        <p className="font-black text-slate-900 mt-0.5">{h.gradeLevel}</p>
                      </div>
                      <div className="bg-white border border-slate-200 rounded-xl p-3">
                        <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">Teacher</p>
                        <p className="font-black text-slate-900 mt-0.5 truncate">{h.teacherName}</p>
                      </div>
                      <div className="bg-white border border-slate-200 rounded-xl p-3">
                        <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">Due Date</p>
                        <p className="font-black text-slate-900 mt-0.5 font-mono">{h.dueDate}</p>
                      </div>
                      <div className="bg-white border border-slate-200 rounded-xl p-3">
                        <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">Posted</p>
                        <p className="font-black text-slate-900 mt-0.5 font-mono">
                          {h.createdAt ? new Date(h.createdAt).toLocaleDateString() : '—'}
                        </p>
                      </div>
                    </div>

                    {/* Attachment */}
                    {h.fileUrl && h.fileType === 'link' && (
                      <a href={h.fileUrl} target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-xs font-black text-indigo-600 hover:text-indigo-800 bg-indigo-50 border border-indigo-200 px-3 py-2 rounded-xl transition-colors">
                        <Link className="w-3.5 h-3.5" /> Open Resource Link
                      </a>
                    )}
                    {h.fileUrl && h.fileType === 'upload' && (
                      <a href={h.fileUrl} download={h.fileName ?? 'homework'}
                        className="inline-flex items-center gap-2 text-xs font-black text-emerald-700 hover:text-emerald-900 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl transition-colors">
                        <Download className="w-3.5 h-3.5" /> Download {h.fileName ?? 'Attachment'}
                      </a>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
