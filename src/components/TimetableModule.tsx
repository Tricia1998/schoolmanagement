import React, { useState, useEffect } from 'react';
import { Calendar, Plus, Trash2, Clock, BookOpen, RefreshCw } from 'lucide-react';

export type Day = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';
export type Period = { id: string; day: Day; period: number; subject: string; teacher: string; room: string; startTime: string; endTime: string; gradeLevel: string; };

const DAYS: Day[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8];
const PERIOD_TIMES: Record<number, string> = {
  1: '07:00–07:45', 2: '07:45–08:30', 3: '08:30–09:15', 4: '09:15–10:00',
  5: '10:30–11:15', 6: '11:15–12:00', 7: '13:00–13:45', 8: '13:45–14:30',
};
const SUBJECTS = ['Mathematics', 'Science', 'English', 'History', 'Geography', 'Kiswahili', 'Religious Studies', 'Physical Education', 'Art & Design', 'Computer Studies', 'Agriculture', 'Home Science'];
const GRADE_LEVELS = [
  'ECD',
  'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7',
  'Form 1', 'Form 2', 'Form 3', 'Form 4', 'Form 5', 'Form 6',
];
const SUBJECT_COLORS: Record<string, string> = {
  'Mathematics': 'bg-indigo-100 text-indigo-800 border-indigo-300',
  'Science': 'bg-emerald-100 text-emerald-800 border-emerald-300',
  'English': 'bg-blue-100 text-blue-800 border-blue-300',
  'History': 'bg-amber-100 text-amber-800 border-amber-300',
  'Geography': 'bg-teal-100 text-teal-800 border-teal-300',
  'Kiswahili': 'bg-orange-100 text-orange-800 border-orange-300',
  'Religious Studies': 'bg-purple-100 text-purple-800 border-purple-300',
  'Physical Education': 'bg-rose-100 text-rose-800 border-rose-300',
  'Art & Design': 'bg-pink-100 text-pink-800 border-pink-300',
  'Computer Studies': 'bg-cyan-100 text-cyan-800 border-cyan-300',
  'Agriculture': 'bg-lime-100 text-lime-800 border-lime-300',
  'Home Science': 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-300',
};

const INITIAL_PERIODS: Period[] = [
  { id: 'p001', day: 'Monday', period: 1, subject: 'Mathematics', teacher: 'Mr. Osei', room: 'Room 101', startTime: '07:00', endTime: '07:45', gradeLevel: 'Form 3' },
  { id: 'p002', day: 'Monday', period: 2, subject: 'English', teacher: 'Ms. Achieng', room: 'Room 102', startTime: '07:45', endTime: '08:30', gradeLevel: 'Form 3' },
  { id: 'p003', day: 'Monday', period: 3, subject: 'Science', teacher: 'Mr. Mutua', room: 'Lab 1', startTime: '08:30', endTime: '09:15', gradeLevel: 'Form 3' },
  { id: 'p004', day: 'Monday', period: 5, subject: 'History', teacher: 'Ms. Banda', room: 'Room 103', startTime: '10:30', endTime: '11:15', gradeLevel: 'Form 3' },
  { id: 'p005', day: 'Tuesday', period: 1, subject: 'Kiswahili', teacher: 'Mr. Kamau', room: 'Room 104', startTime: '07:00', endTime: '07:45', gradeLevel: 'Form 3' },
  { id: 'p006', day: 'Tuesday', period: 2, subject: 'Mathematics', teacher: 'Mr. Osei', room: 'Room 101', startTime: '07:45', endTime: '08:30', gradeLevel: 'Form 3' },
  { id: 'p007', day: 'Tuesday', period: 4, subject: 'Geography', teacher: 'Ms. Nkosi', room: 'Room 105', startTime: '09:15', endTime: '10:00', gradeLevel: 'Form 3' },
  { id: 'p008', day: 'Wednesday', period: 1, subject: 'Science', teacher: 'Mr. Mutua', room: 'Lab 1', startTime: '07:00', endTime: '07:45', gradeLevel: 'Form 3' },
  { id: 'p009', day: 'Wednesday', period: 3, subject: 'Computer Studies', teacher: 'Ms. Diallo', room: 'ICT Lab', startTime: '08:30', endTime: '09:15', gradeLevel: 'Form 3' },
  { id: 'p010', day: 'Thursday', period: 2, subject: 'Agriculture', teacher: 'Mr. Mensah', room: 'Farm Block', startTime: '07:45', endTime: '08:30', gradeLevel: 'Form 3' },
  { id: 'p011', day: 'Thursday', period: 5, subject: 'Physical Education', teacher: 'Mr. Adeyemi', room: 'Sports Field', startTime: '10:30', endTime: '11:15', gradeLevel: 'Form 3' },
  { id: 'p012', day: 'Friday', period: 1, subject: 'Religious Studies', teacher: 'Rev. Asante', room: 'Room 106', startTime: '07:00', endTime: '07:45', gradeLevel: 'Form 3' },
  { id: 'p013', day: 'Friday', period: 3, subject: 'Art & Design', teacher: 'Ms. Owusu', room: 'Art Room', startTime: '08:30', endTime: '09:15', gradeLevel: 'Form 3' },
];

interface Props { currentUserRole: string; }

export default function TimetableModule({ currentUserRole }: Props) {
  const [periods, setPeriods] = useState<Period[]>([]);
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<'idle'|'saving'|'saved'|'error'>('idle');
  const [selectedGrade, setSelectedGrade] = useState('Form 1');
  const [isAdding, setIsAdding] = useState(false);
  const [form, setForm] = useState({ day: 'Monday' as Day, period: 1, subject: 'Mathematics', teacher: '', room: '', gradeLevel: 'Form 1' });

  const canEdit = currentUserRole === 'Super Admin' || currentUserRole === 'Administrator';
  const filtered = periods.filter(p => p.gradeLevel === selectedGrade);

  const getCell = (day: Day, period: number) => filtered.find(p => p.day === day && p.period === period);

  // ── Load from server on mount ─────────────────────────────────────────────
  useEffect(() => {
    fetch('/api/load-all')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data.timetablePeriods) && data.timetablePeriods.length > 0) {
          // DB has data — use it and auto-select the first grade that has periods
          setPeriods(data.timetablePeriods);
          const firstGrade = data.timetablePeriods[0]?.gradeLevel;
          if (firstGrade) setSelectedGrade(firstGrade);
        } else {
          // DB is empty — seed with initial data AND save each to DB
          setPeriods(INITIAL_PERIODS);
          const firstGrade = INITIAL_PERIODS[0]?.gradeLevel;
          if (firstGrade) setSelectedGrade(firstGrade);
          INITIAL_PERIODS.forEach(p => {
            fetch('/api/timetable-periods', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(p),
            }).catch(err => console.error('Timetable seed save error:', err));
          });
        }
      })
      .catch(() => setPeriods(INITIAL_PERIODS))
      .finally(() => setLoading(false));
  }, []);

  // ── DB sync helpers ───────────────────────────────────────────────────────
  const savePeriod = (p: Period) => {
    setSaveStatus('saving');
    fetch('/api/timetable-periods', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(p),
    })
      .then(r => r.json())
      .then(() => {
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus('idle'), 2500);
      })
      .catch(err => {
        console.error('Timetable save error:', err);
        setSaveStatus('error');
      });
  };

  const deletePeriodDb = (id: string) => {
    fetch(`/api/timetable-periods/${id}`, { method: 'DELETE' })
      .catch(err => console.error('Timetable delete error:', err));
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.teacher || !form.room) { alert('Please fill in teacher and room.'); return; }
    const conflict = filtered.find(p => p.day === form.day && p.period === form.period);
    if (conflict) { alert(`${form.day} Period ${form.period} is already occupied by ${conflict.subject}.`); return; }
    const times = PERIOD_TIMES[form.period].split('–');
    const newP: Period = { id: 'p' + Date.now(), ...form, startTime: times[0], endTime: times[1] };
    setPeriods(prev => [...prev, newP]);
    savePeriod(newP);
    setIsAdding(false);
    setForm({ day: 'Monday', period: 1, subject: 'Mathematics', teacher: '', room: '', gradeLevel: selectedGrade });
  };

  const handleDelete = (id: string) => {
    if (confirm('Remove this period from the timetable?')) {
      setPeriods(prev => prev.filter(p => p.id !== id));
      deletePeriodDb(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-slate-900">Class Timetable</h2>
          <p className="text-slate-500 mt-1">Weekly period schedule — saved to MySQL database.</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {/* DB save status */}
          {loading && (
            <span className="flex items-center gap-1.5 text-xs font-black text-slate-500">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Loading…
            </span>
          )}
          {saveStatus === 'saving' && (
            <span className="flex items-center gap-1.5 text-xs font-black text-indigo-700 bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-xl">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Saving to DB…
            </span>
          )}
          {saveStatus === 'saved' && (
            <span className="flex items-center gap-1.5 text-xs font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl">
              ✓ Saved to database
            </span>
          )}
          {saveStatus === 'error' && (
            <span className="text-xs font-black text-red-700 bg-red-50 border border-red-200 px-3 py-1.5 rounded-xl">⚠ Save failed</span>
          )}
          <select value={selectedGrade} onChange={e => setSelectedGrade(e.target.value)}
            className="border-2 border-slate-900 rounded-xl px-3 py-2 text-sm font-black bg-white shadow-[2px_2px_0px_#0f172a] cursor-pointer">
            {GRADE_LEVELS.map(g => {
              const count = periods.filter(p => p.gradeLevel === g).length;
              return (
                <option key={g} value={g}>
                  {g}{count > 0 ? ` (${count} periods)` : ''}
                </option>
              );
            })}
          </select>
          {canEdit && (
            <button onClick={() => setIsAdding(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest px-5 py-3 rounded-2xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
              <Plus className="w-4 h-4" /> Add Period
            </button>
          )}
          {loading && <RefreshCw className="w-4 h-4 text-indigo-400 animate-spin" />}
        </div>
      </div>

      {/* Add Period Modal */}
      {isAdding && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[6px_6px_0px_#0f172a] w-full max-w-md p-6 space-y-4">
            <h3 className="text-lg font-black text-slate-900">Add Timetable Period</h3>
            <form onSubmit={handleAdd} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Day</label>
                  <select value={form.day} onChange={e => setForm(f => ({ ...f, day: e.target.value as Day }))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                    {DAYS.map(d => <option key={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Period</label>
                  <select value={form.period} onChange={e => setForm(f => ({ ...f, period: Number(e.target.value) }))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                    {PERIODS.map(p => <option key={p} value={p}>Period {p} ({PERIOD_TIMES[p]})</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Subject</label>
                <select value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}
                  className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                  {SUBJECTS.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Teacher</label>
                  <input value={form.teacher} onChange={e => setForm(f => ({ ...f, teacher: e.target.value }))}
                    placeholder="e.g. Mr. Osei" className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Room</label>
                  <input value={form.room} onChange={e => setForm(f => ({ ...f, room: e.target.value }))}
                    placeholder="e.g. Room 101" className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Class</label>
                <select value={form.gradeLevel} onChange={e => setForm(f => ({ ...f, gradeLevel: e.target.value }))}
                  className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                  {GRADE_LEVELS.map(g => <option key={g}>{g}</option>)}
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" className="flex-1 bg-indigo-600 text-white font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a]">Save Period</button>
                <button type="button" onClick={() => setIsAdding(false)} className="flex-1 bg-slate-100 text-slate-700 font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-200">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Timetable Grid */}
      {filtered.length === 0 && !loading && (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-5 flex items-center gap-3">
          <span className="text-2xl">📋</span>
          <div>
            <p className="font-black text-amber-800 text-sm">{selectedGrade} has no scheduled periods yet</p>
            <p className="text-xs text-amber-600 mt-0.5">
              Grades with data: {[...new Set(periods.map(p => p.gradeLevel))].join(', ') || 'none yet'}
              {canEdit && ' — use "Add Period" to schedule classes, or switch to a grade with data.'}
            </p>
          </div>
        </div>
      )}
      <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead>
              <tr className="bg-slate-900 text-white">
                <th className="px-4 py-3 text-left text-xs font-black uppercase tracking-widest w-28">
                  <div className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Period</div>
                </th>
                {DAYS.map(d => (
                  <th key={d} className="px-3 py-3 text-center text-xs font-black uppercase tracking-widest">{d}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERIODS.map((period, idx) => (
                <tr key={period} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}>
                  <td className="px-4 py-2 border-r-2 border-slate-100">
                    <div className="text-xs font-black text-slate-900">Period {period}</div>
                    <div className="text-[10px] text-slate-400 font-mono">{PERIOD_TIMES[period]}</div>
                    {period === 4 && <div className="text-[9px] text-amber-600 font-black uppercase mt-0.5">↓ Break</div>}
                    {period === 6 && <div className="text-[9px] text-amber-600 font-black uppercase mt-0.5">↓ Lunch</div>}
                  </td>
                  {DAYS.map(day => {
                    const cell = getCell(day, period);
                    const colorClass = cell ? (SUBJECT_COLORS[cell.subject] || 'bg-slate-100 text-slate-700 border-slate-300') : '';
                    return (
                      <td key={day} className="px-2 py-2 border-l border-slate-100 align-top">
                        {cell ? (
                          <div className={`rounded-xl border px-2.5 py-2 text-xs space-y-0.5 relative group ${colorClass}`}>
                            <div className="font-black leading-tight">{cell.subject}</div>
                            <div className="text-[10px] opacity-70 font-semibold">{cell.teacher}</div>
                            <div className="text-[10px] opacity-60 font-mono">{cell.room}</div>
                            {canEdit && (
                              <button onClick={() => handleDelete(cell.id)}
                                className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center">
                                <Trash2 className="w-2.5 h-2.5" />
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="h-14 rounded-xl border border-dashed border-slate-200 flex items-center justify-center">
                            <span className="text-[10px] text-slate-300 font-semibold">Free</span>
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-2">
        {SUBJECTS.slice(0, 8).map(s => (
          <span key={s} className={`text-[10px] font-black px-2.5 py-1 rounded-full border ${SUBJECT_COLORS[s] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>{s}</span>
        ))}
      </div>
    </div>
  );
}
