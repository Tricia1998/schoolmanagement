import React, { useState, useEffect } from 'react';
import { Bell, Plus, Trash2, Calendar, Pin, Megaphone, BookOpen, AlertTriangle, RefreshCw } from 'lucide-react';

export type NoticeCategory = 'General' | 'Academic' | 'Sports' | 'Health' | 'Holiday' | 'Exam' | 'Fee' | 'Emergency';
export type NoticePriority = 'Normal' | 'Important' | 'Urgent';

export interface Notice {
  id: string;
  title: string;
  body: string;
  category: NoticeCategory;
  priority: NoticePriority;
  author: string;
  date: string;
  expiryDate?: string;
  pinned: boolean;
  targetAudience: 'All' | 'Students' | 'Parents' | 'Staff';
}

export interface TermEvent {
  id: string;
  title: string;
  date: string;
  endDate?: string;
  type: 'Holiday' | 'Exam' | 'Sports' | 'Meeting' | 'Deadline' | 'Other';
  description: string;
}

const CATEGORY_STYLES: Record<NoticeCategory, string> = {
  General: 'bg-slate-100 text-slate-700 border-slate-300',
  Academic: 'bg-indigo-100 text-indigo-700 border-indigo-300',
  Sports: 'bg-emerald-100 text-emerald-700 border-emerald-300',
  Health: 'bg-rose-100 text-rose-700 border-rose-300',
  Holiday: 'bg-amber-100 text-amber-700 border-amber-300',
  Exam: 'bg-purple-100 text-purple-700 border-purple-300',
  Fee: 'bg-orange-100 text-orange-700 border-orange-300',
  Emergency: 'bg-red-100 text-red-700 border-red-300',
};

const PRIORITY_STYLES: Record<NoticePriority, string> = {
  Normal: 'bg-slate-50 border-slate-200',
  Important: 'bg-amber-50 border-amber-300',
  Urgent: 'bg-red-50 border-red-400',
};

const SEED_NOTICES: Notice[] = [
  { id: 'n001', title: 'End of Term 1 Examinations', body: 'All students are reminded that End of Term 1 examinations begin on Monday 9th June 2026. Students must report by 7:00 AM. No student will be allowed into the examination room after 7:15 AM. Bring your student ID and stationery.', category: 'Exam', priority: 'Urgent', author: 'Dr. Helena Vance', date: '2026-05-28', expiryDate: '2026-06-09', pinned: true, targetAudience: 'All' },
  { id: 'n002', title: 'School Fees Deadline — Term 1', body: 'Parents and guardians are reminded that all outstanding Term 1 school fees must be cleared by 30th May 2026. Students with unpaid fees will not be allowed to sit for end-of-term examinations. Please visit the bursar\'s office for payment arrangements.', category: 'Fee', priority: 'Important', author: 'Bursar Office', date: '2026-05-20', expiryDate: '2026-05-30', pinned: true, targetAudience: 'Parents' },
  { id: 'n003', title: 'Inter-School Athletics Competition', body: 'Our school will be hosting the Regional Inter-School Athletics Competition on Saturday 7th June 2026. All students participating must submit their consent forms to the PE department by Friday 31st May. Parents are welcome to attend and cheer our athletes.', category: 'Sports', priority: 'Normal', author: 'Mr. Adeyemi (PE Dept)', date: '2026-05-22', pinned: false, targetAudience: 'All' },
  { id: 'n004', title: 'Malaria Prevention Campaign', body: 'In partnership with the County Health Department, the school will conduct a malaria awareness and prevention campaign on Wednesday 4th June. All students will receive free mosquito nets. Parents are encouraged to ensure their children sleep under treated nets.', category: 'Health', priority: 'Important', author: 'School Nurse', date: '2026-05-25', pinned: false, targetAudience: 'All' },
  { id: 'n005', title: 'Madaraka Day Public Holiday', body: 'Please note that Monday 1st June 2026 is a public holiday in observance of Madaraka Day. The school will be closed. Normal classes resume on Tuesday 2nd June 2026.', category: 'Holiday', priority: 'Normal', author: 'Administration', date: '2026-05-26', pinned: false, targetAudience: 'All' },
];

const SEED_EVENTS: TermEvent[] = [
  { id: 'ev001', title: 'Term 1 Begins', date: '2026-01-06', type: 'Other', description: 'First day of Term 1, 2026' },
  { id: 'ev002', title: 'Mid-Term Break', date: '2026-03-14', endDate: '2026-03-22', type: 'Holiday', description: 'Mid-term holiday for all students' },
  { id: 'ev003', title: 'Madaraka Day', date: '2026-06-01', type: 'Holiday', description: 'National public holiday' },
  { id: 'ev004', title: 'End of Term Exams Begin', date: '2026-06-09', endDate: '2026-06-20', type: 'Exam', description: 'End of Term 1 examinations' },
  { id: 'ev005', title: 'Term 1 Ends', date: '2026-06-26', type: 'Other', description: 'Last day of Term 1' },
  { id: 'ev006', title: 'Term 2 Begins', date: '2026-07-14', type: 'Other', description: 'First day of Term 2' },
  { id: 'ev007', title: 'Sports Day', date: '2026-07-25', type: 'Sports', description: 'Annual inter-house sports competition' },
  { id: 'ev008', title: 'Parents Meeting', date: '2026-08-08', type: 'Meeting', description: 'Term 2 parents-teachers meeting' },
  { id: 'ev009', title: 'Mock Examinations', date: '2026-09-07', endDate: '2026-09-18', type: 'Exam', description: 'Form 4 mock examinations' },
  { id: 'ev010', title: 'Term 2 Ends', date: '2026-10-02', type: 'Other', description: 'Last day of Term 2' },
];

const EVENT_COLORS: Record<TermEvent['type'], string> = {
  Holiday: 'bg-amber-500',
  Exam: 'bg-purple-500',
  Sports: 'bg-emerald-500',
  Meeting: 'bg-blue-500',
  Deadline: 'bg-red-500',
  Other: 'bg-slate-500',
};

const CATEGORIES: NoticeCategory[] = ['General', 'Academic', 'Sports', 'Health', 'Holiday', 'Exam', 'Fee', 'Emergency'];
const PRIORITIES: NoticePriority[] = ['Normal', 'Important', 'Urgent'];
const AUDIENCES = ['All', 'Students', 'Parents', 'Staff'] as const;

interface Props { currentUserRole: string; currentUserName: string; }

export default function NoticesModule({ currentUserRole, currentUserName }: Props) {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [events,  setEvents]  = useState<TermEvent[]>(SEED_EVENTS);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState<'notices' | 'calendar'>('notices');
  const [filterCategory, setFilterCategory] = useState<NoticeCategory | 'All'>('All');
  const [isAdding, setIsAdding] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', body: '', category: 'General' as NoticeCategory, priority: 'Normal' as NoticePriority, expiryDate: '', targetAudience: 'All' as Notice['targetAudience'] });

  const canEdit = currentUserRole === 'Super Admin' || currentUserRole === 'Administrator';

  // ── Load notices from DB on mount ─────────────────────────────────────────
  useEffect(() => {
    fetch('/api/load-all')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data.notices) && data.notices.length > 0) {
          // Map DB format back to Notice format
          const loaded: Notice[] = data.notices.map((n: any) => ({
            id:             n.id,
            title:          n.title,
            body:           n.body,
            category:       n.category as NoticeCategory,
            priority:       (n.priority || 'Normal') as NoticePriority,
            author:         n.createdBy || 'Admin',
            date:           n.startDate ? n.startDate.slice(0, 10) : n.createdAt?.slice(0, 10) || new Date().toISOString().slice(0, 10),
            expiryDate:     n.endDate ? n.endDate.slice(0, 10) : undefined,
            pinned:         Boolean(n.pinned),
            targetAudience: (n.targetAudience || 'All') as Notice['targetAudience'],
          }));
          setNotices(loaded);
        } else {
          // Seed with initial notices AND save them to DB
          setNotices(SEED_NOTICES);
          SEED_NOTICES.forEach(n => saveNoticeToDb(n));
        }
      })
      .catch(() => setNotices(SEED_NOTICES))
      .finally(() => setLoading(false));
  }, []);

  const filtered = notices
    .filter(n => filterCategory === 'All' || n.category === filterCategory)
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || new Date(b.date).getTime() - new Date(a.date).getTime());

  // ── DB sync helpers ───────────────────────────────────────────────────────
  const saveNoticeToDb = (n: Notice) => {
    fetch('/api/notices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: n.id, title: n.title, body: n.body, category: n.category,
        targetAudience: n.targetAudience, targetGrade: '',
        startDate: n.date, endDate: n.expiryDate || n.date,
        createdBy: n.author, createdAt: new Date().toISOString(),
        priority: n.priority, pinned: n.pinned ? 1 : 0,
      }),
    }).catch(err => console.error('Notice save error:', err));
  };

  const saveNotice = saveNoticeToDb;

  const deleteNoticeDb = (id: string) => {
    fetch(`/api/notices/${id}`, { method: 'DELETE' })
      .catch(err => console.error('Notice delete error:', err));
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.body) { alert('Title and body are required.'); return; }
    const newN: Notice = {
      id: 'n' + Date.now(),
      title: form.title,
      body: form.body,
      category: form.category,
      priority: form.priority,
      author: currentUserName,
      date: new Date().toISOString().slice(0, 10),
      expiryDate: form.expiryDate || undefined,
      pinned: false,
      targetAudience: form.targetAudience,
    };
    setNotices(prev => [newN, ...prev]);
    saveNotice(newN);
    setIsAdding(false);
    setForm({ title: '', body: '', category: 'General', priority: 'Normal', expiryDate: '', targetAudience: 'All' });
  };

  const togglePin = (id: string) => {
    setNotices(prev => prev.map(n => {
      if (n.id === id) {
        const updated = { ...n, pinned: !n.pinned };
        saveNotice(updated);
        return updated;
      }
      return n;
    }));
  };
  const deleteNotice = (id: string) => {
    if (confirm('Delete this notice?')) {
      setNotices(prev => prev.filter(n => n.id !== id));
      deleteNoticeDb(id);
    }
  };

  const upcomingEvents = events.filter(e => e.date >= new Date().toISOString().slice(0, 10)).slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-slate-900">Notices & School Calendar</h2>
          <p className="text-slate-500 mt-1">School announcements, noticeboard, and term event calendar — saved to MySQL.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {loading && <RefreshCw className="w-4 h-4 text-indigo-400 animate-spin" />}
          {canEdit && (
            <button onClick={() => setIsAdding(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest px-5 py-3 rounded-2xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
              <Plus className="w-4 h-4" /> Post Notice
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Notices Column */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-wrap gap-2 items-center">
            <div className="flex gap-1 bg-slate-100 p-1 rounded-xl border-2 border-slate-200">
              {(['notices', 'calendar'] as const).map(v => (
                <button key={v} onClick={() => setActiveView(v)}
                  className={`px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${activeView === v ? 'bg-white text-slate-900 shadow-[2px_2px_0px_#0f172a] border-2 border-slate-900' : 'text-slate-500'}`}>
                  {v === 'notices' ? 'Noticeboard' : 'Term Calendar'}
                </button>
              ))}
            </div>
            {activeView === 'notices' && (
              <select value={filterCategory} onChange={e => setFilterCategory(e.target.value as any)}
                className="border-2 border-slate-200 rounded-xl px-3 py-1.5 text-xs font-black bg-white">
                <option value="All">All Categories</option>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            )}
          </div>

          {activeView === 'notices' && (
            <div className="space-y-3">
              {filtered.map(notice => (
                <div key={notice.id} className={`bg-white border-2 rounded-2xl overflow-hidden transition-all ${PRIORITY_STYLES[notice.priority]} ${notice.pinned ? 'shadow-[4px_4px_0px_#0f172a]' : 'shadow-sm'}`}>
                  <div className="px-5 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        {notice.pinned && <Pin className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />}
                        {notice.priority === 'Urgent' && <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />}
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${CATEGORY_STYLES[notice.category]}`}>{notice.category}</span>
                            <span className="text-[10px] text-slate-400 font-mono">{notice.date}</span>
                            <span className="text-[10px] text-slate-400 font-semibold">→ {notice.targetAudience}</span>
                          </div>
                          <h4 className="text-sm font-black text-slate-900 leading-tight">{notice.title}</h4>
                          {expandedId === notice.id && (
                            <p className="text-xs text-slate-600 mt-2 leading-relaxed">{notice.body}</p>
                          )}
                          <div className="flex items-center gap-3 mt-2">
                            <button onClick={() => setExpandedId(expandedId === notice.id ? null : notice.id)}
                              className="text-[10px] font-black text-indigo-600 hover:underline uppercase tracking-wider">
                              {expandedId === notice.id ? 'Show Less' : 'Read More'}
                            </button>
                            <span className="text-[10px] text-slate-400">By {notice.author}</span>
                          </div>
                        </div>
                      </div>
                      {canEdit && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button onClick={() => togglePin(notice.id)} title={notice.pinned ? 'Unpin' : 'Pin'}
                            className={`w-7 h-7 rounded-lg flex items-center justify-center border transition-colors ${notice.pinned ? 'bg-indigo-100 border-indigo-300 text-indigo-600' : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-indigo-600'}`}>
                            <Pin className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => deleteNotice(notice.id)}
                            className="w-7 h-7 rounded-lg flex items-center justify-center border bg-slate-50 border-slate-200 text-slate-400 hover:text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {filtered.length === 0 && (
                <div className="text-center py-12 text-slate-400">
                  <Bell className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  <p className="text-sm font-semibold">No notices in this category</p>
                </div>
              )}
            </div>
          )}

          {activeView === 'calendar' && (
            <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
              <div className="bg-slate-900 px-5 py-3">
                <span className="text-xs font-black uppercase tracking-widest text-white">Term Calendar 2026</span>
              </div>
              <div className="divide-y divide-slate-50">
                {events.map(ev => (
                  <div key={ev.id} className="px-5 py-3.5 flex items-center gap-4 hover:bg-slate-50/50 transition-colors">
                    <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${EVENT_COLORS[ev.type]}`} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-black text-slate-900">{ev.title}</div>
                      <div className="text-xs text-slate-400 font-semibold mt-0.5">{ev.description}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-mono font-black text-slate-700">{ev.date}</div>
                      {ev.endDate && <div className="text-[10px] text-slate-400 font-mono">to {ev.endDate}</div>}
                    </div>
                    <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full text-white ${EVENT_COLORS[ev.type]}`}>{ev.type}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar: Upcoming Events */}
        <div className="space-y-4">
          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
            <div className="bg-slate-900 px-5 py-3 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-400" />
              <span className="text-xs font-black uppercase tracking-widest text-white">Upcoming Events</span>
            </div>
            <div className="divide-y divide-slate-50">
              {upcomingEvents.map(ev => (
                <div key={ev.id} className="px-4 py-3 flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${EVENT_COLORS[ev.type]} bg-opacity-20`}>
                    <div className={`w-2 h-2 rounded-full ${EVENT_COLORS[ev.type]}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-black text-slate-900 truncate">{ev.title}</div>
                    <div className="text-[10px] text-slate-400 font-mono">{ev.date}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
            <div className="bg-slate-900 px-5 py-3">
              <span className="text-xs font-black uppercase tracking-widest text-white">Notice Summary</span>
            </div>
            <div className="p-4 space-y-2">
              {CATEGORIES.filter(c => notices.some(n => n.category === c)).map(cat => (
                <div key={cat} className="flex items-center justify-between">
                  <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${CATEGORY_STYLES[cat]}`}>{cat}</span>
                  <span className="text-sm font-black text-slate-700">{notices.filter(n => n.category === cat).length}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Add Notice Modal */}
      {isAdding && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[6px_6px_0px_#0f172a] w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-black text-slate-900">Post New Notice</h3>
            <form onSubmit={handleAdd} className="space-y-3">
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Title *</label>
                <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" placeholder="Notice title" />
              </div>
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Body *</label>
                <textarea value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))} rows={4} className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm resize-none" placeholder="Notice content…" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Category</label>
                  <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value as NoticeCategory }))} className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                    {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Priority</label>
                  <select value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value as NoticePriority }))} className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                    {PRIORITIES.map(p => <option key={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Audience</label>
                  <select value={form.targetAudience} onChange={e => setForm(f => ({ ...f, targetAudience: e.target.value as any }))} className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                    {AUDIENCES.map(a => <option key={a}>{a}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Expiry Date</label>
                  <input type="date" value={form.expiryDate} onChange={e => setForm(f => ({ ...f, expiryDate: e.target.value }))} className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" className="flex-1 bg-indigo-600 text-white font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a]">Post Notice</button>
                <button type="button" onClick={() => setIsAdding(false)} className="flex-1 bg-slate-100 text-slate-700 font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-200">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
