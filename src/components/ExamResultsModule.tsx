import React, { useState, useEffect } from 'react';
import { GraduationCap, Plus, Printer, TrendingUp, Award } from 'lucide-react';
import { Student } from '../types';

export type Term = 'Term 1' | 'Term 2' | 'Term 3';
export type ExamType = 'Mid-Term' | 'End of Term' | 'Mock' | 'KCSE Trial' | 'WAEC Trial';

export interface ExamResult {
  id: string;
  studentId: string;
  term: Term;
  year: number;
  examType: ExamType;
  subject: string;
  score: number;
  maxScore: number;
  grade: string;
  points: number;
  remarks: string;
  teacherName: string;
}

const SUBJECTS_EXAM = ['Mathematics', 'English', 'Kiswahili', 'Science', 'Social Studies', 'Religious Education', 'Agriculture', 'Home Science', 'Computer Studies', 'Physical Education'];
const TERMS: Term[] = ['Term 1', 'Term 2', 'Term 3'];
const EXAM_TYPES: ExamType[] = ['Mid-Term', 'End of Term', 'Mock', 'KCSE Trial', 'WAEC Trial'];

function getGradeAndPoints(pct: number): { grade: string; points: number; remarks: string } {
  if (pct >= 80) return { grade: 'A', points: 12, remarks: 'Excellent' };
  if (pct >= 75) return { grade: 'A-', points: 11, remarks: 'Very Good' };
  if (pct >= 70) return { grade: 'B+', points: 10, remarks: 'Good' };
  if (pct >= 65) return { grade: 'B', points: 9, remarks: 'Good' };
  if (pct >= 60) return { grade: 'B-', points: 8, remarks: 'Above Average' };
  if (pct >= 55) return { grade: 'C+', points: 7, remarks: 'Average' };
  if (pct >= 50) return { grade: 'C', points: 6, remarks: 'Average' };
  if (pct >= 45) return { grade: 'C-', points: 5, remarks: 'Below Average' };
  if (pct >= 40) return { grade: 'D+', points: 4, remarks: 'Below Average' };
  if (pct >= 35) return { grade: 'D', points: 3, remarks: 'Poor' };
  if (pct >= 30) return { grade: 'D-', points: 2, remarks: 'Very Poor' };
  return { grade: 'E', points: 1, remarks: 'Fail' };
}

const SEED_RESULTS: ExamResult[] = [
  ...['std001','std002','std003','std004','std005','std006','std007','std008'].flatMap((sid, si) =>
    SUBJECTS_EXAM.slice(0, 8).map((subj, sj) => {
      const base = [88, 72, 65, 58, 78, 95, 70, 82][si];
      const score = Math.min(100, Math.max(30, base + (sj % 3 === 0 ? 5 : sj % 3 === 1 ? -8 : 3)));
      const gp = getGradeAndPoints(score);
      return {
        id: `er_${sid}_${sj}`,
        studentId: sid,
        term: 'Term 1' as Term,
        year: 2026,
        examType: 'End of Term' as ExamType,
        subject: subj,
        score,
        maxScore: 100,
        grade: gp.grade,
        points: gp.points,
        remarks: gp.remarks,
        teacherName: ['Mr. Osei','Ms. Achieng','Mr. Kamau','Mr. Mutua','Ms. Banda','Ms. Nkosi','Mr. Mensah','Ms. Diallo'][sj % 8],
      };
    })
  )
];

interface Props { students: Student[]; currentUserRole: string; activeTerm?: Term; }

export default function ExamResultsModule({ students, currentUserRole, activeTerm = 'Term 1' }: Props) {
  const [results, setResults] = useState<ExamResult[]>(SEED_RESULTS);
  const [selectedTerm, setSelectedTerm] = useState<Term>(activeTerm);
  const [selectedExamType, setSelectedExamType] = useState<ExamType>('End of Term');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [isAdding, setIsAdding] = useState(false);
  const [form, setForm] = useState({ studentId: '', subject: 'Mathematics', score: '', maxScore: '100', teacherName: '', term: activeTerm, examType: 'End of Term' as ExamType, year: 2026 });

  const canEdit = currentUserRole === 'Super Admin' || currentUserRole === 'Administrator' || currentUserRole === 'Teacher';

  const filtered = results.filter(r => r.term === selectedTerm && r.examType === selectedExamType);

  // ── DB sync helpers ───────────────────────────────────────────────────────
  const saveExamResult = (r: ExamResult) => {
    fetch('/api/exam-results', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(r),
    }).catch(err => console.error('ExamResult save error:', err));
  };

  const deleteExamResultDb = (id: string) => {
    fetch(`/api/exam-results/${id}`, { method: 'DELETE' })
      .catch(err => console.error('ExamResult delete error:', err));
  };

  // Build per-student summary
  const studentSummaries = students.map(s => {
    const sResults = filtered.filter(r => r.studentId === s.id);
    const totalPoints = sResults.reduce((a, r) => a + r.points, 0);
    const totalPct = sResults.length > 0 ? Math.round(sResults.reduce((a, r) => a + (r.score / r.maxScore) * 100, 0) / sResults.length) : 0;
    const meanGrade = getGradeAndPoints(totalPct).grade;
    return { student: s, results: sResults, totalPoints, meanGrade, avgPct: totalPct };
  }).sort((a, b) => b.totalPoints - a.totalPoints);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const score = Number(form.score);
    const maxScore = Number(form.maxScore);
    if (!form.studentId || !form.teacherName || isNaN(score) || score < 0 || score > maxScore) {
      alert('Please fill all fields correctly.'); return;
    }
    const pct = Math.round((score / maxScore) * 100);
    const gp = getGradeAndPoints(pct);
    const newR: ExamResult = {
      id: 'er_' + Date.now(),
      studentId: form.studentId,
      term: form.term,
      year: form.year,
      examType: form.examType,
      subject: form.subject,
      score,
      maxScore,
      grade: gp.grade,
      points: gp.points,
      remarks: gp.remarks,
      teacherName: form.teacherName,
    };
    setResults(prev => [...prev, newR]);
    saveExamResult(newR);
    setIsAdding(false);
    setForm(f => ({ ...f, studentId: '', score: '', teacherName: '' }));
  };

  const selectedStudentResults = selectedStudentId ? filtered.filter(r => r.studentId === selectedStudentId) : [];
  const selectedStudent = students.find(s => s.id === selectedStudentId);

  // Group results by subject
  const groupedBySubject = selectedStudentResults.reduce((acc, result) => {
    if (!acc[result.subject]) {
      acc[result.subject] = [];
    }
    acc[result.subject].push(result);
    return acc;
  }, {} as Record<string, ExamResult[]>);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-slate-900">Exam Results & Report Cards</h2>
          <p className="text-slate-500 mt-1">Term-based examination scores, grade points, and student report cards.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Active term badge */}
          <span className="bg-indigo-600 text-white text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a]">
            📅 {activeTerm}
          </span>
          <select value={selectedTerm} onChange={e => setSelectedTerm(e.target.value as Term)}
            className="border-2 border-slate-900 rounded-xl px-3 py-2 text-sm font-black bg-white shadow-[2px_2px_0px_#0f172a]">
            {TERMS.map(t => <option key={t}>{t}</option>)}
          </select>
          <select value={selectedExamType} onChange={e => setSelectedExamType(e.target.value as ExamType)}
            className="border-2 border-slate-900 rounded-xl px-3 py-2 text-sm font-black bg-white shadow-[2px_2px_0px_#0f172a]">
            {EXAM_TYPES.map(t => <option key={t}>{t}</option>)}
          </select>
          {canEdit && (
            <button onClick={() => setIsAdding(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest px-5 py-3 rounded-2xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
              <Plus className="w-4 h-4" /> Add Result
            </button>
          )}
        </div>
      </div>

      {/* Add Result Modal */}
      {isAdding && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[6px_6px_0px_#0f172a] w-full max-w-md p-6 space-y-4">
            <h3 className="text-lg font-black text-slate-900">Record Exam Result</h3>
            <form onSubmit={handleAdd} className="space-y-3">
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Student</label>
                <select value={form.studentId} onChange={e => setForm(f => ({ ...f, studentId: e.target.value }))}
                  className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                  <option value="">— Select Student —</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Term</label>
                  <select value={form.term} onChange={e => setForm(f => ({ ...f, term: e.target.value as Term }))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                    {TERMS.map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Exam Type</label>
                  <select value={form.examType} onChange={e => setForm(f => ({ ...f, examType: e.target.value as ExamType }))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                    {EXAM_TYPES.map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Subject</label>
                <select value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}
                  className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                  {SUBJECTS_EXAM.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Score</label>
                  <input type="number" value={form.score} onChange={e => setForm(f => ({ ...f, score: e.target.value }))}
                    placeholder="e.g. 78" className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Out of</label>
                  <input type="number" value={form.maxScore} onChange={e => setForm(f => ({ ...f, maxScore: e.target.value }))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Teacher</label>
                <input value={form.teacherName} onChange={e => setForm(f => ({ ...f, teacherName: e.target.value }))}
                  placeholder="e.g. Mr. Osei" className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" className="flex-1 bg-indigo-600 text-white font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a]">Save Result</button>
                <button type="button" onClick={() => setIsAdding(false)} className="flex-1 bg-slate-100 text-slate-700 font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-200">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Class Rankings Table */}
        <div className="lg:col-span-1 bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
          <div className="bg-slate-900 px-5 py-3 flex items-center gap-2">
            <Award className="w-4 h-4 text-indigo-400" />
            <span className="text-xs font-black uppercase tracking-widest text-white">Class Rankings</span>
          </div>
          <div className="divide-y divide-slate-100">
            {studentSummaries.map((s, idx) => (
              <button key={s.student.id} onClick={() => setSelectedStudentId(s.student.id === selectedStudentId ? '' : s.student.id)}
                className={`w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-slate-50 transition-colors ${selectedStudentId === s.student.id ? 'bg-indigo-50' : ''}`}>
                <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${idx === 0 ? 'bg-yellow-400 text-yellow-900' : idx === 1 ? 'bg-slate-300 text-slate-700' : idx === 2 ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                  {idx + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-black text-slate-900 truncate">{s.student.name}</div>
                  <div className="text-[10px] text-slate-400 font-mono">{s.results.length} subjects · {s.avgPct}% avg</div>
                </div>
                <span className={`text-sm font-black px-2 py-0.5 rounded-lg ${s.avgPct >= 70 ? 'bg-emerald-100 text-emerald-700' : s.avgPct >= 50 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                  {s.meanGrade}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Student Report Card */}
        <div className="lg:col-span-2 bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
          {selectedStudentId && selectedStudent ? (
            <>
              <div className="bg-slate-900 px-5 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-black uppercase tracking-widest text-white">{selectedStudent.name} — Report Card</span>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">{selectedTerm} · {selectedExamType} · 2026</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-50 border-b-2 border-slate-100">
                      <th className="px-4 py-2.5 text-left text-[10px] font-black uppercase tracking-wider text-slate-500">Subject</th>
                      <th className="px-4 py-2.5 text-center text-[10px] font-black uppercase tracking-wider text-slate-500">Score</th>
                      <th className="px-4 py-2.5 text-center text-[10px] font-black uppercase tracking-wider text-slate-500">%</th>
                      <th className="px-4 py-2.5 text-center text-[10px] font-black uppercase tracking-wider text-slate-500">Grade</th>
                      <th className="px-4 py-2.5 text-center text-[10px] font-black uppercase tracking-wider text-slate-500">Points</th>
                      <th className="px-4 py-2.5 text-left text-[10px] font-black uppercase tracking-wider text-slate-500">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {Object.entries(groupedBySubject).map(([subject, subjectResults]) => (
                      <React.Fragment key={subject}>
                        {/* Subject Header */}
                        <tr className="bg-slate-100">
                          <td colSpan={6} className="px-4 py-2 text-xs font-black text-slate-700 uppercase tracking-wider">
                            📚 {subject}
                          </td>
                        </tr>
                        {/* Subject Results */}
                        {subjectResults.map(r => {
                          const pct = Math.round((r.score / r.maxScore) * 100);
                          return (
                            <tr key={r.id} className="hover:bg-slate-50/50">
                              <td className="px-4 py-2.5 pl-8 text-sm font-semibold text-slate-600">{r.examType}</td>
                              <td className="px-4 py-2.5 text-center text-sm font-mono text-slate-700">{r.score}/{r.maxScore}</td>
                              <td className="px-4 py-2.5 text-center">
                                <div className="flex items-center gap-2">
                                  <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                    <div className={`h-full rounded-full ${pct >= 70 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${pct}%` }} />
                                  </div>
                                  <span className="text-xs font-black text-slate-700 w-8 text-right">{pct}%</span>
                                </div>
                              </td>
                              <td className="px-4 py-2.5 text-center">
                                <span className={`text-sm font-black px-2 py-0.5 rounded-lg ${pct >= 70 ? 'bg-emerald-100 text-emerald-700' : pct >= 50 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>{r.grade}</span>
                              </td>
                              <td className="px-4 py-2.5 text-center text-sm font-black text-slate-700">{r.points}</td>
                              <td className="px-4 py-2.5 text-xs text-slate-500 font-semibold">{r.remarks}</td>
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-900 text-white">
                      <td className="px-4 py-3 text-xs font-black uppercase tracking-wider" colSpan={4}>Total Points / Mean Grade</td>
                      <td className="px-4 py-3 text-center text-sm font-black">
                        {studentSummaries.find(s => s.student.id === selectedStudentId)?.totalPoints ?? 0}
                      </td>
                      <td className="px-4 py-3 text-sm font-black text-indigo-300">
                        {studentSummaries.find(s => s.student.id === selectedStudentId)?.meanGrade ?? '—'}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-slate-400 space-y-2">
              <GraduationCap className="w-10 h-10 opacity-30" />
              <p className="text-sm font-semibold">Select a student to view their report card</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
