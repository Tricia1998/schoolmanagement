import React from 'react';
import { Student, Assignment, Grade, AttendanceRecord, CommunicationLog } from '../types';
import { 
  Users, 
  GraduationCap, 
  CalendarCheck, 
  MessageSquare, 
  AlertTriangle,
  ArrowUpRight,
  TrendingUp,
  Clock,
  Fingerprint,
  Shield,
  BadgeCheck,
  Scan,
} from 'lucide-react';

interface DashboardProps {
  students: Student[];
  assignments: Assignment[];
  grades: Grade[];
  attendance: AttendanceRecord[];
  communications: CommunicationLog[];
  overallRankings: {
    studentId: string;
    studentName: string;
    average: number;
    letter: string;
  }[];
  subjectRankings: {
    [key: string]: {
      studentId: string;
      studentName: string;
      average: number;
      letter: string;
    }[];
  };
  onNavigate: (tab: string) => void;
  activeTerm: 'Term 1' | 'Term 2' | 'Term 3';
}

export default function Dashboard({
  students,
  assignments,
  grades,
  attendance,
  communications,
  overallRankings,
  subjectRankings,
  onNavigate,
  activeTerm
}: DashboardProps) {
  
  // Calculate general statistics
  const totalStudents = students.length;

  // Class Average Grade computation
  let totalGradeWeight = 0;
  let earnedScoreSum = 0;
  let totalMaxScoreSum = 0;
  
  grades.forEach(g => {
    const assignment = assignments.find(a => a.id === g.assignmentId);
    if (assignment) {
      earnedScoreSum += g.score;
      totalMaxScoreSum += assignment.maxPoints;
    }
  });

  const overallClassAveragePercent = totalMaxScoreSum > 0 
    ? Math.round((earnedScoreSum / totalMaxScoreSum) * 1000) / 10 
    : 0;

  // Let's get Letter Grade
  const getLetterGrade = (percent: number) => {
    if (percent >= 90) return 'A';
    if (percent >= 80) return 'B';
    if (percent >= 70) return 'C';
    if (percent >= 60) return 'D';
    return 'F';
  };

  const overallLetter = getLetterGrade(overallClassAveragePercent);

  // Attendance stats
  const totalAttendanceDays = attendance.length;
  const presentOrLateCount = attendance.filter(r => r.status === 'Present' || r.status === 'Late').length;
  const overallAttendanceRate = totalAttendanceDays > 0
    ? Math.round((presentOrLateCount / totalAttendanceDays) * 1000) / 10
    : 100;

  // Absent student count for today (or latest recorded date, which is May 28 in our mock data)
  const TargetDate = '2026-05-28';
  const absentRecordsToday = attendance.filter(r => r.date === TargetDate && r.status === 'Absent');
  const absentStudentsToday = absentRecordsToday.map(r => {
    const std = students.find(s => s.id === r.studentId);
    return {
      studentId: r.studentId,
      name: std ? std.name : 'Unknown Student',
      notes: r.notes || 'No reason provided'
    };
  });

  // Calculate Average Grade by Subject
  const subjects: ('Mathematics' | 'Science' | 'English Literature' | 'History' | 'Art & Design')[] = [
    'Mathematics', 'Science', 'English Literature', 'History', 'Art & Design'
  ];

  const subjectMetrics = subjects.map(sub => {
    const subAssignments = assignments.filter(a => a.subject === sub);
    const subAsgIds = subAssignments.map(a => a.id);
    
    let subEarned = 0;
    let subMax = 0;

    grades.forEach(g => {
      if (subAsgIds.includes(g.assignmentId)) {
        const asg = subAssignments.find(a => a.id === g.assignmentId);
        if (asg) {
          subEarned += g.score;
          subMax += asg.maxPoints;
        }
      }
    });

    const percent = subMax > 0 ? Math.round((subEarned / subMax) * 100) : 0;
    return { subject: sub, percent };
  });

  // Attendance breakdown
  const statusCounts = {
    Present: attendance.filter(r => r.status === 'Present').length,
    Late: attendance.filter(r => r.status === 'Late').length,
    Absent: attendance.filter(r => r.status === 'Absent').length,
    Excused: attendance.filter(r => r.status === 'Excused').length,
  };

  const totalStatusCount = attendance.length || 1;
  const attendanceBreakdown = [
    { name: 'Present', count: statusCounts.Present, color: 'bg-emerald-500', fill: '#10b981' },
    { name: 'Late', count: statusCounts.Late, color: 'bg-amber-500', fill: '#f59e0b' },
    { name: 'Absent', count: statusCounts.Absent, color: 'bg-red-500', fill: '#ef4444' },
    { name: 'Excused', count: statusCounts.Excused, color: 'bg-indigo-500', fill: '#6366f1' },
  ];

  return (
    <div className="space-y-6" id="dashboard-tab-content">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900" id="dash-main-title">Academic Overview</h1>
          <p className="text-gray-500 mt-1">Real-time school registry dashboard, grading indicators, and communication workflows.</p>
        </div>
        <div className="flex items-center gap-2 text-xs bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-lg border-2 border-indigo-200 font-black uppercase tracking-widest">
          <Clock className="w-4 h-4 text-indigo-400" />
          <span>Active Term: {activeTerm}</span>
        </div>
      </div>

      {/* Analytics KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" id="stats-kpi-grid">
        
        {/* KPI 1 */}
        <div className="bg-white p-5 rounded-2xl shadow-xs border border-gray-150 flex items-start justify-between">
          <div className="space-y-2">
            <span className="text-sm font-medium text-gray-400 block">Total Enrolled</span>
            <span className="text-3xl font-bold text-gray-900 tracking-tight" id="kpi-total-students">{totalStudents}</span>
            <div className="flex items-center text-xs text-emerald-600 font-medium">
              <TrendingUp className="w-3.5 h-3.5 mr-1" />
              <span>Full Capacity</span>
            </div>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <Users className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white p-5 rounded-2xl shadow-xs border border-gray-150 flex items-start justify-between">
          <div className="space-y-2">
            <span className="text-sm font-medium text-gray-400 block">Class Average</span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-gray-900 tracking-tight" id="kpi-class-average">{overallClassAveragePercent}%</span>
              <span className="text-lg font-semibold text-indigo-600">({overallLetter})</span>
            </div>
            <div className="text-xs text-indigo-600 font-medium h-4">
              {overallClassAveragePercent >= 80 ? '🌟 Meeting Target Goals' : '📝 Attention Needed'}
            </div>
          </div>
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <GraduationCap className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white p-5 rounded-2xl shadow-xs border border-gray-150 flex items-start justify-between">
          <div className="space-y-2">
            <span className="text-sm font-medium text-gray-400 block">Weekly Attendance</span>
            <span className="text-3xl font-bold text-gray-900 tracking-tight" id="kpi-attendance-rate">{overallAttendanceRate}%</span>
            <div className="flex items-center text-xs text-emerald-600 font-medium">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full mr-1.5 animate-pulse"></span>
              <span>Daily High</span>
            </div>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <CalendarCheck className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white p-5 rounded-2xl shadow-xs border border-gray-150 flex items-start justify-between">
          <div className="space-y-2">
            <span className="text-sm font-medium text-gray-400 block">Logged Parents Mail</span>
            <span className="text-3xl font-bold text-gray-900 tracking-tight" id="kpi-communication-logs">{communications.length}</span>
            <div className="text-xs text-gray-500">
              Generated by AI drafts
            </div>
          </div>
          <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
            <MessageSquare className="w-6 h-6" />
          </div>
        </div>

      </div>

      {/* Visual Charts & Status Lists Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="charts-and-lists-grid">
        
        {/* Chart 1: Academic Scores per Subject */}
        <div className="bg-white p-6 rounded-2xl border border-gray-150 lg:col-span-2 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Subject Performance Index</h3>
              <p className="text-xs text-gray-500">Weighted average percentage scores of all students combined</p>
            </div>
            <button 
              onClick={() => onNavigate('grades')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 transition-colors hover:underline"
            >
              Open Gradebook
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* SVG Custom Responsive Bar Chart */}
          <div className="relative pt-2" id="subject-performance-bars">
            <div className="space-y-4">
              {subjectMetrics.map((item, index) => (
                <div key={item.subject} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-gray-700">{item.subject}</span>
                    <span className="text-gray-950 font-semibold">{item.percent}%</span>
                  </div>
                  <div className="relative w-full h-8 bg-gray-50 border border-gray-100 rounded-lg overflow-hidden flex items-center px-2">
                    {/* Animated color based on performance percent */}
                    <div 
                      className={`absolute left-0 top-0 bottom-0 transition-all duration-1000 ease-out rounded-r-md ${
                        item.percent >= 90 ? 'bg-indigo-500/10 border-r-3 border-indigo-500' :
                        item.percent >= 80 ? 'bg-emerald-500/10 border-r-3 border-emerald-500' :
                        item.percent >= 70 ? 'bg-blue-500/10 border-r-3 border-blue-500' :
                        'bg-amber-500/10 border-r-3 border-amber-500'
                      }`}
                      style={{ width: `${item.percent}%` }}
                    />
                    
                    {/* Progress indicator badge */}
                    <div className="z-10 flex items-center justify-between w-full">
                      <span className="text-[10px] font-mono font-semibold" style={{
                        color: item.percent >= 90 ? '#4f46e5' : item.percent >= 80 ? '#10b981' : item.percent >= 70 ? '#3b82f6' : '#d97706'
                      }}>
                        {item.percent >= 90 ? 'EXCELLENT' : item.percent >= 80 ? 'GOOD' : item.percent >= 70 ? 'AVERAGE' : 'REVIEW'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Chart 2: Attendance Distribution */}
        <div className="bg-white p-6 rounded-2xl border border-gray-150 flex flex-col justify-between shadow-xs">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Attendance Ratio</h3>
                <p className="text-xs text-gray-500">Distribution of historical statuses</p>
              </div>
              <button 
                onClick={() => onNavigate('attendance')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors hover:underline"
              >
                Track Now
              </button>
            </div>

            {/* Custom SVG Pie/Donut Chart */}
            <div className="flex justify-center items-center py-4 relative">
              <svg width="180" height="180" viewBox="0 0 180 180" className="transform -rotate-90">
                {/* Background circle */}
                <circle cx="90" cy="90" r="70" fill="transparent" stroke="#f3f4f6" strokeWidth="16" />
                
                {/* Donut slice calculations */}
                {(() => {
                  let accumulatedPercent = 0;
                  return attendanceBreakdown.map((item, idx) => {
                    const valuePercent = (item.count / totalStatusCount) * 100;
                    if (valuePercent === 0) return null;
                    
                    const r = 70;
                    const circumference = 2 * Math.PI * r;
                    const strokeDasharray = `${(valuePercent / 100) * circumference} ${circumference}`;
                    const strokeDashoffset = -((accumulatedPercent / 100) * circumference);
                    
                    accumulatedPercent += valuePercent;

                    return (
                      <circle
                        key={item.name}
                        cx="90"
                        cy="90"
                        r={r}
                        fill="transparent"
                        stroke={item.fill}
                        strokeWidth="16"
                        strokeDasharray={strokeDasharray}
                        strokeDashoffset={strokeDashoffset}
                        strokeLinecap="round"
                        className="transition-all duration-1000 ease-out"
                      />
                    );
                  });
                })()}
              </svg>

              {/* Centered overall statistics */}
              <div className="absolute flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-gray-800">{overallAttendanceRate}%</span>
                <span className="text-[10px] font-mono tracking-wider text-gray-400 font-semibold">ATTENDANCE</span>
              </div>
            </div>

            {/* Legend checklist */}
            <div className="grid grid-cols-2 gap-2 text-xs pt-1">
              {attendanceBreakdown.map((item) => (
                <div key={item.name} className="flex items-center gap-2 p-1 border border-gray-100 rounded-md">
                  <span className={`w-2.5 h-2.5 rounded-full ${item.color}`} />
                  <div className="flex flex-col">
                    <span className="text-gray-500 font-medium text-[10px]">{item.name}</span>
                    <span className="font-bold text-gray-800">{item.count} <span className="text-[9px] font-normal text-gray-400">({Math.round((item.count/totalStatusCount)*100)}%)</span></span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

       {/* Warning Center & Recent Activity Alerts */}
       <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="alerts-and-history-grid">
         
         {/* Morning Absence Alert Desk */}
         <div className="bg-white p-6 rounded-2xl border border-gray-150 space-y-4 shadow-xs">
           <div className="flex items-center justify-between border-b border-gray-100 pb-3">
             <div className="flex items-center gap-2">
               <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
                 <AlertTriangle className="w-5 h-5" />
               </div>
               <div>
                 <h3 className="text-md font-bold text-gray-900">Today's Absence Alerts</h3>
                 <p className="text-xs text-gray-400">Class records absent for target date: {TargetDate}</p>
               </div>
             </div>
             <span className="bg-red-50 text-red-600 font-bold px-2 py-0.5 rounded-full text-xs font-mono">
               {absentStudentsToday.length} Alert{absentStudentsToday.length !== 1 ? 's' : ''}
             </span>
           </div>
 
           {absentStudentsToday.length > 0 ? (
             <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
               {absentStudentsToday.map(abs => (
                 <div key={abs.studentId} className="flex items-center justify-between p-3 bg-red-50/50 hover:bg-red-50 border border-red-100 rounded-xl transition-all">
                   <div className="space-y-0.5">
                     <h4 className="font-semibold text-gray-900 text-sm">{abs.name}</h4>
                     <p className="text-xs text-red-600 font-medium">Reason: {abs.notes}</p>
                   </div>
                   <button 
                     onClick={() => onNavigate('communications')}
                     className="text-xs bg-white text-gray-700 hover:text-indigo-600 border border-gray-200 hover:border-indigo-200 font-semibold px-3 py-1.5 rounded-lg transition-all shadow-2xs"
                   >
                     Send Alert
                   </button>
                 </div>
               ))}
             </div>
           ) : (
             <div className="py-6 text-center text-gray-400 text-sm">
               ✨ No active absences reported for today! Full participation.
             </div>
           )}
         </div>
 
         {/* Recent Communication Logs Feed */}
         <div className="bg-white p-6 rounded-2xl border border-gray-150 space-y-4 shadow-xs">
           <div className="flex items-center justify-between border-b border-gray-100 pb-3">
             <div className="flex items-center gap-2">
               <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                 <MessageSquare className="w-5 h-5" />
               </div>
               <div>
                 <h3 className="text-md font-bold text-gray-900">Recent Communication Feed</h3>
                 <p className="text-xs text-gray-400">Past parent notifications delivered</p>
               </div>
             </div>
             <button 
               onClick={() => onNavigate('communications')}
               className="text-xs text-indigo-600 font-semibold hover:underline"
             >
               Compose letter
             </button>
           </div>
 
           <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
             {communications.map(log => (
               <div key={log.id} className="p-3 bg-gray-50/60 hover:bg-gray-50 border border-gray-100 rounded-xl transition-all space-y-2">
                 <div className="flex items-start justify-between">
                   <div>
                     <h4 className="font-semibold text-gray-900 text-sm">{log.recipientName} ({log.studentName}'s Parent)</h4>
                     <span className="text-[10px] text-gray-400 font-mono">Sent: {new Date(log.sentAt).toLocaleString()}</span>
                   </div>
                   <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                     log.category === 'performance' ? 'bg-indigo-50 text-indigo-700' :
                     log.category === 'attendance' ? 'bg-amber-50 text-amber-700' : 'bg-gray-100 text-gray-700'
                   }`}>
                     {log.category}
                   </span>
                 </div>
                 <p className="text-xs text-gray-600 line-clamp-2 italic">
                   "{log.body}"
                 </p>
               </div>
             ))}
           </div>
         </div>
 
       </div>
       
       {/* Rankings Section */}
       <div className="space-y-6" id="rankings-section">

         {/* Overall Rankings */}
         <div className="bg-white rounded-2xl border border-gray-150 shadow-xs overflow-hidden">
           <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
             <div className="flex items-center gap-3">
               <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-[2px_2px_0px_#c7d2fe]">
                 <TrendingUp className="w-5 h-5 text-white" />
               </div>
               <div>
                 <h3 className="text-base font-black text-gray-900 tracking-tight">Overall Performance Rankings</h3>
                 <p className="text-[11px] text-gray-400 font-medium">Top students by cumulative academic average</p>
               </div>
             </div>
             <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-100">
               Spring 2026
             </span>
           </div>

           <div className="divide-y divide-gray-50">
             {overallRankings.slice(0, 5).map((rank, index) => {
               const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : null;
               const barColor = rank.average >= 90 ? 'bg-indigo-500' : rank.average >= 80 ? 'bg-emerald-500' : rank.average >= 70 ? 'bg-blue-400' : 'bg-amber-400';
               const badgeStyle = rank.average >= 90
                 ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                 : rank.average >= 80
                   ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                   : rank.average >= 70
                     ? 'bg-blue-50 text-blue-700 border-blue-200'
                     : 'bg-amber-50 text-amber-700 border-amber-200';
               const label = rank.average >= 90 ? 'Excellent' : rank.average >= 80 ? 'Good' : rank.average >= 70 ? 'Satisfactory' : 'Needs Work';

               return (
                 <div key={rank.studentId} className={`px-6 py-4 flex items-center gap-4 transition-colors hover:bg-gray-50/60 ${index === 0 ? 'bg-indigo-50/30' : ''}`}>
                   {/* Rank badge */}
                   <div className="shrink-0 w-8 text-center">
                     {medal
                       ? <span className="text-xl leading-none">{medal}</span>
                       : <span className="text-sm font-black text-gray-400">#{index + 1}</span>
                     }
                   </div>

                   {/* Avatar */}
                   <div className={`w-9 h-9 rounded-full flex items-center justify-center font-black text-sm shrink-0 border-2 ${
                     index === 0 ? 'bg-indigo-600 text-white border-indigo-300' :
                     index === 1 ? 'bg-slate-600 text-white border-slate-300' :
                     index === 2 ? 'bg-amber-600 text-white border-amber-300' :
                     'bg-gray-100 text-gray-600 border-gray-200'
                   }`}>
                     {rank.studentName.split(' ').map(n => n[0]).join('').slice(0, 2)}
                   </div>

                   {/* Name + progress bar */}
                   <div className="flex-1 min-w-0">
                     <div className="flex items-center justify-between mb-1.5">
                       <span className="text-sm font-black text-gray-900 truncate">{rank.studentName}</span>
                       <span className="text-sm font-black text-gray-900 ml-2 shrink-0">{rank.average}%</span>
                     </div>
                     <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                       <div className={`h-full rounded-full transition-all duration-700 ${barColor}`} style={{ width: `${rank.average}%` }} />
                     </div>
                   </div>

                   {/* Badge */}
                   <span className={`shrink-0 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border ${badgeStyle}`}>
                     {label}
                   </span>
                 </div>
               );
             })}
           </div>
         </div>

         {/* Subject Rankings */}
         <div className="bg-white rounded-2xl border border-gray-150 shadow-xs overflow-hidden">
           <div className="px-6 py-4 border-b border-gray-100">
             <h3 className="text-base font-black text-gray-900 tracking-tight">Subject-wise Rankings</h3>
             <p className="text-[11px] text-gray-400 font-medium mt-0.5">Top 3 performers per subject area</p>
           </div>

           <div className="p-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
             {Object.keys(subjectRankings).map((subject) => (
               <div key={subject} className="border border-gray-100 rounded-xl overflow-hidden">
                 {/* Subject header */}
                 <div className="px-4 py-2.5 bg-slate-900 flex items-center gap-2">
                   <span className="text-[11px] font-black uppercase tracking-widest text-white">{subject}</span>
                 </div>

                 {/* Top 3 */}
                 <div className="divide-y divide-gray-50">
                   {subjectRankings[subject].slice(0, 3).map((rank, index) => {
                     const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉';
                     const pct = rank.average;
                     const barColor = pct >= 90 ? 'bg-indigo-500' : pct >= 80 ? 'bg-emerald-500' : pct >= 70 ? 'bg-blue-400' : 'bg-amber-400';
                     return (
                       <div key={rank.studentId} className="px-4 py-3 flex items-center gap-3 hover:bg-gray-50/60 transition-colors">
                         <span className="text-base shrink-0">{medal}</span>
                         <div className="flex-1 min-w-0">
                           <div className="flex items-center justify-between mb-1">
                             <span className="text-xs font-black text-gray-900 truncate">{rank.studentName}</span>
                             <span className="text-xs font-black text-gray-500 ml-1 shrink-0">{pct}%</span>
                           </div>
                           <div className="w-full h-1 bg-gray-100 rounded-full overflow-hidden">
                             <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                           </div>
                         </div>
                       </div>
                     );
                   })}
                 </div>
               </div>
             ))}
           </div>
         </div>

       </div>

      {/* ── Biometric Attendance Quick-Launch ─────────────────────────────── */}
      <div className="bg-slate-900 text-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
        <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center shrink-0 border-2 border-indigo-400 shadow-[3px_3px_0px_#3730a3]">
              <Fingerprint className="w-7 h-7 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-black tracking-tight">Biometric Attendance System</h3>
              <p className="text-slate-400 text-sm mt-0.5">Fingerprint · Face recognition · RFID check-in for students and staff</p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('biometric')}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs uppercase tracking-widest px-6 py-3 rounded-xl border-2 border-indigo-400 shadow-[3px_3px_0px_#3730a3] hover:-translate-y-0.5 transition-all shrink-0"
          >
            <Scan className="w-4 h-4" /> Open Scanner
          </button>
        </div>

        {/* Quick stats row */}
        <div className="border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 divide-x divide-slate-800">
          {[
            { icon: Users,         label: 'Active Students',   value: students.filter(s => s.status === 'Active').length,                                                        color: 'text-indigo-400' },
            { icon: CalendarCheck, label: "Today's Check-Ins", value: attendance.filter(r => r.date === new Date().toISOString().slice(0, 10)).length,                           color: 'text-emerald-400' },
            { icon: BadgeCheck,    label: 'Absent Today',      value: attendance.filter(r => r.date === new Date().toISOString().slice(0, 10) && r.status === 'Absent').length,  color: 'text-red-400' },
            { icon: Shield,        label: 'Scan Modes',        value: '3 Active',                                                                                                color: 'text-amber-400' },
          ].map(({ icon: Icon, label, value, color }) => (
            <div key={label} className="px-5 py-3.5 flex items-center gap-3">
              <Icon className={`w-4 h-4 ${color} shrink-0`} />
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">{label}</p>
                <p className={`text-lg font-black ${color}`}>{value}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

     </div>
   );
 }
