import React, { useState } from 'react';
import { Student, Assignment, Grade, AttendanceRecord, CommunicationLog } from '../types';
import {
  GraduationCap, Calendar, MessageSquare, Send, Clock,
  TrendingUp, BookOpen, User, AlertTriangle, Award,
  Bell, FileText, Pin, CheckCircle, XCircle, Home, Bus, Receipt,
} from 'lucide-react';

interface ParentPortalProps {
  parentAccount: { id: string; name: string; email: string; role?: string; linkedStudentId?: string; };
  students: Student[];
  assignments: Assignment[];
  grades: Grade[];
  attendance: AttendanceRecord[];
  communications: CommunicationLog[];
  examResults?: any[];
  notices?: any[];
  hostelAllocations?: any[];
  transportRoutes?: any[];
  onAddResponseLog: (log: CommunicationLog) => void;
  onUpdateStudent?: (s: Student) => void;
  onPrint?: (type: 'results' | 'invoice', studentId: string) => void;
}

const getLetterGrade = (pct: number) => {
  if (pct >= 90) return 'A'; if (pct >= 80) return 'B';
  if (pct >= 70) return 'C'; if (pct >= 60) return 'D'; return 'F';
};

export default function ParentPortal({
  parentAccount, students, assignments, grades, attendance,
  communications, examResults = [], notices = [],
  hostelAllocations = [], transportRoutes = [],
  onAddResponseLog, onUpdateStudent, onPrint,
}: ParentPortalProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'exams' | 'notices' | 'messages'>('overview');
  const [parentReply, setParentReply] = useState('');
  const [replyCategory, setReplyCategory] = useState<'performance'|'attendance'|'behavior'|'announcement'>('performance');
  const [isSending, setIsSending] = useState(false);

  const student = students.find(s => s.id === parentAccount.linkedStudentId);

  if (!student) return (
    <div className="bg-white p-8 rounded-3xl border-2 border-slate-900 shadow-[6px_6px_0px_#0f172a] text-center max-w-lg mx-auto my-12">
      <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
      <h3 className="text-2xl font-black mb-2 text-slate-950">No Student Linked</h3>
      <p className="text-slate-500 text-sm mb-6">This account does not have an active student link. Please contact administration.</p>
    </div>
  );

  const studentGrades    = grades.filter(g => g.studentId === student.id);
  const studentAttendance = attendance.filter(r => r.studentId === student.id);
  let earned = 0, maxTotal = 0;
  studentGrades.forEach(g => {
    const a = assignments.find(x => x.id === g.assignmentId);
    if (a) { earned += g.score; maxTotal += a.maxPoints; }
  });
  const studentAvg   = maxTotal > 0 ? Math.round((earned / maxTotal) * 100) : 0;
  const letterGrade  = getLetterGrade(studentAvg);
  const presentCount = studentAttendance.filter(r => r.status === 'Present').length;
  const lateCount    = studentAttendance.filter(r => r.status === 'Late').length;
  const absentCount  = studentAttendance.filter(r => r.status === 'Absent').length;
  const excusedCount = studentAttendance.filter(r => r.status === 'Excused').length;
  const attendanceRate = studentAttendance.length > 0
    ? Math.round(((presentCount + lateCount + excusedCount) / studentAttendance.length) * 100) : 100;
  const correspondence = communications.filter(c => c.studentId === student.id);

  const studentExamResults = examResults.filter(r => r.studentId === student.id);

  const today = new Date().toISOString().slice(0, 10);
  const studentNotices = notices.filter(n =>
    n.targetAudience === 'All' || n.targetAudience === 'Students' || n.targetAudience === 'Parents'
  ).sort((a: any, b: any) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.date?.localeCompare(a.date || '') || 0);

  const studentHostel = hostelAllocations.find(
    (h: any) => h.studentId === student.id && h.status === 'Active'
  );
  const studentRoute = transportRoutes.find(
    (r: any) => Array.isArray(r.studentIds) && r.studentIds.includes(student.id) && r.status === 'Active'
  );

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parentReply.trim()) return;
    setIsSending(true);
    const newLog: CommunicationLog = {
      id: 'com_reply_' + Math.random().toString(36).substr(2, 9),
      studentId: student.id, studentName: student.name,
      recipientName: 'Faculty & Administration',
      recipientEmail: 'administration@MwanaLearn.edu',
      subject: `RE: Parent Note regarding ${student.name} from ${parentAccount.name}`,
      body: parentReply, sentAt: new Date().toISOString(),
      category: replyCategory, tone: 'encouraging',
    };
    setTimeout(() => {
      onAddResponseLog(newLog);
      setParentReply('');
      setIsSending(false);
      alert('Your note has been securely posted.');
    }, 450);
  };

  const TABS = [
    { id: 'overview', label: 'Overview',     icon: TrendingUp },
    { id: 'exams',    label: 'Exam Results', icon: GraduationCap, badge: studentExamResults.length },
    { id: 'notices',  label: 'Notices',      icon: Bell,          badge: studentNotices.filter((n:any) => n.priority === 'Urgent').length },
    { id: 'messages', label: `Messages (${correspondence.length})`, icon: MessageSquare },
  ] as const;

  return (
    <div className="space-y-6" id="parent-portal-view">
      {/* Hero */}
      <div className="bg-indigo-900 text-white p-6 sm:p-8 rounded-3xl border-2 border-slate-900 shadow-[6px_6px_0px_#0f172a] relative overflow-hidden">
        <div className="absolute right-0 bottom-0 top-0 w-1/3 opacity-10 flex items-center justify-end pointer-events-none">
          <BookOpen className="w-64 h-64 -mr-16 text-white" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2">
            <span className="bg-indigo-800 text-indigo-300 font-black px-3 py-1 rounded-full text-[10px] tracking-widest uppercase border border-indigo-700">
              {parentAccount.role === 'Student' ? 'Student Portal' : 'Parent Portal'}
            </span>
            <h1 className="text-3xl font-black tracking-tight">Howdy, {parentAccount.name}!</h1>
            <p className="text-indigo-200 text-sm">
              Viewing records for <span className="font-black text-white underline">{student.name}</span> · {student.gradeLevel}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            {TABS.map(t => {
              const Icon = t.icon;
              return (
                <button key={t.id} onClick={() => setActiveTab(t.id as any)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all border-2 relative ${
                    activeTab === t.id ? 'bg-white text-slate-950 border-slate-950' : 'bg-indigo-800 text-indigo-100 hover:bg-indigo-700 border-transparent'
                  }`}>
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                  {'badge' in t && (t.badge as number) > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 text-white text-[9px] font-black rounded-full flex items-center justify-center">
                      {t.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── OVERVIEW TAB ──────────────────────────────────────────────── */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* KPIs */}
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: 'Class Average', value: `${studentAvg}% (${letterGrade})`, icon: GraduationCap, color: 'bg-indigo-50 text-indigo-700' },
                { label: 'Attendance', value: `${attendanceRate}%`, icon: Calendar, color: 'bg-emerald-50 text-emerald-700' },
                { label: 'Tasks Graded', value: String(studentGrades.length), icon: Award, color: 'bg-amber-50 text-amber-700' },
              ].map(k => {
                const Icon = k.icon;
                return (
                  <div key={k.label} className={`p-4 rounded-2xl border-2 border-slate-200 flex items-center justify-between ${k.color.split(' ')[0]} shadow-sm`}>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">{k.label}</p>
                      <p className="text-xl font-black text-slate-900 mt-1">{k.value}</p>
                    </div>
                    <div className={`p-2.5 rounded-xl ${k.color}`}><Icon className="w-5 h-5" /></div>
                  </div>
                );
              })}
            </div>

            {/* Grades table */}
            <div className="bg-white border-2 border-slate-200 rounded-3xl overflow-hidden">
              <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                <h3 className="text-base font-black text-slate-900">Assignment Grades</h3>
                {onPrint && (
                  <button onClick={() => onPrint('results', student.id)}
                    className="bg-indigo-600 text-white text-[10px] font-black px-3 py-1.5 rounded-xl border border-slate-900 shadow-[2px_2px_0px_#000] hover:-translate-y-0.5 transition-all">
                    Print Report Card
                  </button>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    <tr><th className="px-5 py-3 text-left">Assignment</th><th className="px-5 py-3 text-left">Subject</th><th className="px-5 py-3 text-center">Score</th><th className="px-5 py-3 text-right">Grade</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {studentGrades.map(g => {
                      const a = assignments.find(x => x.id === g.assignmentId);
                      if (!a) return null;
                      const pct = Math.round((g.score / a.maxPoints) * 100);
                      return (
                        <tr key={g.assignmentId} className="hover:bg-slate-50/50">
                          <td className="px-5 py-3 text-sm font-bold text-slate-900">{a.title}</td>
                          <td className="px-5 py-3"><span className="text-[10px] bg-slate-100 border border-slate-200 px-2 py-0.5 rounded font-semibold text-slate-600">{a.subject}</span></td>
                          <td className="px-5 py-3 text-center font-mono text-sm font-bold">{g.score}/{a.maxPoints} <span className="text-indigo-600">({pct}%)</span></td>
                          <td className="px-5 py-3 text-right">
                            <span className={`px-2 py-0.5 rounded text-xs font-black border ${pct >= 80 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : pct >= 60 ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
                              {getLetterGrade(pct)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                    {studentGrades.length === 0 && <tr><td colSpan={4} className="px-5 py-8 text-center text-slate-400 text-sm">No grades recorded yet</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Attendance */}
            <div className="bg-white p-5 border-l-4 border-emerald-500 border-2 border-slate-200 rounded-2xl">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5 mb-4"><Calendar className="w-4 h-4 text-emerald-600" /> Attendance Summary</h3>
              <div className="flex items-center gap-6">
                <div>
                  <p className="text-3xl font-black text-slate-900">{attendanceRate}%</p>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Overall Rate</p>
                </div>
                <div className="flex-1 grid grid-cols-4 gap-2">
                  {[
                    ['Present',  presentCount,  'text-emerald-700 bg-emerald-50 border-emerald-200'],
                    ['Late',     lateCount,     'text-amber-700 bg-amber-50 border-amber-200'],
                    ['Excused',  excusedCount,  'text-blue-700 bg-blue-50 border-blue-200'],
                    ['Absent',   absentCount,   'text-rose-700 bg-rose-50 border-rose-200'],
                  ].map(([l, c, cls]) => (
                    <div key={l as string} className={`p-2 rounded-xl border ${cls}`}>
                      <p className="font-black text-lg">{c}</p>
                      <p className="text-[9px] uppercase font-bold opacity-80">{l}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Profile */}
            <div className="bg-white p-5 border-2 border-slate-200 rounded-2xl space-y-3">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5"><User className="w-4 h-4 text-indigo-600" /> Student Profile</h3>
              {[['Name', student.name], ['Grade', student.gradeLevel], ['ID', student.id], ['Gender', student.gender]].map(([k, v]) => (
                <div key={k} className="flex justify-between text-xs"><span className="text-slate-400 font-mono uppercase">{k}</span><span className="font-black text-slate-800">{v}</span></div>
              ))}
            </div>
            {/* Fees */}
            <div className="bg-white p-5 border-2 border-slate-200 rounded-2xl space-y-3">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5"><Receipt className="w-4 h-4 text-emerald-600" /> Fees Status</h3>
              {[['Billed', `$${student.totalFees ?? 0}`], ['Paid', `$${student.paidFees ?? 0}`]].map(([k, v]) => (
                <div key={k} className="flex justify-between text-xs"><span className="text-slate-400 font-mono uppercase">{k}</span><span className="font-black text-slate-800">{v}</span></div>
              ))}
              <div className="flex justify-between text-xs border-t pt-2">
                <span className="font-black text-slate-900">Arrears</span>
                <span className={`font-black ${Math.max(0, (student.totalFees??0)-(student.paidFees??0)) > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  ${Math.max(0, (student.totalFees??0)-(student.paidFees??0))}
                </span>
              </div>
              {onPrint && <button onClick={() => onPrint('invoice', student.id)} className="w-full py-2 bg-emerald-600 text-white text-[10px] font-black uppercase rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#000] hover:-translate-y-0.5 transition-all">Print Invoice</button>}
            </div>
            {/* Hostel / Boarding */}
            {studentHostel ? (
              <div className="bg-white p-5 border-l-4 border-indigo-500 border-2 border-slate-200 rounded-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 bg-indigo-50 rounded-xl flex items-center justify-center border border-indigo-100">
                      <Home className="w-5 h-5 text-indigo-600" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Boarding</p>
                      <p className="text-sm font-black text-slate-900">{studentHostel.hostelName}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-black bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full border border-emerald-200">Active</span>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                  {[
                    ['Room', `Room ${studentHostel.roomNumber}${studentHostel.bedSlot ? ` · Bed ${studentHostel.bedSlot}` : ''}`],
                    ['Term',  `${studentHostel.term} ${studentHostel.year}`],
                    ['Fee',   `$${Number(studentHostel.fee).toFixed(2)}/term`],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between items-center">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{k}</span>
                      <span className="text-xs font-black text-slate-800">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl p-5 text-center space-y-2">
                <Home className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-black text-slate-600">No Hostel Assigned</p>
                <p className="text-[10px] text-slate-400">Contact administration to arrange boarding.</p>
              </div>
            )}

            {/* Transport Route */}
            {studentRoute ? (
              <div className="bg-white p-5 border-l-4 border-sky-500 border-2 border-slate-200 rounded-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 bg-sky-50 rounded-xl flex items-center justify-center border border-sky-100">
                      <Bus className="w-5 h-5 text-sky-600" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Transport</p>
                      <p className="text-sm font-black text-slate-900 leading-tight">{studentRoute.routeName}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-black bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full border border-emerald-200">Active</span>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                  {[
                    ['Driver',    studentRoute.driverName    || '—'],
                    ['Vehicle',   studentRoute.vehicleReg    || '—'],
                    ['Morning',   studentRoute.morningTime   || '—'],
                    ['Return',    studentRoute.afternoonTime || '—'],
                    ['Fee',       `$${Number(studentRoute.termFee).toFixed(2)}/term`],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between items-center">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{k}</span>
                      <span className="text-xs font-black text-slate-800">{v}</span>
                    </div>
                  ))}
                </div>
                {Array.isArray(studentRoute.stops) && studentRoute.stops.length > 0 && (
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Stops on this route</p>
                    <div className="flex flex-wrap gap-1">
                      {studentRoute.stops.map((stop: string) => (
                        <span key={stop} className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full font-black border border-slate-200">
                          {stop}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl p-5 text-center space-y-2">
                <Bus className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-black text-slate-600">No Transport Route</p>
                <p className="text-[10px] text-slate-400">Contact administration to assign a bus route.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── EXAM RESULTS TAB ──────────────────────────────────────────── */}
      {activeTab === 'exams' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-black text-slate-900">Exam Results for {student.name}</h3>
              <p className="text-sm text-slate-500 mt-0.5">All recorded exam scores across all terms and exam types</p>
            </div>
            {onPrint && studentExamResults.length > 0 && (
              <button onClick={() => onPrint('results', student.id)}
                className="bg-indigo-600 text-white text-xs font-black px-4 py-2.5 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
                Print Report Card
              </button>
            )}
          </div>

          {studentExamResults.length === 0 ? (
            <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl p-12 text-center text-slate-400">
              <GraduationCap className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="font-black">No exam results recorded yet</p>
              <p className="text-sm mt-1">Results will appear here once teachers add them in the Exam Results module.</p>
            </div>
          ) : (
            <>
              {(['Term 1','Term 2','Term 3'] as const).map(term => {
                const termResults = studentExamResults.filter(r => r.term === term);
                if (termResults.length === 0) return null;
                const avgPct = Math.round(termResults.reduce((s: number, r: any) => s + (r.score / r.maxScore) * 100, 0) / termResults.length);
                return (
                  <div key={term} className="bg-white border-2 border-slate-900 rounded-2xl shadow-[3px_3px_0px_#0f172a] overflow-hidden">
                    <div className="bg-slate-900 px-5 py-3 flex items-center justify-between">
                      <span className="text-xs font-black uppercase tracking-widest text-white">{term}</span>
                      <span className={`text-xs font-black px-2.5 py-1 rounded-full ${avgPct >= 70 ? 'bg-emerald-500 text-white' : avgPct >= 50 ? 'bg-amber-400 text-slate-900' : 'bg-red-500 text-white'}`}>
                        Avg {avgPct}%
                      </span>
                    </div>
                    <table className="w-full">
                      <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        <tr>
                          <th className="px-4 py-2.5 text-left">Subject</th>
                          <th className="px-4 py-2.5 text-center">Score</th>
                          <th className="px-4 py-2.5 text-center">%</th>
                          <th className="px-4 py-2.5 text-center">Grade</th>
                          <th className="px-4 py-2.5 text-left">Remarks</th>
                          <th className="px-4 py-2.5 text-left">Exam Type</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {termResults.map((r: any) => {
                          const pct = Math.round((r.score / r.maxScore) * 100);
                          return (
                            <tr key={r.id} className="hover:bg-slate-50/50">
                              <td className="px-4 py-2.5 text-sm font-black text-slate-900">{r.subject}</td>
                              <td className="px-4 py-2.5 text-center font-mono text-sm">{r.score}/{r.maxScore}</td>
                              <td className="px-4 py-2.5 text-center">
                                <div className="flex items-center gap-2 justify-center">
                                  <div className="w-16 h-2 bg-slate-100 rounded-full overflow-hidden">
                                    <div className={`h-full rounded-full ${pct >= 70 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-red-500'}`} style={{width:`${pct}%`}} />
                                  </div>
                                  <span className="text-xs font-black text-slate-700">{pct}%</span>
                                </div>
                              </td>
                              <td className="px-4 py-2.5 text-center">
                                <span className={`text-sm font-black px-2 py-0.5 rounded ${pct >= 70 ? 'bg-emerald-100 text-emerald-700' : pct >= 50 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>{r.grade}</span>
                              </td>
                              <td className="px-4 py-2.5 text-xs text-slate-500">{r.remarks}</td>
                              <td className="px-4 py-2.5 text-xs text-slate-400">{r.examType}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}

      {/* ── NOTICES TAB ───────────────────────────────────────────────── */}
      {activeTab === 'notices' && (
        <div className="space-y-4">
          <div>
            <h3 className="text-xl font-black text-slate-900">School Notices & Announcements</h3>
            <p className="text-sm text-slate-500 mt-0.5">Official notices from the school administration</p>
          </div>

          {studentNotices.length === 0 ? (
            <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl p-12 text-center text-slate-400">
              <Bell className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="font-black">No notices yet</p>
              <p className="text-sm mt-1">School notices will appear here once posted by administration.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {studentNotices.map((n: any) => {
                const priorityBg = n.priority === 'Urgent' ? 'bg-red-50 border-red-400' : n.priority === 'Important' ? 'bg-amber-50 border-amber-300' : 'bg-white border-slate-200';
                const catColors: Record<string, string> = {
                  Exam: 'bg-purple-100 text-purple-700', Fee: 'bg-orange-100 text-orange-700',
                  Health: 'bg-rose-100 text-rose-700', Holiday: 'bg-amber-100 text-amber-700',
                  Sports: 'bg-emerald-100 text-emerald-700', Academic: 'bg-indigo-100 text-indigo-700',
                  Emergency: 'bg-red-100 text-red-700', General: 'bg-slate-100 text-slate-700',
                };
                return (
                  <div key={n.id} className={`border-2 rounded-2xl p-5 space-y-3 shadow-sm ${priorityBg} ${n.pinned ? 'shadow-[3px_3px_0px_#0f172a]' : ''}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        {n.pinned && <Pin className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                        <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${catColors[n.category] || 'bg-slate-100 text-slate-700'}`}>
                          {n.category}
                        </span>
                        {n.priority === 'Urgent' && (
                          <span className="text-[10px] font-black text-red-700 bg-red-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" /> Urgent
                          </span>
                        )}
                        {n.priority === 'Important' && (
                          <span className="text-[10px] font-black text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">Important</span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono shrink-0">{n.date}</span>
                    </div>
                    <h4 className="text-sm font-black text-slate-900 leading-tight">{n.title}</h4>
                    <p className="text-xs text-slate-600 leading-relaxed">{n.body}</p>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-200/60">
                      <span>By {n.author || n.createdBy || 'Administration'}</span>
                      {n.expiryDate && <span>Expires: {n.expiryDate}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── MESSAGES TAB ──────────────────────────────────────────────── */}
      {activeTab === 'messages' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Compose */}
          <div className="lg:col-span-7 bg-white p-6 border-2 border-slate-900 rounded-3xl shadow-[4px_4px_0px_#0f172a] space-y-5">
            <h3 className="text-lg font-black text-slate-950 flex items-center gap-2 border-b pb-3">
              <MessageSquare className="w-5 h-5 text-indigo-600" />
              Write Message to Faculty
            </h3>
            <form onSubmit={handleSendReply} className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">Category</label>
                <select value={replyCategory} onChange={e => setReplyCategory(e.target.value as any)}
                  className="w-full p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold">
                  <option value="performance">Grade Review Questions</option>
                  <option value="attendance">Absence Excusal Note</option>
                  <option value="behavior">Behavior Feedback</option>
                  <option value="announcement">General Inquiry</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">Message</label>
                <textarea value={parentReply} onChange={e => setParentReply(e.target.value)}
                  placeholder="Type your message here. Administrators and subject teachers will see this."
                  rows={5} required
                  className="w-full p-4 bg-slate-50 rounded-2xl border border-slate-200 focus:outline-none text-sm font-semibold text-slate-800 resize-none" />
              </div>
              <div className="flex justify-end">
                <button type="submit" disabled={isSending || !parentReply.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white font-black text-xs uppercase tracking-widest px-6 py-3.5 rounded-2xl border-2 border-slate-900 flex items-center gap-2 shadow-[2px_2px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
                  <Send className="w-4 h-4" />
                  {isSending ? 'Sending…' : 'Send Message'}
                </button>
              </div>
            </form>
          </div>

          {/* History */}
          <div className="lg:col-span-5 bg-white p-6 border border-slate-200 rounded-3xl space-y-4">
            <h3 className="text-md font-black text-slate-900 border-b pb-2">Message History</h3>
            <div className="space-y-4 max-h-[480px] overflow-y-auto pr-1">
              {correspondence.length > 0 ? correspondence.map(log => {
                const isReply = log.id.startsWith('com_reply_');
                return (
                  <div key={log.id} className={`p-4 rounded-2xl border space-y-2 ${isReply ? 'bg-indigo-50/50 border-indigo-200 ml-4' : 'bg-slate-50 border-slate-200 mr-4'}`}>
                    <div className="flex items-center gap-2">
                      <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${isReply ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700'}`}>
                        {isReply ? 'You → School' : 'School → You'}
                      </span>
                      <span className="text-[9px] text-slate-400 font-mono">{new Date(log.sentAt).toLocaleString()}</span>
                    </div>
                    <p className="text-xs font-black text-slate-800">{log.subject}</p>
                    <p className="text-[11px] text-slate-600 font-mono leading-relaxed bg-white p-2.5 rounded-lg border border-slate-100 whitespace-pre-line">{log.body}</p>
                  </div>
                );
              }) : (
                <div className="py-10 border-2 border-dashed border-slate-200 rounded-2xl text-center text-slate-400 text-xs">
                  No messages yet. Use the form to send your first message.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
