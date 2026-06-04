import React, { useState } from 'react';
import { Student, Assignment, Grade, AttendanceRecord, CommunicationLog } from '../types';
import { 
  GraduationCap, 
  Calendar, 
  MessageSquare, 
  Send, 
  Check, 
  Clock, 
  TrendingUp, 
  BookOpen, 
  Phone, 
  Mail,
  User,
  AlertTriangle,
  Award
} from 'lucide-react';

interface ParentPortalProps {
  parentAccount: {
    id: string;
    name: string;
    email: string;
    role?: string;
    linkedStudentId?: string;
  };
  students: Student[];
  assignments: Assignment[];
  grades: Grade[];
  attendance: AttendanceRecord[];
  communications: CommunicationLog[];
  onAddResponseLog: (log: CommunicationLog) => void;
  onUpdateStudent?: (updatedStudent: Student) => void;
  onPrint?: (type: 'results' | 'invoice', studentId: string) => void;
}

export default function ParentPortal({
  parentAccount,
  students,
  assignments,
  grades,
  attendance,
  communications,
  onAddResponseLog,
  onUpdateStudent,
  onPrint
}: ParentPortalProps) {
  const [activePortalTab, setActivePortalTab] = useState<'overview' | 'messages'>('overview');
  const [parentReply, setParentReply] = useState('');
  const [replyCategory, setReplyCategory] = useState<'performance' | 'attendance' | 'behavior' | 'announcement'>('performance');
  const [isSending, setIsSending] = useState(false);

  // Find linked student
  const student = students.find(s => s.id === parentAccount.linkedStudentId);

  if (!student) {
    return (
      <div className="bg-white p-8 rounded-3xl border-2 border-slate-900 shadow-[6px_6px_0px_#0f172a] text-center max-w-lg mx-auto my-12">
        <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
        <h3 className="text-2xl font-black mb-2 text-slate-950">No Student Linked</h3>
        <p className="text-slate-500 text-sm mb-6">
          This parent account configuration does not have an active student link. Please configure this account in the Swapping Panel in the admin view.
        </p>
      </div>
    );
  }

  // Calculate student performance specs
  const studentGrades = grades.filter(g => g.studentId === student.id);
  const studentAttendance = attendance.filter(r => r.studentId === student.id);

  let earnedScoreSum = 0;
  let totalMaxScoreSum = 0;
  studentGrades.forEach(g => {
    const asg = assignments.find(a => a.id === g.assignmentId);
    if (asg) {
      earnedScoreSum += g.score;
      totalMaxScoreSum += asg.maxPoints;
    }
  });

  const studentAvg = totalMaxScoreSum > 0 ? Math.round((earnedScoreSum / totalMaxScoreSum) * 100) : 0;
  
  const getLetterGrade = (percent: number) => {
    if (percent >= 90) return 'A';
    if (percent >= 80) return 'B';
    if (percent >= 70) return 'C';
    if (percent >= 60) return 'D';
    return 'F';
  };
  
  const letterGrade = getLetterGrade(studentAvg);

  // Attendance rate
  const totalAttended = studentAttendance.length;
  const presentCount = studentAttendance.filter(r => r.status === 'Present').length;
  const lateCount = studentAttendance.filter(r => r.status === 'Late').length;
  const absentCount = studentAttendance.filter(r => r.status === 'Absent').length;
  const excusedCount = studentAttendance.filter(r => r.status === 'Excused').length;
  
  const attendanceRate = totalAttended > 0
    ? Math.round(((presentCount + lateCount + excusedCount) / totalAttended) * 100)
    : 100;

  // Filter communication correspondence corresponding to student
  const correspondence = communications.filter(c => c.studentId === student.id);

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parentReply.trim()) return;

    setIsSending(true);

    const newLog: CommunicationLog = {
      id: 'com_reply_' + Math.random().toString(36).substr(2, 9),
      studentId: student.id,
      studentName: student.name,
      recipientName: 'Faculty & Administration',
      recipientEmail: 'administration@MwanaLearn.edu',
      subject: `RE: Parent Note regarding ${student.name} from ${parentAccount.name}`,
      body: parentReply,
      sentAt: new Date().toISOString(),
      category: replyCategory,
      tone: 'encouraging'
    };

    setTimeout(() => {
      onAddResponseLog(newLog);
      setParentReply('');
      setIsSending(false);
      alert('Your note has been securely posted and registered on the school communication feed.');
    }, 450);
  };

  return (
    <div className="space-y-6" id="parent-portal-view">
      {/* Visual Identity Hero Card */}
      <div className="bg-indigo-900 text-white p-6 sm:p-8 rounded-3xl border-3 border-slate-900 shadow-[6px_6px_0px_#0f172a] relative overflow-hidden">
        <div className="absolute right-0 bottom-0 top-0 w-1/3 opacity-10 flex items-center justify-end pointer-events-none">
          <BookOpen className="w-64 h-64 -mr-16 -mb-16 text-white" />
        </div>
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2">
            <span className="bg-indigo-800 text-indigo-300 font-extrabold px-3 py-1 rounded-full text-[10px] tracking-widest uppercase font-mono border border-indigo-700">
              {parentAccount.role === 'Student' ? 'Active Student Portal Session' : 'Active Parent Portal Session'}
            </span>
            <h1 className="text-3xl font-black tracking-tight">Howdy, {parentAccount.name}!</h1>
            <p className="text-indigo-200 text-sm max-w-xl">
              {parentAccount.role === 'Student' 
                ? `You are logged in to track your course averages, assignment deadlines, attendance records, and direct school mail.`
                : `You are viewing the integrated academic tracking, attendance indices, and direct mail files specifically authorized for `}
              {parentAccount.role !== 'Student' && <span className="underline font-bold text-white">{student.name}</span>}
            </p>
          </div>
          
          <div className="flex flex-wrap gap-2 shrink-0">
            <button 
              onClick={() => setActivePortalTab('overview')}
              className={`px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all border-2 ${
                activePortalTab === 'overview'
                  ? 'bg-white text-slate-950 border-slate-950'
                  : 'bg-indigo-800 text-indigo-100 hover:bg-indigo-700 border-transparent'
              }`}
            >
              School Progress
            </button>
            <button 
              onClick={() => setActivePortalTab('messages')}
              className={`px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all border-2 flex items-center gap-2 ${
                activePortalTab === 'messages'
                  ? 'bg-white text-slate-950 border-slate-950'
                  : 'bg-indigo-800 text-indigo-100 hover:bg-indigo-700 border-transparent'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              School Mail ({correspondence.length})
            </button>
          </div>
        </div>
      </div>

      {activePortalTab === 'overview' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main left bento columns: Academics */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Quick Metrics KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* GPA */}
              <div className="bg-white p-5 rounded-2xl border-2 border-slate-200 flex items-center justify-between shadow-xs">
                <div className="space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Class Average</span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-black text-slate-900">{studentAvg}%</span>
                    <span className="text-lg font-black text-indigo-600">({letterGrade})</span>
                  </div>
                  <span className="text-[9px] font-mono text-emerald-600 font-bold block">Passing Grade Verified</span>
                </div>
                <div className="p-3 bg-indigo-50 text-indigo-700 rounded-xl">
                  <GraduationCap className="w-6 h-6" />
                </div>
              </div>

              {/* Attendance Rate */}
              <div className="bg-white p-5 rounded-2xl border-2 border-slate-200 flex items-center justify-between shadow-xs">
                <div className="space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Attendance Index</span>
                  <p className="text-3xl font-black text-slate-900">{attendanceRate}%</p>
                  <span className="text-[9px] font-mono text-indigo-500 font-bold block">
                    {absentCount === 0 ? "Perfect attendance" : `${absentCount} absence${absentCount > 1 ? 's' : ''}`}
                  </span>
                </div>
                <div className="p-3 bg-emerald-50 text-emerald-700 rounded-xl">
                  <Calendar className="w-6 h-6" />
                </div>
              </div>

              {/* Assignments Count */}
              <div className="bg-white p-5 rounded-2xl border-2 border-slate-200 flex items-center justify-between shadow-xs">
                <div className="space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Task Deliveries</span>
                  <p className="text-3xl font-black text-slate-900">{studentGrades.length}</p>
                  <span className="text-[9px] font-mono text-slate-500 font-bold block">Graded and logged</span>
                </div>
                <div className="p-3 bg-amber-50 text-amber-700 rounded-xl">
                  <Award className="w-6 h-6" />
                </div>
              </div>
            </div>

            {/* Detailed Subjects Table Panel */}
            <div className="bg-white border-2 border-slate-200 rounded-3xl overflow-hidden">
              <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-black text-slate-950">Curriculum Grades Record</h3>
                  <p className="text-xs text-slate-400">Individual metrics for every graded assignment this term</p>
                </div>
                <div className="flex items-center gap-2">
                  {onPrint && (
                    <button 
                      type="button"
                      onClick={() => onPrint('results', student.id)}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-xl border border-slate-900 shadow-[2px_2px_0px_#000] cursor-pointer inline-flex items-center gap-1.5 transition-all hover:-translate-y-0.5"
                    >
                      🖨️ Print Report card
                    </button>
                  )}
                  <span className="text-xs font-mono bg-indigo-50 border border-indigo-100 font-bold px-3 py-1 rounded-full text-indigo-700">
                    Secure Parent Copy
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    <tr>
                      <th className="px-6 py-4">Assignment Topic</th>
                      <th className="px-6 py-4">Subject</th>
                      <th className="px-6 py-4 text-center">Score Recorded</th>
                      <th className="px-6 py-4 text-right">Performance Indicator</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {studentGrades.map(g => {
                      const asg = assignments.find(a => a.id === g.assignmentId);
                      if (!asg) return null;
                      const percent = Math.round((g.score / asg.maxPoints) * 100);
                      const letter = getLetterGrade(percent);

                      return (
                        <tr key={g.assignmentId} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-4">
                            <p className="font-bold text-slate-900 text-sm">{asg.title}</p>
                            <p className="text-[10px] text-slate-400 font-mono">Due date: {asg.dueDate}</p>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-xs px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 font-semibold text-slate-700 uppercase tracking-wider text-[10px]">
                              {asg.subject}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center font-mono">
                            <span className="font-bold text-slate-900">{g.score}</span>
                            <span className="text-slate-400"> / {asg.maxPoints}</span>
                            <span className="block text-[10px] text-indigo-600 font-bold">({percent}%)</span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <span className={`px-2 py-1 rounded text-xs font-black uppercase tracking-wider ${
                              percent >= 90 ? 'bg-emerald-50 text-emerald-800 font-mono border border-emerald-200' :
                              percent >= 80 ? 'bg-indigo-50 text-indigo-800 font-mono border border-indigo-200' :
                              percent >= 70 ? 'bg-blue-50 text-blue-800 font-mono border border-blue-200' :
                              'bg-rose-50 text-rose-800 font-mono border border-rose-200'
                            }`}>
                              {letter} — {percent >= 90 ? 'EXCELLENT' : percent >= 80 ? 'HIGH QUALITY' : percent >= 70 ? 'SATISFACTORY' : 'NEEDS FOCUS'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

          </div>

          {/* Right Column details: Linked Contacts & Attendance History Calendar */}
          <div className="space-y-6">
            {/* Student Profile Overview */}
            <div className="bg-white p-6 border-2 border-slate-200 rounded-3xl space-y-4 shadow-xs">
              <h3 className="text-base font-black text-slate-950 border-b pb-2 flex items-center gap-1.5 col-span-2">
                <User className="text-indigo-600 w-5 h-5" />
                Linked Student Credentials
              </h3>
              
              <div className="space-y-3 font-semibold text-sm">
                <div className="flex justify-between">
                  <span className="text-xs text-slate-400 uppercase tracking-wider font-mono">Student Name</span>
                  <span className="text-slate-900 font-black">{student.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-slate-400 uppercase tracking-wider font-mono">Enrolled Grade</span>
                  <span className="text-slate-800">{student.gradeLevel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-slate-400 uppercase tracking-wider font-mono">MwanaLearn ID</span>
                  <span className="text-indigo-600 font-mono font-bold">{student.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-slate-400 uppercase tracking-wider font-mono">Gender Group</span>
                  <span className="text-slate-800">{student.gender}</span>
                </div>
              </div>
            </div>

            {/* Student Fees Billing Card */}
            <div className="bg-white p-6 border-2 border-slate-200 rounded-3xl space-y-4 shadow-sm" id="parent-fees-card">
              <h3 className="text-base font-black text-slate-950 border-b pb-2 flex items-center gap-1.5" id="parent-fees-header">
                <span className="text-indigo-600 font-bold font-mono">$</span>
                Term Tuition & Fees
              </h3>
              
              <div className="space-y-3 font-semibold text-sm" id="parent-fees-metrics">
                <div className="flex justify-between">
                  <span className="text-xs text-slate-400 uppercase tracking-wider font-mono">Billed Tuition</span>
                  <span className="text-slate-900 font-extrabold">${student.totalFees ?? 3200}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-slate-400 uppercase tracking-wider font-mono">Payments Posted</span>
                  <span className="text-emerald-600 font-extrabold">${student.paidFees ?? 1500}</span>
                </div>
                <div className="flex justify-between border-t border-dashed border-slate-200 pt-2" id="parent-fees-arrears-row">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-900">Outstanding Arrears</span>
                  <span className={`font-black ${
                    ((student.totalFees ?? 3200) - (student.paidFees ?? 1500)) > 0 
                      ? 'text-rose-600' 
                      : 'text-emerald-600'
                  }`}>
                    ${Math.max(0, (student.totalFees ?? 3200) - (student.paidFees ?? 1500))}
                  </span>
                </div>
              </div>

              {/* Status Badge */}
              <div className="pt-1" id="parent-fees-badge-container">
                {((student.totalFees ?? 3200) - (student.paidFees ?? 1500)) <= 0 ? (
                  <div className="bg-emerald-50 text-emerald-800 p-2.5 rounded-xl border border-emerald-100 text-center text-xs font-bold font-mono" id="parent-badge-settled">
                    ✓ Paid in Full! Academic Session Settled
                  </div>
                ) : (
                  <div className="bg-amber-50 text-amber-800 p-2.5 rounded-xl border border-amber-100 text-center text-[11px] font-bold" id="parent-badge-pending">
                    ⚠️ Outstanding Balance Due for Settlement
                  </div>
                )}
              </div>

              {/* Print invoice trigger */}
              {onPrint && (
                <button
                  type="button"
                  onClick={() => onPrint('invoice', student.id)}
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-widest rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#000] cursor-pointer inline-flex items-center justify-center gap-1.5 transition-all hover:-translate-y-0.5"
                >
                  🖨️ Print Fee Invoice PDF
                </button>
              )}

              {/* Simulation Payment Trigger */}
              {((student.totalFees ?? 3200) - (student.paidFees ?? 1500)) > 0 && onUpdateStudent && (
                <div className="pt-2 border-t border-slate-100 space-y-2" id="parent-fees-pay-sim">
                  <p className="text-[10px] uppercase font-mono tracking-wider text-slate-400 text-center">Post Term Payment Simulation</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      id="btn-pay-500"
                      onClick={() => {
                        const total = student.totalFees ?? 3200;
                        const currentPaid = student.paidFees ?? 1500;
                        const toPay = Math.min(500, total - currentPaid);
                        if (toPay > 0) {
                          onUpdateStudent({
                            ...student,
                            paidFees: currentPaid + toPay
                          });
                          alert(`Successfully simulated school term payment of $${toPay}! Remaining balance updated.`);
                        }
                      }}
                      className="flex-1 py-1.5 bg-indigo-50 hover:bg-slate-100 text-indigo-700 border border-indigo-200 rounded-xl text-[10px] font-bold uppercase transition-all cursor-pointer text-center"
                    >
                      Pay $500
                    </button>
                    <button
                      type="button"
                      id="btn-pay-full"
                      onClick={() => {
                        const total = student.totalFees ?? 3200;
                        const currentPaid = student.paidFees ?? 1500;
                        const toPay = total - currentPaid;
                        if (toPay > 0) {
                          onUpdateStudent({
                            ...student,
                            paidFees: total
                          });
                          alert(`Successfully simulated full settlement of remaining arrears ($${toPay})! Thank you.`);
                        }
                      }}
                      className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-bold uppercase transition-all cursor-pointer text-center"
                    >
                      Pay Balance
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Attendance Days */}
            <div className="bg-white p-6 border-2 border-slate-200 rounded-3xl space-y-4 shadow-xs">
              <h3 className="text-base font-black text-slate-950 border-b pb-2 flex items-center gap-1.5">
                <Calendar className="text-indigo-600 w-5 h-5" />
                Attendance Log Card
              </h3>
              
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="bg-emerald-50 text-emerald-800 p-2.5 rounded-lg border border-emerald-100 text-center">
                  <p className="font-bold text-lg">{presentCount}</p>
                  <p className="text-[10px]">PRESENT</p>
                </div>
                <div className="bg-amber-50 text-amber-800 p-2.5 rounded-lg border border-amber-100 text-center">
                  <p className="font-bold text-lg">{lateCount}</p>
                  <p className="text-[10px]">LATE</p>
                </div>
                <div className="bg-indigo-50 text-indigo-800 p-2.5 rounded-lg border border-indigo-100 text-center">
                  <p className="font-bold text-lg">{excusedCount}</p>
                  <p className="text-[10px]">EXCUSED</p>
                </div>
                <div className="bg-rose-50 text-rose-800 p-2.5 rounded-lg border border-rose-150 text-center">
                  <p className="font-bold text-lg">{absentCount}</p>
                  <p className="text-[10px]">ABSENT</p>
                </div>
              </div>

              {/* Day history table list */}
              <div className="space-y-1.5 pt-2 border-t max-h-[160px] overflow-y-auto pr-1">
                {studentAttendance.length > 0 ? (
                  studentAttendance.map(att => (
                    <div key={att.id} className="flex justify-between items-center text-xs py-1">
                      <span className="font-mono text-slate-500 font-semibold">{att.date}</span>
                      <span className={`px-2 py-0.5 rounded-md font-bold text-[9px] ${
                        att.status === 'Present' ? 'bg-emerald-50 text-emerald-700' :
                        att.status === 'Absent' ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {att.status.toUpperCase()} {att.notes ? `(${att.notes})` : ''}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 italic text-center py-2">No individual day logs recorded yet</p>
                )}
              </div>
            </div>

          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Messages left Column */}
          <div className="lg:col-span-12 xl:col-span-7 bg-white p-6 border-2 border-slate-900 rounded-3xl shadow-[4px_4px_0px_#0f172a] space-y-5">
            <h3 className="text-lg font-black text-slate-950 flex items-center gap-2 border-b pb-3">
              <MessageSquare className="w-5 h-5 text-indigo-600" />
              Write Response / Ask a Question to Faculty
            </h3>

            <form onSubmit={handleSendReply} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Target Dept Category</label>
                <select 
                  value={replyCategory}
                  onChange={(e) => setReplyCategory(e.target.value as any)}
                  className="w-full p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold font-mono"
                >
                  <option value="performance">Grade Review Questions</option>
                  <option value="attendance">Absence Excusal Note Submission</option>
                  <option value="behavior">Behavior Feedback response</option>
                  <option value="announcement">General Inquiry</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Your Message Body</label>
                <textarea 
                  value={parentReply}
                  onChange={(e) => setParentReply(e.target.value)}
                  placeholder="Type your message notes here. This will update the MwanaLearn system immediately so administrators and subject faculty can see your response and update reports card accordingly."
                  rows={6}
                  required
                  className="w-full p-4 bg-slate-50 rounded-2xl border border-slate-200 focus:outline-hidden text-sm font-semibold text-slate-800"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button 
                  type="submit" 
                  disabled={isSending || !parentReply.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white font-black text-xs uppercase tracking-widest px-6 py-3.5 rounded-2xl border-2 border-slate-900 flex items-center gap-2 shadow-[2px_2px_0px_#0f172a] transform hover:-translate-y-0.5 transition-all"
                >
                  <Send className="w-4 h-4" />
                  {isSending ? 'Delivering...' : 'Send Message Note'}
                </button>
              </div>
            </form>
          </div>

          {/* Historical correspondence right Column */}
          <div className="lg:col-span-12 xl:col-span-5 bg-white p-6 border border-slate-200 rounded-3xl space-y-4">
            <div>
              <h3 className="text-md font-black text-slate-900">Message Box Details</h3>
              <p className="text-xs text-slate-400">All correspondence sent to/from you regarding {student.name}</p>
            </div>

            <div className="space-y-4 max-h-[480px] overflow-y-auto pr-1">
              {correspondence.length > 0 ? (
                correspondence.map(log => {
                  const isReply = log.id.startsWith('com_reply_');
                  return (
                    <div 
                      key={log.id} 
                      className={`p-4 rounded-2xl border transition-all space-y-2 relative ${
                        isReply 
                          ? 'bg-indigo-50/50 border-indigo-200 ml-6' 
                          : 'bg-slate-50 border-slate-250 mr-6 shadow-2xs'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full inline-block mb-1.5 ${
                            isReply ? 'bg-indigo-600 text-white' : 'bg-slate-250 text-slate-700'
                          }`}>
                            {isReply ? 'SENT BY YOU' : 'RECEIVED FROM SCHOOL'}
                          </span>
                          <h4 className="font-bold text-slate-900 text-sm leading-tight">
                            {isReply ? 'To: MwanaLearn Faculty' : `From: ${log.recipientName}`}
                          </h4>
                          <span className="text-[9px] text-slate-500 font-mono">Dispatched: {new Date(log.sentAt).toLocaleString()}</span>
                        </div>
                      </div>

                      <div className="border-t border-slate-200/50 pt-2 space-y-1">
                        <p className="text-[11px] font-bold text-slate-900">{log.subject}</p>
                        <p className="text-[11px] text-slate-600 leading-normal font-mono whitespace-pre-line bg-white p-2.5 rounded-lg border border-slate-100">
                          {log.body}
                        </p>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="py-12 border-2 border-dashed border-slate-200 rounded-2xl text-center text-slate-400 text-xs">
                  No registered correspondence currently in archives.
                </div>
              )}
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
