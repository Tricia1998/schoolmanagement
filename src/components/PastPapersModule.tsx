import React, { useState, useRef, useEffect } from 'react';
import { FileText, Download, Upload, Search, Trash2, X, RefreshCw, CheckCircle, ChevronLeft, ChevronRight } from 'lucide-react';

// ── Types ──────────────────────────────────────────────────────────────────
export interface PastPaper {
  id: string;
  title: string;
  subject: string;
  examType: 'KCSE' | 'KCPE' | 'Mock' | 'CAT' | 'End Term' | 'Mid Term';
  year: number;
  term?: 'Term 1' | 'Term 2' | 'Term 3';
  class: string;
  uploadedBy: string;
  uploadedAt: string;
  fileUrl: string;
  fileSize: number;
  downloads: number;
}

// ── Seed Data ──────────────────────────────────────────────────────────────
const SEED_PAPERS: PastPaper[] = [
  { id: 'pp001', title: 'KCSE Mathematics Paper 1 2025', subject: 'Mathematics', examType: 'KCSE', year: 2025, class: 'Form 4', uploadedBy: 'Dr. Kamau', uploadedAt: '2026-01-15', fileUrl: '#', fileSize: 2.4, downloads: 145 },
  { id: 'pp002', title: 'KCSE Mathematics Paper 2 2025', subject: 'Mathematics', examType: 'KCSE', year: 2025, class: 'Form 4', uploadedBy: 'Dr. Kamau', uploadedAt: '2026-01-15', fileUrl: '#', fileSize: 2.8, downloads: 132 },
  { id: 'pp003', title: 'KCSE Biology Paper 1 2025', subject: 'Science', examType: 'KCSE', year: 2025, class: 'Form 4', uploadedBy: 'Ms. Wanjiru', uploadedAt: '2026-01-20', fileUrl: '#', fileSize: 3.1, downloads: 98 },
  { id: 'pp004', title: 'Form 3 End Term 1 Mathematics 2026', subject: 'Mathematics', examType: 'End Term', year: 2026, term: 'Term 1', class: 'Form 3', uploadedBy: 'Dr. Kamau', uploadedAt: '2026-04-10', fileUrl: '#', fileSize: 1.8, downloads: 67 },
  { id: 'pp005', title: 'KCSE English Paper 1 2024', subject: 'English', examType: 'KCSE', year: 2024, class: 'Form 4', uploadedBy: 'Mr. Omondi', uploadedAt: '2026-02-05', fileUrl: '#', fileSize: 2.2, downloads: 156 },
  { id: 'pp006', title: 'Form 2 Mid Term Kiswahili 2026', subject: 'Kiswahili', examType: 'Mid Term', year: 2026, term: 'Term 2', class: 'Form 2', uploadedBy: 'Ms. Akinyi', uploadedAt: '2026-05-12', fileUrl: '#', fileSize: 1.5, downloads: 43 },
  { id: 'pp007', title: 'KCSE Chemistry Paper 2 2025', subject: 'Science', examType: 'KCSE', year: 2025, class: 'Form 4', uploadedBy: 'Dr. Njoroge', uploadedAt: '2026-01-18', fileUrl: '#', fileSize: 2.9, downloads: 89 },
  { id: 'pp008', title: 'Form 1 CAT 1 Mathematics 2026', subject: 'Mathematics', examType: 'CAT', year: 2026, term: 'Term 2', class: 'Form 1', uploadedBy: 'Dr. Kamau', uploadedAt: '2026-05-20', fileUrl: '#', fileSize: 0.8, downloads: 52 },
];

const SUBJECTS = ['All', 'Mathematics', 'Science', 'English', 'Kiswahili', 'History', 'Geography', 'Computer Studies', 'Agriculture'];
const CLASSES = ['All', 'Form 1', 'Form 2', 'Form 3', 'Form 4', 'Grade 8', 'Grade 9'];

// ── Component ──────────────────────────────────────────────────────────────
interface Props { currentUserRole: string; currentUserName: string; }

export default function PastPapersModule({ currentUserRole, currentUserName }: Props) {
  const [papers, setPapers]               = useState<PastPaper[]>([]);
  const [loading, setLoading]             = useState(true);
  const [saveStatus, setSaveStatus]       = useState<'idle'|'saving'|'saved'|'error'>('idle');
  const [searchQuery, setSearchQuery]     = useState('');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [classFilter, setClassFilter]     = useState('All');
  const [isAddingPaper, setIsAddingPaper] = useState(false);
  const [papersPage, setPapersPage]       = useState(1);
  const PAPERS_PAGE_SIZE = 9;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [paperForm, setPaperForm]         = useState({
    title: '', subject: 'Mathematics', examType: 'CAT' as PastPaper['examType'],
    year: String(new Date().getFullYear()),
    term: '' as '' | 'Term 1' | 'Term 2' | 'Term 3',
    class: 'Form 4',
    uploadedBy: currentUserName,
  });

  const canEdit = ['Super Admin', 'Administrator', 'Teacher'].includes(currentUserRole);

  // ── Load from DB on mount ─────────────────────────────────────────────────
  useEffect(() => {
    fetch('/api/load-all')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data.pastPapers) && data.pastPapers.length > 0) {
          setPapers(data.pastPapers);
        } else {
          // Show seed data only when DB is empty
          setPapers(SEED_PAPERS);
        }
      })
      .catch(() => setPapers(SEED_PAPERS))
      .finally(() => setLoading(false));
  }, []);

  const filteredPapers = papers.filter(p => {
    const matchSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase()) || p.subject.toLowerCase().includes(searchQuery.toLowerCase());
    const matchSubject = subjectFilter === 'All' || p.subject === subjectFilter;
    const matchClass = classFilter === 'All' || p.class === classFilter;
    return matchSearch && matchSubject && matchClass;
  });

  const papersTotalPages = Math.max(1, Math.ceil(filteredPapers.length / PAPERS_PAGE_SIZE));
  const safePapersPage   = Math.min(papersPage, papersTotalPages);
  const pagedPapers      = filteredPapers.slice((safePapersPage - 1) * PAPERS_PAGE_SIZE, safePapersPage * PAPERS_PAGE_SIZE);

  const handleDownload = (paper: PastPaper) => {
    // Increment download count
    const updated = { ...paper, downloads: paper.downloads + 1 };
    setPapers(prev => prev.map(p => p.id === paper.id ? updated : p));
    // Persist updated download count
    fetch('/api/past-papers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...updated }),
    }).catch(() => {});

    // If real file data exists, trigger actual download
    if (paper.fileUrl && paper.fileUrl !== '#' && paper.fileUrl.startsWith('data:')) {
      const a = document.createElement('a');
      a.href = paper.fileUrl;
      a.download = paper.title.replace(/[^a-z0-9]/gi, '_') + '.pdf';
      a.click();
    } else {
      alert(`No file attached to "${paper.title}". Please re-upload with a file selected.`);
    }
  };

  const handleAddPaper = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paperForm.title.trim()) { alert('Title is required'); return; }

    const file = fileInputRef.current?.files?.[0];

    const saveAndClose = (fileUrl: string, fileSize: number) => {
      const newPaper: PastPaper = {
        id:          'pp' + Date.now(),
        title:       paperForm.title.trim(),
        subject:     paperForm.subject,
        examType:    paperForm.examType,
        year:        Number(paperForm.year),
        term:        paperForm.term || undefined,
        class:       paperForm.class,
        uploadedBy:  currentUserName,
        uploadedAt:  new Date().toISOString().slice(0, 10),
        fileUrl,
        fileSize,
        downloads:   0,
      };

      setSaveStatus('saving');
      setPapers(prev => [newPaper, ...prev]);

      fetch('/api/past-papers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newPaper, uploadedAt: new Date().toISOString() }),
      })
        .then(r => r.json())
        .then(data => {
          if (data.success) {
            setSaveStatus('saved');
            setTimeout(() => setSaveStatus('idle'), 3000);
          } else {
            setSaveStatus('error');
            console.error('Past paper save failed:', data.error);
          }
        })
        .catch(err => {
          setSaveStatus('error');
          console.error('PastPaper save error:', err);
        });

      setIsAddingPaper(false);
      setPaperForm({
        title: '', subject: 'Mathematics', examType: 'CAT',
        year: String(new Date().getFullYear()), term: '',
        class: 'Form 4', uploadedBy: currentUserName,
      });
      if (fileInputRef.current) fileInputRef.current.value = '';
    };

    if (file) {
      setSaveStatus('saving');
      const reader = new FileReader();
      reader.onload = () => {
        saveAndClose(reader.result as string, Math.round(file.size / 1024 / 1024 * 100) / 100);
      };
      reader.onerror = () => {
        setSaveStatus('error');
        alert('Failed to read file. Please try again.');
      };
      reader.readAsDataURL(file);
    } else {
      saveAndClose('#', 0);
    }
  };

  const handleDeletePaper = (id: string) => {
    if (confirm('Delete this paper?')) {
      setPapers(prev => prev.filter(p => p.id !== id));
      fetch(`/api/past-papers/${id}`, { method: 'DELETE' })
        .catch(err => console.error('PastPaper delete error:', err));
    }
  };

  const examTypeBadge = (examType: PastPaper['examType']) => {
    switch (examType) {
      case 'KCSE': return 'bg-red-50 text-red-700 border-red-200';
      case 'KCPE': return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Mock': return 'bg-purple-50 text-purple-700 border-purple-200';
      default:     return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
  };

  const examTypeBar = (examType: PastPaper['examType']) => {
    switch (examType) {
      case 'KCSE': return 'bg-red-600';
      case 'KCPE': return 'bg-blue-600';
      case 'Mock': return 'bg-purple-600';
      default:     return 'bg-emerald-600';
    }
  };

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-slate-900">Past Papers</h2>
          <p className="text-slate-500 mt-1">Upload, download and manage exam papers — saved to MySQL database</p>
        </div>
        <div className="flex items-center gap-2">
          {saveStatus === 'saving' && (
            <span className="flex items-center gap-1.5 text-xs font-black text-indigo-700 bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-xl">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Saving to DB…
            </span>
          )}
          {saveStatus === 'saved' && (
            <span className="flex items-center gap-1.5 text-xs font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl">
              <CheckCircle className="w-3.5 h-3.5" /> Saved to database
            </span>
          )}
          {saveStatus === 'error' && (
            <span className="text-xs font-black text-red-700 bg-red-50 border border-red-200 px-3 py-1.5 rounded-xl">
              ⚠ Save failed — check console
            </span>
          )}
          {loading && (
            <span className="flex items-center gap-1.5 text-xs font-black text-slate-500">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Loading…
            </span>
          )}
          {canEdit && (
            <button onClick={() => setIsAddingPaper(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest px-4 py-3 rounded-2xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
              <Upload className="w-4 h-4" /> Upload Paper
            </button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {[
          { label: 'Past Papers', value: papers.length, color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
          { label: 'Total Downloads', value: papers.reduce((sum, p) => sum + p.downloads, 0), color: 'bg-purple-50 text-purple-700 border-purple-200' },
          { label: 'KCSE Papers', value: papers.filter(p => p.examType === 'KCSE').length, color: 'bg-amber-50 text-amber-700 border-amber-200' },
        ].map(stat => (
          <div key={stat.label} className={`rounded-2xl border-2 p-4 ${stat.color}`}>
            <div className="text-2xl font-black">{stat.value}</div>
            <div className="text-xs font-black uppercase tracking-wider mt-1 opacity-70">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input value={searchQuery} onChange={e => { setSearchQuery(e.target.value); setPapersPage(1); }}
            placeholder="Search papers..."
            className="w-full pl-10 pr-4 py-3 border-2 border-slate-200 rounded-xl text-sm focus:border-indigo-500 focus:outline-none" />
        </div>
        <select value={subjectFilter} onChange={e => { setSubjectFilter(e.target.value); setPapersPage(1); }}
          className="border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-black bg-white">
          {SUBJECTS.map(s => <option key={s}>{s}</option>)}
        </select>
        <select value={classFilter} onChange={e => { setClassFilter(e.target.value); setPapersPage(1); }}
          className="border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-black bg-white">
          {CLASSES.map(c => <option key={c}>{c}</option>)}
        </select>
      </div>

      {/* Papers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {pagedPapers.map(paper => (
          <div key={paper.id} className="bg-white border-2 border-slate-900 rounded-2xl shadow-[3px_3px_0px_#0f172a] overflow-hidden flex flex-col">
            <div className={`h-2 ${examTypeBar(paper.examType)}`} />
            <div className="p-5 flex-1 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-full border-2 ${examTypeBadge(paper.examType)}`}>
                  {paper.examType}
                </span>
                <span className="text-xs font-black text-slate-400">{paper.year}</span>
              </div>
              <div>
                <h4 className="text-sm font-black text-slate-900 leading-tight">{paper.title}</h4>
                <p className="text-xs text-slate-400 font-semibold mt-1">{paper.class} &bull; {paper.subject}</p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-black bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full">
                  {paper.fileSize > 0 ? `${paper.fileSize} MB` : 'No file'}
                </span>
                {paper.fileUrl && paper.fileUrl !== '#' && paper.fileUrl.startsWith('data:')
                  ? <span className="text-[10px] font-black bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full flex items-center gap-1">✓ File attached</span>
                  : <span className="text-[10px] font-black bg-amber-50 text-amber-600 px-2 py-0.5 rounded-full">No file</span>
                }
                <span className="text-[10px] text-slate-400 font-mono">{paper.downloads} downloads</span>
              </div>
              <p className="text-[10px] text-slate-400">Uploaded by {paper.uploadedBy} on {paper.uploadedAt}</p>
            </div>
            <div className="px-5 pb-4 flex gap-2">
              <button onClick={() => handleDownload(paper)}
                className="flex-1 flex items-center justify-center gap-1.5 text-xs font-black text-white bg-indigo-600 hover:bg-indigo-700 py-2.5 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] transition-all">
                <Download className="w-3.5 h-3.5" /> Download
              </button>
              {canEdit && (
                <button onClick={() => handleDeletePaper(paper.id)}
                  className="w-10 flex items-center justify-center text-red-500 hover:text-red-700 bg-red-50 hover:bg-red-100 rounded-xl border-2 border-red-200 transition-colors">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}

        {filteredPapers.length === 0 && (
          <div className="col-span-full text-center py-16 text-slate-400">
            <FileText className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="font-black text-lg">No papers found</p>
            <p className="text-sm mt-1">Try adjusting your filters or upload a new paper.</p>
          </div>
        )}
      </div>

      {/* Pagination */}
      {papersTotalPages > 1 && (
        <div className="flex items-center justify-between bg-white border-2 border-slate-900 rounded-2xl shadow-[2px_2px_0px_#0f172a] px-5 py-3">
          <span className="text-[11px] font-black text-slate-400 font-mono">
            {(safePapersPage - 1) * PAPERS_PAGE_SIZE + 1}–{Math.min(safePapersPage * PAPERS_PAGE_SIZE, filteredPapers.length)} of {filteredPapers.length} papers
          </span>
          <div className="flex items-center gap-1">
            <button onClick={() => setPapersPage(p => Math.max(1, p - 1))} disabled={safePapersPage <= 1}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl border-2 border-slate-300 text-xs font-black text-slate-600 hover:border-indigo-500 disabled:opacity-30 transition-all">
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            {Array.from({length: papersTotalPages}, (_, i) => i + 1).map(p => (
              <button key={p} onClick={() => setPapersPage(p)}
                className={`w-8 h-8 rounded-xl text-[11px] font-black border-2 transition-all ${p === safePapersPage ? 'bg-indigo-600 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-300 hover:border-indigo-400'}`}>
                {p}
              </button>
            ))}
            <button onClick={() => setPapersPage(p => Math.min(papersTotalPages, p + 1))} disabled={safePapersPage >= papersTotalPages}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl border-2 border-slate-300 text-xs font-black text-slate-600 hover:border-indigo-500 disabled:opacity-30 transition-all">
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Upload Paper Modal */}
      {isAddingPaper && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[6px_6px_0px_#0f172a] w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-900">Upload Past Paper</h3>
              <button onClick={() => setIsAddingPaper(false)} className="p-2 hover:bg-slate-100 rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddPaper} className="space-y-3">
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Title *</label>
                <input value={paperForm.title} onChange={e => setPaperForm(f => ({ ...f, title: e.target.value }))}
                  className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm"
                  placeholder="e.g. KCSE Mathematics Paper 1 2025" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Subject</label>
                  <select value={paperForm.subject} onChange={e => setPaperForm(f => ({ ...f, subject: e.target.value }))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                    {SUBJECTS.filter(s => s !== 'All').map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Exam Type</label>
                  <select value={paperForm.examType} onChange={e => setPaperForm(f => ({ ...f, examType: e.target.value as PastPaper['examType'] }))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                    {['KCSE', 'KCPE', 'Mock', 'CAT', 'End Term', 'Mid Term'].map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Year</label>
                  <input type="number" value={paperForm.year} onChange={e => setPaperForm(f => ({ ...f, year: e.target.value }))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Class</label>
                  <select value={paperForm.class} onChange={e => setPaperForm(f => ({ ...f, class: e.target.value }))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                    {CLASSES.filter(c => c !== 'All').map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Term (optional)</label>
                <select value={paperForm.term} onChange={e => setPaperForm(f => ({ ...f, term: e.target.value as any }))}
                  className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                  <option value="">— None —</option>
                  <option>Term 1</option>
                  <option>Term 2</option>
                  <option>Term 3</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Upload File (PDF)</label>
                <input ref={fileInputRef} type="file" accept=".pdf,.docx"
                  className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setIsAddingPaper(false)}
                  className="flex-1 py-3 rounded-xl border-2 border-slate-200 text-sm font-black text-slate-600 hover:bg-slate-50 transition-colors">
                  Cancel
                </button>
                <button type="submit"
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-sm py-3 rounded-xl border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] transition-all">
                  Upload Paper
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
