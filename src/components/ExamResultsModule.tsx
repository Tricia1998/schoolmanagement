import React, { useState, useEffect } from 'react';
import { GraduationCap, Plus, Printer, TrendingUp, Award, RefreshCw, CheckCircle, Trash2, X } from 'lucide-react';
import { Student } from '../types';

export type Term = 'Term 1' | 'Term 2' | 'Term 3';
export type ExamType = 'Mid-Term' | 'End of Term' | 'Mock' | 'CAT' | 'ZIMSEC Trial' | 'Annual Exam';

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

const SUBJECTS_EXAM = [
  'Mathematics', 'English', 'Shona', 'Science', 'Social Studies',
  'Religious Education', 'Agriculture', 'Home Economics',
  'Computer Studies', 'Physical Education', 'History', 'Geography',
];
const TERMS: Term[] = ['Term 1', 'Term 2', 'Term 3'];
const EXAM_TYPES: ExamType[] = ['Mid-Term', 'End of Term', 'Mock', 'CAT', 'ZIMSEC Trial', 'Annual Exam'];

// Zimbabwe grading scale
function getGradeAndPoints(pct: number): { grade: string; points: number; remarks: string } {
  if (pct >= 80) return { grade: 'A',  points: 12, remarks: 'Excellent' };
  if (pct >= 75) return { grade: 'A-', points: 11, remarks: 'Very Good' };
  if (pct >= 70) return { grade: 'B+', points: 10, remarks: 'Good' };
  if (pct >= 65) return { grade: 'B',  points: 9,  remarks: 'Good' };
  if (pct >= 60) return { grade: 'B-', points: 8,  remarks: 'Above Average' };
  if (pct >= 55) return { grade: 'C+', points: 7,  remarks: 'Average' };
  if (pct >= 50) return { grade: 'C',  points: 6,  remarks: 'Average' };
  if (pct >= 45) return { grade: 'C-', points: 5,  remarks: 'Below Average' };
  if (pct >= 40) return { grade: 'D+', points: 4,  remarks: 'Below Average' };
  if (pct >= 35) return { grade: 'D',  points: 3,  remarks: 'Poor' };
  if (pct >= 30) return { grade: 'D-', points: 2,  remarks: 'Very Poor' };
  return          { grade: 'E',  points: 1,  remarks: 'Fail' };
}

// ── Print Report Card ──────────────────────────────────────────────────────
function printReportCard(
  student: Student,
  results: ExamResult[],
  term: Term,
  examType: ExamType,
  year: number,
  rank: number,
  totalStudents: number,
  nextOpeningDate: string,
  closingDate: string,
) {
  const totalPoints = results.reduce((s, r) => s + r.points, 0);
  const avgPct = results.length > 0
    ? Math.round(results.reduce((s, r) => s + (r.score / r.maxScore) * 100, 0) / results.length)
    : 0;
  const meanGrade = getGradeAndPoints(avgPct).grade;

  const rows = results.map(r => {
    const pct = Math.round((r.score / r.maxScore) * 100);
    const bar = Math.round(pct);
    const color = pct >= 70 ? '#16a34a' : pct >= 50 ? '#d97706' : '#dc2626';
    return `
      <tr>
        <td style="padding:7px 12px;font-size:12px;color:#1e293b;font-weight:600;border-bottom:1px solid #f1f5f9">${r.subject}</td>
        <td style="padding:7px 12px;font-size:12px;text-align:center;font-weight:700;color:#334155;border-bottom:1px solid #f1f5f9">${r.score}/${r.maxScore}</td>
        <td style="padding:7px 12px;border-bottom:1px solid #f1f5f9">
          <div style="display:flex;align-items:center;gap:8px">
            <div style="flex:1;height:8px;background:#e2e8f0;border-radius:4px;overflow:hidden">
              <div style="height:100%;width:${bar}%;background:${color};border-radius:4px"></div>
            </div>
            <span style="font-size:11px;font-weight:900;color:${color};width:32px;text-align:right">${pct}%</span>
          </div>
        </td>
        <td style="padding:7px 12px;font-size:13px;font-weight:900;text-align:center;color:${color};border-bottom:1px solid #f1f5f9">${r.grade}</td>
        <td style="padding:7px 12px;font-size:12px;font-weight:900;text-align:center;color:#334155;border-bottom:1px solid #f1f5f9">${r.points}</td>
        <td style="padding:7px 12px;font-size:11px;color:#64748b;border-bottom:1px solid #f1f5f9">${r.remarks}</td>
        <td style="padding:7px 12px;font-size:11px;color:#94a3b8;border-bottom:1px solid #f1f5f9">${r.teacherName}</td>
      </tr>`;
  }).join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>Report Card — ${student.name} — ${term} ${year}</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:'Segoe UI',Arial,sans-serif;background:#f8fafc;color:#1e293b;padding:24px}
    .page{max-width:780px;margin:0 auto;background:#fff;border:2px solid #0f172a;border-radius:16px;overflow:hidden;box-shadow:4px 4px 0 #0f172a}
    .header{background:#0f172a;color:#fff;padding:24px 32px}
    .header-top{display:flex;justify-content:space-between;align-items:center}
    .school-name{font-size:22px;font-weight:900;letter-spacing:0.04em}
    .school-sub{font-size:11px;color:#94a3b8;margin-top:2px}
    .term-badge{background:#6366f1;color:#fff;font-size:10px;font-weight:900;padding:5px 14px;border-radius:999px;text-transform:uppercase;letter-spacing:0.1em}
    .student-row{display:flex;justify-content:space-between;align-items:flex-end;margin-top:18px;padding-top:18px;border-top:1px solid #334155}
    .student-name{font-size:20px;font-weight:900}
    .student-meta{font-size:11px;color:#94a3b8;margin-top:4px}
    .body{padding:24px 32px}
    table{width:100%;border-collapse:collapse;margin-bottom:20px}
    thead tr{background:#f8fafc}
    th{padding:8px 12px;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#64748b;text-align:left;border-bottom:2px solid #e2e8f0}
    .summary-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:20px}
    .summary-box{border:2px solid #e2e8f0;border-radius:12px;padding:14px;text-align:center}
    .summary-label{font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#64748b}
    .summary-value{font-size:24px;font-weight:900;color:#0f172a;margin:4px 0}
    .summary-sub{font-size:11px;color:#94a3b8}
    .footer{background:#f8fafc;border-top:2px solid #e2e8f0;padding:14px 32px;display:flex;justify-content:space-between;align-items:center}
    .footer-note{font-size:10px;color:#94a3b8}
    .sig-line{border-top:2px solid #94a3b8;padding-top:6px;font-size:10px;color:#64748b;font-weight:700;text-align:center;width:150px}
    .grade-a{color:#16a34a} .grade-b{color:#2563eb} .grade-c{color:#d97706} .grade-d{color:#dc2626}
    @media print{body{padding:0;background:#fff}.page{box-shadow:none;border-radius:0;border:none}button{display:none}}
  </style>
</head>
<body>
  <div class="page">
    <div class="header">
      <div class="header-top">
        <div>
          <div class="school-name">🎓 MwanaLearn School</div>
          <div class="school-sub">Academic Excellence · Student Report Card</div>
        </div>
        <div class="term-badge">${term} · ${year}</div>
      </div>
      <div class="student-row">
        <div>
          <div class="student-name">${student.name}</div>
          <div class="student-meta">
            ${student.gradeLevel} &nbsp;·&nbsp; Exam: ${examType} &nbsp;·&nbsp; 
            Student ID: ${student.id}
          </div>
        </div>
        <div style="text-align:right">
          <div style="font-size:13px;font-weight:900;color:#a5b4fc">Class Position: ${rank} / ${totalStudents}</div>
          <div style="font-size:11px;color:#94a3b8;margin-top:3px">Parent: ${student.parentName || 'N/A'}</div>
        </div>
      </div>
    </div>

    <div class="body">
      <!-- Summary boxes -->
      <div class="summary-grid">
        <div class="summary-box" style="border-color:#a5b4fc">
          <div class="summary-label">Avg Score</div>
          <div class="summary-value ${avgPct >= 70 ? 'grade-a' : avgPct >= 50 ? 'grade-c' : 'grade-d'}">${avgPct}%</div>
          <div class="summary-sub">Overall</div>
        </div>
        <div class="summary-box" style="border-color:#86efac">
          <div class="summary-label">Mean Grade</div>
          <div class="summary-value ${avgPct >= 70 ? 'grade-a' : avgPct >= 50 ? 'grade-c' : 'grade-d'}">${meanGrade}</div>
          <div class="summary-sub">Aggregate</div>
        </div>
        <div class="summary-box" style="border-color:#fca5a5">
          <div class="summary-label">Total Points</div>
          <div class="summary-value">${totalPoints}</div>
          <div class="summary-sub">${results.length} subjects</div>
        </div>
        <div class="summary-box" style="border-color:#fcd34d">
          <div class="summary-label">Class Rank</div>
          <div class="summary-value">${rank}</div>
          <div class="summary-sub">of ${totalStudents}</div>
        </div>
      </div>

      <!-- Results table -->
      <table>
        <thead>
          <tr>
            <th>Subject</th>
            <th>Score</th>
            <th style="min-width:140px">Performance</th>
            <th>Grade</th>
            <th>Points</th>
            <th>Remarks</th>
            <th>Teacher</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
        <tfoot>
          <tr style="background:#0f172a">
            <td colspan="4" style="padding:10px 12px;font-size:12px;font-weight:900;color:#fff;text-transform:uppercase;letter-spacing:0.08em">TOTAL / MEAN GRADE</td>
            <td style="padding:10px 12px;font-size:14px;font-weight:900;color:#a5b4fc;text-align:center">${totalPoints}</td>
            <td colspan="2" style="padding:10px 12px;font-size:14px;font-weight:900;color:${avgPct >= 70 ? '#4ade80' : avgPct >= 50 ? '#fbbf24' : '#f87171'}">${meanGrade} (${avgPct}%)</td>
          </tr>
        </tfoot>
      </table>

      <!-- Teacher's comment -->
      <div style="border:2px solid #e2e8f0;border-radius:12px;padding:14px 16px;margin-bottom:16px">
        <div style="font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#64748b;margin-bottom:6px">Class Teacher's Comment</div>
        <div style="font-size:12px;color:#334155;font-style:italic">
          ${avgPct >= 75 ? `${student.name.split(' ')[0]} has performed exceptionally well this term. Keep up the excellent work!`
            : avgPct >= 60 ? `${student.name.split(' ')[0]} has shown good progress. Continue to work hard and maintain this performance.`
            : avgPct >= 45 ? `${student.name.split(' ')[0]} needs to put in more effort. Please seek extra help in weaker subjects.`
            : `${student.name.split(' ')[0]} requires significant improvement. Parents are advised to monitor and support at home.`}
        </div>
      </div>

      <!-- Term dates notice -->
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px">
        <div style="background:#fef3c7;border:2px solid #fbbf24;border-radius:12px;padding:14px 16px;text-align:center">
          <div style="font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#92400e;margin-bottom:4px">📅 School Closing Date</div>
          <div style="font-size:16px;font-weight:900;color:#78350f">${closingDate || 'To be announced'}</div>
          <div style="font-size:10px;color:#a16207;margin-top:2px">End of ${term}</div>
        </div>
        <div style="background:#d1fae5;border:2px solid #34d399;border-radius:12px;padding:14px 16px;text-align:center">
          <div style="font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.1em;color:#064e3b;margin-bottom:4px">🔔 Next Opening Date</div>
          <div style="font-size:16px;font-weight:900;color:#065f46">${nextOpeningDate || 'To be announced'}</div>
          <div style="font-size:10px;color:#047857;margin-top:2px">Report by 7:00 AM</div>
        </div>
      </div>
    </div>

    <div class="footer">
      <div class="footer-note">This is an official computer-generated report card from MwanaLearn School Management System.</div>
      <div class="sig-line">Principal's Signature</div>
    </div>
  </div>

  <div style="text-align:center;margin-top:20px">
    <button onclick="window.print()" style="background:#4f46e5;color:#fff;border:none;padding:12px 32px;font-size:14px;font-weight:900;border-radius:10px;cursor:pointer;margin-right:8px">
      🖨️ Print Report Card
    </button>
    <button onclick="window.close()" style="background:#e2e8f0;color:#334155;border:none;padding:12px 24px;font-size:14px;font-weight:900;border-radius:10px;cursor:pointer">
      Close
    </button>
  </div>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=860,height=960,scrollbars=yes');
  if (win) { win.document.write(html); win.document.close(); }
}

// ── Component ──────────────────────────────────────────────────────────────
interface Props { students: Student[]; currentUserRole: string; activeTerm?: Term; }

export default function ExamResultsModule({ students, currentUserRole, activeTerm = 'Term 1' }: Props) {
  const [results, setResults]         = useState<ExamResult[]>([]);
  const [loading, setLoading]         = useState(true);
  const [saveStatus, setSaveStatus]   = useState<'idle'|'saving'|'saved'|'error'>('idle');
  const [selectedTerm, setSelectedTerm]         = useState<Term>(activeTerm);
  const [selectedExamType, setSelectedExamType] = useState<ExamType>('CAT');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [isAdding, setIsAdding]       = useState(false);
  const [rankingsPage, setRankingsPage] = useState(1);
  const RANKINGS_PAGE_SIZE = 10;
  const [nextOpeningDate, setNextOpeningDate] = useState('');
  const [closingDate, setClosingDate]         = useState('');

  // ── Load exam results from DB on mount ────────────────────────────────────
  useEffect(() => {
    fetch('/api/load-all')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data.examResults) && data.examResults.length > 0) {
          setResults(data.examResults);
        }
      })
      .catch(err => console.error('Load exam results error:', err))
      .finally(() => setLoading(false));
  }, []);

  // ── Load term dates from persisted settings ───────────────────────────────
  useEffect(() => {
    fetch('/api/settings')
      .then(r => r.json())
      .then(data => {
        if (data.settings) {
          // Try term-specific key first, then fall back to generic
          const closing = data.settings[`${selectedTerm}_closing_date`] || '';
          const opening = data.settings[`${selectedTerm}_opening_date`] || '';
          setClosingDate(closing);
          setNextOpeningDate(opening);
        }
      })
      .catch(() => {});
  }, [selectedTerm]);

  const [form, setForm]               = useState({
    studentId: '', subject: 'Mathematics', score: '', maxScore: '100',
    teacherName: '', term: activeTerm, examType: 'CAT' as ExamType,
    year: new Date().getFullYear(),
  });

  const canEdit = ['Super Admin', 'Administrator', 'Teacher'].includes(currentUserRole);
  const isAdmin = ['Super Admin', 'Administrator'].includes(currentUserRole);
  const filtered = results.filter(r => r.term === selectedTerm && r.examType === selectedExamType);

  // ── DB sync ───────────────────────────────────────────────────────────────
  const saveDateSetting = (key: string, value: string) => {
    fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, value, updatedBy: currentUserRole }),
    }).catch(err => console.error('Settings save error:', err));
  };

  const saveExamResult = (r: ExamResult) => {
    setSaveStatus('saving');
    fetch('/api/exam-results', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(r),
    })
      .then(res => res.json())
      .then(data => {
        if (data.success !== false) {
          setSaveStatus('saved');
          setTimeout(() => setSaveStatus('idle'), 2500);
        } else {
          setSaveStatus('error');
        }
      })
      .catch(() => setSaveStatus('error'));
  };

  const deleteExamResultDb = (id: string) => {
    setResults(prev => prev.filter(r => r.id !== id));
    fetch(`/api/exam-results/${id}`, { method: 'DELETE' })
      .catch(err => console.error('ExamResult delete error:', err));
  };

  // ── Rankings ──────────────────────────────────────────────────────────────
  const studentSummaries = students.map(s => {
    const sResults = filtered.filter(r => r.studentId === s.id);
    const avgPct = sResults.length > 0
      ? Math.round(sResults.reduce((a, r) => a + (r.score / r.maxScore) * 100, 0) / sResults.length)
      : 0;
    return {
      student: s,
      results: sResults,
      totalPoints: sResults.reduce((a, r) => a + r.points, 0),
      meanGrade: getGradeAndPoints(avgPct).grade,
      avgPct,
    };
  }).sort((a, b) => b.totalPoints - a.totalPoints);

  // ── Add result ────────────────────────────────────────────────────────────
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
      score, maxScore,
      grade: gp.grade, points: gp.points, remarks: gp.remarks,
      teacherName: form.teacherName,
    };
    setResults(prev => [...prev, newR]);
    saveExamResult(newR);
    setIsAdding(false);
    setForm(f => ({ ...f, studentId: '', score: '', teacherName: '' }));
  };

  const selectedStudent = students.find(s => s.id === selectedStudentId);
  const selectedStudentResults = selectedStudentId ? filtered.filter(r => r.studentId === selectedStudentId) : [];
  const selectedRank = studentSummaries.findIndex(s => s.student.id === selectedStudentId) + 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-slate-900">Exam Results &amp; Report Cards</h2>
          <p className="text-slate-500 mt-1">Term-based scores, grade points, and printable report cards — saved to MySQL.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Save status */}
          {saveStatus === 'saving' && (
            <span className="flex items-center gap-1.5 text-xs font-black text-indigo-700 bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-xl">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Saving…
            </span>
          )}
          {saveStatus === 'saved' && (
            <span className="flex items-center gap-1.5 text-xs font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl">
              <CheckCircle className="w-3.5 h-3.5" /> Saved to DB
            </span>
          )}
          {saveStatus === 'error' && (
            <span className="text-xs font-black text-red-700 bg-red-50 border border-red-200 px-3 py-1.5 rounded-xl">⚠ Save failed</span>
          )}
          {loading && <RefreshCw className="w-4 h-4 text-indigo-400 animate-spin" />}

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

      {/* Term Dates Row — Admin/Super Admin only can edit; others see read-only */}
      <div className={`flex flex-col sm:flex-row gap-3 rounded-2xl p-4 border-2 ${
        isAdmin
          ? 'bg-gradient-to-r from-amber-50 to-emerald-50 border-amber-200'
          : 'bg-slate-50 border-slate-200'
      }`}>
        {/* Closing Date */}
        <div className="flex items-center gap-2 flex-1">
          <span className="text-lg">📅</span>
          <div className="flex-1">
            <label className="text-[10px] font-black uppercase tracking-widest text-amber-700 block mb-1">
              School Closing Date
              {!isAdmin && <span className="ml-1.5 text-slate-400 normal-case tracking-normal font-semibold">(set by Admin)</span>}
            </label>
            {isAdmin ? (
              <input
                type="date"
                value={closingDate}
                onChange={e => {
                  setClosingDate(e.target.value);
                  saveDateSetting(`${selectedTerm}_closing_date`, e.target.value);
                }}
                className="w-full border-2 border-amber-300 rounded-xl px-3 py-2 text-sm font-black bg-white focus:outline-none focus:border-amber-500"
              />
            ) : (
              <div className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-black bg-slate-100 text-slate-600 cursor-not-allowed">
                {closingDate
                  ? new Date(closingDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
                  : 'Not set yet'}
              </div>
            )}
          </div>
        </div>

        {/* Next Opening Date */}
        <div className="flex items-center gap-2 flex-1">
          <span className="text-lg">🔔</span>
          <div className="flex-1">
            <label className="text-[10px] font-black uppercase tracking-widest text-emerald-700 block mb-1">
              Next Opening Date
              {!isAdmin && <span className="ml-1.5 text-slate-400 normal-case tracking-normal font-semibold">(set by Admin)</span>}
            </label>
            {isAdmin ? (
              <input
                type="date"
                value={nextOpeningDate}
                onChange={e => {
                  setNextOpeningDate(e.target.value);
                  saveDateSetting(`${selectedTerm}_opening_date`, e.target.value);
                }}
                className="w-full border-2 border-emerald-300 rounded-xl px-3 py-2 text-sm font-black bg-white focus:outline-none focus:border-emerald-500"
              />
            ) : (
              <div className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-black bg-slate-100 text-slate-600 cursor-not-allowed">
                {nextOpeningDate
                  ? new Date(nextOpeningDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
                  : 'Not set yet'}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-end">
          {isAdmin ? (
            <p className="text-[10px] text-slate-500 font-mono max-w-[180px]">
              These dates appear on every printed report card for this term.
            </p>
          ) : (
            <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-400 bg-slate-200 px-2.5 py-1.5 rounded-lg">
              🔒 Admin only
            </div>
          )}
        </div>
      </div>

      {/* Add Result Modal */}
      {isAdding && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[6px_6px_0px_#0f172a] w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-900">Record Exam Result</h3>
              <button onClick={() => setIsAdding(false)} className="p-1.5 hover:bg-slate-100 rounded-lg"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleAdd} className="space-y-3">
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Student</label>
                <select value={form.studentId} onChange={e => setForm(f => ({ ...f, studentId: e.target.value }))}
                  className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                  <option value="">— Select Student —</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.name} ({s.gradeLevel})</option>)}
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
                  <input type="number" min="0" value={form.score} onChange={e => setForm(f => ({ ...f, score: e.target.value }))}
                    placeholder="e.g. 78" className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Out of</label>
                  <input type="number" min="1" value={form.maxScore} onChange={e => setForm(f => ({ ...f, maxScore: e.target.value }))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Teacher</label>
                <input value={form.teacherName} onChange={e => setForm(f => ({ ...f, teacherName: e.target.value }))}
                  placeholder="e.g. Mr. Chimbindi" className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" />
              </div>
              {/* Live grade preview */}
              {form.score && form.maxScore && (
                <div className="bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-2.5 flex items-center justify-between">
                  <span className="text-xs font-black text-indigo-600">Preview</span>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-black text-slate-800">
                      {Math.round((Number(form.score) / Number(form.maxScore)) * 100)}%
                    </span>
                    <span className="text-base font-black text-indigo-700">
                      {getGradeAndPoints(Math.round((Number(form.score) / Number(form.maxScore)) * 100)).grade}
                    </span>
                    <span className="text-xs text-slate-500">
                      {getGradeAndPoints(Math.round((Number(form.score) / Number(form.maxScore)) * 100)).remarks}
                    </span>
                  </div>
                </div>
              )}
              <div className="flex gap-3 pt-2">
                <button type="submit" className="flex-1 bg-indigo-600 text-white font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a]">
                  Save &amp; Store to DB
                </button>
                <button type="button" onClick={() => setIsAdding(false)} className="flex-1 bg-slate-100 text-slate-700 font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-200">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Empty state */}
      {!loading && filtered.length === 0 && (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-6 text-center space-y-2">
          <GraduationCap className="w-10 h-10 mx-auto text-amber-500 opacity-50" />
          <p className="font-black text-amber-800">No results for {selectedTerm} · {selectedExamType}</p>
          <p className="text-sm text-amber-600">Use "Add Result" to record exam scores — they'll be saved to MySQL automatically.</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Class Rankings */}
        <div className="lg:col-span-1 bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
          <div className="bg-slate-900 px-5 py-3 flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-black uppercase tracking-widest text-white">Class Rankings</span>
            <span className="ml-auto text-[10px] text-slate-400 font-mono">{studentSummaries.filter(s => s.results.length > 0).length} students</span>
          </div>
          <div className="divide-y divide-slate-100">
            {(() => {
              const ranked = studentSummaries.filter(s => s.results.length > 0);
              const totalPages = Math.max(1, Math.ceil(ranked.length / RANKINGS_PAGE_SIZE));
              const safePage = Math.min(rankingsPage, totalPages);
              const paged = ranked.slice((safePage - 1) * RANKINGS_PAGE_SIZE, safePage * RANKINGS_PAGE_SIZE);
              const offset = (safePage - 1) * RANKINGS_PAGE_SIZE;
              return (
                <>
                  {paged.map((s, i) => {
                    const idx = offset + i;
                    return (
                      <button key={s.student.id}
                        onClick={() => setSelectedStudentId(s.student.id === selectedStudentId ? '' : s.student.id)}
                        className={`w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-slate-50 transition-colors ${selectedStudentId === s.student.id ? 'bg-indigo-50 border-l-4 border-l-indigo-500' : ''}`}>
                        <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                          idx === 0 ? 'bg-yellow-400 text-yellow-900' :
                          idx === 1 ? 'bg-slate-300 text-slate-700' :
                          idx === 2 ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                          {idx + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-black text-slate-900 truncate">{s.student.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{s.results.length} subjects · {s.avgPct}% avg</div>
                        </div>
                        <span className={`text-sm font-black px-2 py-0.5 rounded-lg ${
                          s.avgPct >= 70 ? 'bg-emerald-100 text-emerald-700' :
                          s.avgPct >= 50 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                          {s.meanGrade}
                        </span>
                      </button>
                    );
                  })}
                  {ranked.length === 0 && <div className="p-8 text-center text-slate-400 text-sm">No results recorded yet</div>}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between px-4 py-2 border-t border-slate-100 bg-slate-50">
                      <span className="text-[10px] text-slate-400 font-mono">{(safePage-1)*RANKINGS_PAGE_SIZE+1}–{Math.min(safePage*RANKINGS_PAGE_SIZE, ranked.length)} of {ranked.length}</span>
                      <div className="flex gap-1">
                        <button onClick={() => setRankingsPage(p => Math.max(1,p-1))} disabled={safePage<=1}
                          className="px-2 py-1 text-[10px] font-black border border-slate-300 rounded-lg hover:border-indigo-400 disabled:opacity-30">‹</button>
                        <button onClick={() => setRankingsPage(p => Math.min(totalPages,p+1))} disabled={safePage>=totalPages}
                          className="px-2 py-1 text-[10px] font-black border border-slate-300 rounded-lg hover:border-indigo-400 disabled:opacity-30">›</button>
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>

        {/* Report Card Panel */}
        <div className="lg:col-span-2 bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
          {selectedStudentId && selectedStudent ? (
            <>
              <div className="bg-slate-900 px-5 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-black uppercase tracking-widest text-white">{selectedStudent.name}</span>
                  <span className="text-[10px] text-slate-400 font-mono">{selectedTerm} · {selectedExamType}</span>
                </div>
                <div className="flex items-center gap-2">
                  {canEdit && (
                    <button
                      onClick={() => {
                        if (confirm(`Delete all ${selectedExamType} results for ${selectedStudent.name} in ${selectedTerm}?`)) {
                          selectedStudentResults.forEach(r => deleteExamResultDb(r.id));
                        }
                      }}
                      className="p-1.5 hover:bg-red-900 rounded-lg transition-colors" title="Delete all results for this student/term">
                      <Trash2 className="w-3.5 h-3.5 text-red-400" />
                    </button>
                  )}
                  <button
                    onClick={() => printReportCard(
                      selectedStudent,
                      selectedStudentResults,
                      selectedTerm,
                      selectedExamType,
                      new Date().getFullYear(),
                      selectedRank,
                      studentSummaries.filter(s => s.results.length > 0).length,
                      nextOpeningDate
                        ? new Date(nextOpeningDate).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
                        : '',
                      closingDate
                        ? new Date(closingDate).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
                        : '',
                    )}
                    className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs uppercase tracking-widest px-4 py-2 rounded-xl border border-indigo-400 transition-all">
                    <Printer className="w-3.5 h-3.5" /> Print Report Card
                  </button>
                </div>
              </div>

              {selectedStudentResults.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-48 text-slate-400 space-y-2">
                  <TrendingUp className="w-8 h-8 opacity-30" />
                  <p className="text-sm font-semibold">No results for {selectedTerm} · {selectedExamType}</p>
                  <p className="text-xs">Add results using the "Add Result" button above</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-slate-50 border-b-2 border-slate-200">
                        {['Subject', 'Score', 'Percentage', 'Grade', 'Points', 'Remarks', 'Teacher', ''].map(h => (
                          <th key={h} className="px-4 py-2.5 text-left text-[10px] font-black uppercase tracking-wider text-slate-500">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {selectedStudentResults.map(r => {
                        const pct = Math.round((r.score / r.maxScore) * 100);
                        return (
                          <tr key={r.id} className="hover:bg-slate-50/50 group">
                            <td className="px-4 py-2.5 text-sm font-black text-slate-800">{r.subject}</td>
                            <td className="px-4 py-2.5 text-center text-sm font-mono text-slate-700">{r.score}/{r.maxScore}</td>
                            <td className="px-4 py-2.5">
                              <div className="flex items-center gap-2">
                                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                                  <div className={`h-full rounded-full ${pct >= 70 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-red-500'}`}
                                    style={{ width: `${pct}%` }} />
                                </div>
                                <span className="text-xs font-black text-slate-700 w-9 text-right">{pct}%</span>
                              </div>
                            </td>
                            <td className="px-4 py-2.5 text-center">
                              <span className={`text-sm font-black px-2 py-0.5 rounded-lg ${
                                pct >= 70 ? 'bg-emerald-100 text-emerald-700' :
                                pct >= 50 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                                {r.grade}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-center text-sm font-black text-slate-700">{r.points}</td>
                            <td className="px-4 py-2.5 text-xs text-slate-500 font-semibold">{r.remarks}</td>
                            <td className="px-4 py-2.5 text-xs text-slate-400">{r.teacherName}</td>
                            <td className="px-4 py-2.5">
                              {canEdit && (
                                <button onClick={() => deleteExamResultDb(r.id)}
                                  className="opacity-0 group-hover:opacity-100 w-6 h-6 bg-red-100 hover:bg-red-200 text-red-500 rounded-lg flex items-center justify-center transition-all">
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-900 text-white">
                        <td className="px-4 py-3 text-xs font-black uppercase tracking-wider" colSpan={3}>
                          Total Points / Mean Grade / Class Rank
                        </td>
                        <td className="px-4 py-3 text-center text-sm font-black text-indigo-300">
                          {getGradeAndPoints(studentSummaries.find(s => s.student.id === selectedStudentId)?.avgPct ?? 0).grade}
                        </td>
                        <td className="px-4 py-3 text-center text-sm font-black text-white">
                          {studentSummaries.find(s => s.student.id === selectedStudentId)?.totalPoints ?? 0}
                        </td>
                        <td className="px-4 py-3 text-xs font-black text-emerald-400">
                          {studentSummaries.find(s => s.student.id === selectedStudentId)?.avgPct ?? 0}% avg
                        </td>
                        <td className="px-4 py-3 text-xs font-black text-amber-400" colSpan={2}>
                          Rank #{selectedRank} of {studentSummaries.filter(s => s.results.length > 0).length}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-slate-400 space-y-3">
              <GraduationCap className="w-12 h-12 opacity-20" />
              <p className="text-sm font-black">Select a student from the rankings</p>
              <p className="text-xs text-slate-300">Click any student name to view their report card</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
