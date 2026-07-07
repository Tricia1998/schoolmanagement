import React, { useState, useEffect } from 'react';
import { Check, Search, CheckCircle, XCircle, Calendar, FileText } from 'lucide-react';
import { UserAccount, StaffAttendanceRecord, StaffAttendanceStatus, LeaveRequest } from '../types';

interface Props {
  accounts: UserAccount[];
  staffAttendance: StaffAttendanceRecord[];
  setStaffAttendance: React.Dispatch<React.SetStateAction<StaffAttendanceRecord[]>>;
  saveStaffAttendance: (record: StaffAttendanceRecord) => Promise<void>;
  currentUserRole: string;
  onLeaveDecision?: (employeeId: string, leaveId: string, decision: 'Approved' | 'Declined') => void;
}

const statusBadge = (s: StaffAttendanceStatus) =>
  s === 'Present'  ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
  s === 'Absent'   ? 'bg-rose-100 text-rose-800 border-rose-200' :
  s === 'On Leave' ? 'bg-amber-100 text-amber-800 border-amber-200' :
                     'bg-indigo-100 text-indigo-800 border-indigo-200';

export default function StaffAttendanceRegister({
  accounts,
  staffAttendance,
  setStaffAttendance,
  saveStaffAttendance,
  currentUserRole,
  onLeaveDecision,
}: Props) {
  const today = new Date().toISOString().slice(0, 10);

  const staffList = accounts.filter(
    a => a.role === 'Teacher' || a.role === 'Administrator' || a.role === 'Accountant' || a.role === 'Librarian'
  );

  // Check if a date falls within any approved leave period for a staff member
  const isStaffOnApprovedLeave = (staffId: string, date: string): boolean => {
    const staff = accounts.find(a => a.id === staffId);
    if (!staff?.employeeProfile?.leaveRequests) return false;
    
    const checkDate = new Date(date).getTime();
    return staff.employeeProfile.leaveRequests.some(leave => {
      if (leave.status !== 'Approved') return false;
      const startDate = new Date(leave.startDate).getTime();
      const endDate = new Date(leave.endDate).getTime();
      return checkDate >= startDate && checkDate <= endDate;
    });
  };

  const buildDrafts = (date: string) => {
    const init: Record<string, { status: StaffAttendanceStatus; notes: string }> = {};
    staffList.forEach(s => {
      const existing = staffAttendance.find(r => r.employeeId === s.id && r.date === date);
      const hasApprovedLeave = isStaffOnApprovedLeave(s.id, date);
      init[s.id] = {
        status: hasApprovedLeave ? 'On Leave' : (existing?.status ?? 'Present'),
        notes: existing?.notes ?? '',
      };
    });
    return init;
  };

  const [attDraftDate, setAttDraftDate] = useState(today);
  const [attDrafts, setAttDrafts]       = useState<Record<string, { status: StaffAttendanceStatus; notes: string }>>(() => buildDrafts(today));
  const [attSaving, setAttSaving]       = useState(false);
  const [attSaved, setAttSaved]         = useState(false);
  const [histFilter, setHistFilter]     = useState('');
  const [activeTab, setActiveTab]       = useState<'attendance' | 'leave-requests'>('attendance');

  const handleDateChange = (d: string) => {
    setAttDraftDate(d);
    setAttDrafts(buildDrafts(d));
    setAttSaved(false);
  };

  useEffect(() => {
    setAttDrafts(buildDrafts(attDraftDate));
  }, [staffAttendance, accounts, attDraftDate]);

  const handleSaveAttendance = async () => {
    setAttSaving(true);
    const toSave: StaffAttendanceRecord[] = staffList.map(s => {
      const draft    = attDrafts[s.id] ?? { status: 'Present' as StaffAttendanceStatus, notes: '' };
      const existing = staffAttendance.find(r => r.employeeId === s.id && r.date === attDraftDate);
      return {
        id:         existing?.id ?? `staff_att_${attDraftDate}_${s.id}`,
        employeeId: s.id,
        date:       attDraftDate,
        status:     draft.status,
        notes:      draft.notes,
      };
    });
    setStaffAttendance(prev => {
      const without = prev.filter(r => r.date !== attDraftDate || !staffList.find(s => s.id === r.employeeId));
      return [...without, ...toSave];
    });
    await Promise.allSettled(toSave.map(r => saveStaffAttendance(r)));
    setAttSaving(false);
    setAttSaved(true);
    setTimeout(() => setAttSaved(false), 3000);
  };

  const presentCount  = staffAttendance.filter(r => r.date === attDraftDate && r.status === 'Present').length;
  const absentCount   = staffAttendance.filter(r => r.date === attDraftDate && r.status === 'Absent').length;
  const onLeaveCount  = staffAttendance.filter(r => r.date === attDraftDate && r.status === 'On Leave').length;
  const remoteCount   = staffAttendance.filter(r => r.date === attDraftDate && r.status === 'Remote').length;

  const historyRows = [...staffAttendance]
    .filter(r => {
      if (!histFilter) return true;
      const emp = accounts.find(a => a.id === r.employeeId);
      return (emp?.name ?? '').toLowerCase().includes(histFilter.toLowerCase()) || r.date.includes(histFilter);
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-6" id="staff-attendance-register">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-black tracking-tight text-slate-900">Staff Management</h2>
        <p className="text-slate-500 mt-1">Manage attendance records, leave requests, and staff schedules.</p>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-2 border-b-2 border-slate-200">
        <button
          onClick={() => setActiveTab('attendance')}
          className={`flex items-center gap-2 px-5 py-3.5 font-black text-sm uppercase tracking-widest border-b-4 transition-all ${
            activeTab === 'attendance'
              ? 'border-indigo-600 text-indigo-600 bg-indigo-50/30'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Calendar className="w-4 h-4" />
          Mark Attendance
        </button>
        {(currentUserRole === 'Super Admin' || currentUserRole === 'Administrator') && (
          <button
            onClick={() => setActiveTab('leave-requests')}
            className={`flex items-center gap-2 px-5 py-3.5 font-black text-sm uppercase tracking-widest border-b-4 transition-all ${
              activeTab === 'leave-requests'
                ? 'border-indigo-600 text-indigo-600 bg-indigo-50/30'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-4 h-4" />
            Leave Requests
          </button>
        )}
      </div>

      {/* ATTENDANCE TAB */}
      {activeTab === 'attendance' && (
        <div className="space-y-6">
          {/* Date Selector */}
          <div className="flex items-center gap-3">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Select Date</label>
            <input
              type="date"
              value={attDraftDate}
              onChange={e => handleDateChange(e.target.value)}
              className="border-2 border-slate-900 rounded-xl px-3 py-2 text-sm font-bold bg-white shadow-[2px_2px_0px_#0f172a]"
            />
          </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Present',  value: presentCount,  cls: 'text-emerald-600' },
          { label: 'Absent',   value: absentCount,   cls: 'text-rose-600' },
          { label: 'On Leave', value: onLeaveCount,  cls: 'text-amber-600' },
          { label: 'Remote',   value: remoteCount,   cls: 'text-indigo-600' },
        ].map(c => (
          <div key={c.label} className="bg-white p-5 rounded-2xl border-2 border-slate-200">
            <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">{c.label}</div>
            <div className={`text-3xl font-black mt-1 ${c.cls}`}>{c.value}</div>
          </div>
        ))}
      </div>

      {/* Mark attendance panel */}
      <div className="bg-white border-2 border-slate-900 rounded-3xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
        <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <h3 className="text-base font-black tracking-tight">Mark Attendance</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {attDraftDate} &mdash; {staffList.length} staff member{staffList.length !== 1 ? 's' : ''}
            </p>
          </div>
          <button
            onClick={handleSaveAttendance}
            disabled={attSaving || staffList.length === 0}
            className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white font-black text-xs uppercase tracking-widest px-4 py-2.5 rounded-xl border-2 border-emerald-700 transition-all"
          >
            {attSaving ? (
              <><div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Saving…</>
            ) : attSaved ? (
              <><Check className="w-3.5 h-3.5" /> Saved!</>
            ) : (
              <><Check className="w-3.5 h-3.5" /> Save All</>
            )}
          </button>
        </div>

        {staffList.length === 0 ? (
          <div className="p-10 text-center text-slate-400">
            <p className="font-black">No staff accounts found.</p>
            <p className="text-sm mt-1">Add Teacher, Administrator, Accountant, or Librarian accounts first.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {staffList.map(staff => {
              const draft = attDrafts[staff.id] ?? { status: 'Present' as StaffAttendanceStatus, notes: '' };
              const hasApprovedLeave = isStaffOnApprovedLeave(staff.id, attDraftDate);
              return (
                <div key={staff.id} className="flex flex-col sm:flex-row sm:items-center gap-3 px-6 py-4 hover:bg-slate-50/60 transition-colors">
                  {/* Avatar + name */}
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${staff.avatarColor}`}>
                      {staff.initials}
                    </div>
                    <div className="min-w-0">
                      <p className="font-black text-slate-900 text-sm truncate">{staff.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono uppercase tracking-wider">
                        {staff.role}{staff.employeeProfile?.department ? ` · ${staff.employeeProfile.department}` : ''}
                      </p>
                      {hasApprovedLeave && (
                        <p className="text-[10px] text-amber-600 font-black mt-1">✓ On Approved Leave</p>
                      )}
                    </div>
                  </div>
                  {/* Status select */}
                  <select
                    value={draft.status}
                    onChange={e => setAttDrafts(prev => ({ ...prev, [staff.id]: { ...prev[staff.id], status: e.target.value as StaffAttendanceStatus } }))}
                    disabled={hasApprovedLeave}
                    className={`text-xs font-black border-2 rounded-xl px-3 py-2 bg-white transition-colors ${
                      hasApprovedLeave
                        ? 'border-amber-300 text-amber-700 bg-amber-50 cursor-not-allowed opacity-75'
                        : draft.status === 'Present'  ? 'border-emerald-400 text-emerald-700 cursor-pointer' :
                          draft.status === 'Absent'   ? 'border-rose-400 text-rose-700 cursor-pointer' :
                          draft.status === 'On Leave' ? 'border-amber-400 text-amber-700 cursor-pointer' :
                                                        'border-indigo-400 text-indigo-700 cursor-pointer'
                    }`}
                  >
                    <option value="Present">Present</option>
                    <option value="Absent">Absent</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Remote">Remote</option>
                  </select>
                  {/* Notes */}
                  <input
                    type="text"
                    value={draft.notes}
                    onChange={e => setAttDrafts(prev => ({ ...prev, [staff.id]: { ...prev[staff.id], notes: e.target.value } }))}
                    placeholder="Notes (optional)"
                    className="flex-1 min-w-0 sm:max-w-xs text-xs font-semibold border border-slate-300 rounded-xl px-3 py-2 bg-white placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none"
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* History log */}
      <div className="bg-white border-2 border-slate-200 rounded-3xl overflow-hidden">
        <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-base font-black tracking-tight text-slate-900">Attendance History</h3>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              value={histFilter}
              onChange={e => setHistFilter(e.target.value)}
              placeholder="Filter by name or date…"
              className="pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-xl focus:border-indigo-400 focus:outline-none w-52"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3.5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Date</th>
                <th className="px-5 py-3.5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Employee</th>
                <th className="px-5 py-3.5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                <th className="px-5 py-3.5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {historyRows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-slate-400 text-sm">
                    {staffAttendance.length === 0
                      ? 'No records yet. Mark attendance above and save.'
                      : 'No records match your filter.'}
                  </td>
                </tr>
              ) : historyRows.map(record => {
                const employee = accounts.find(a => a.id === record.employeeId);
                return (
                  <tr key={record.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5 text-sm font-mono text-slate-700">{record.date}</td>
                    <td className="px-5 py-3.5">
                      <div className="font-bold text-slate-900 text-sm">{employee?.name ?? 'Unknown'}</div>
                      <div className="text-[10px] text-slate-400 font-mono uppercase">{employee?.role ?? 'N/A'}</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-wider rounded-full border ${statusBadge(record.status)}`}>
                        {record.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-slate-600">{record.notes || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
        </div>
      )}

      {/* LEAVE REQUESTS TAB */}
      {activeTab === 'leave-requests' && (currentUserRole === 'Super Admin' || currentUserRole === 'Administrator') && (
        <div className="bg-white border-2 border-slate-200 rounded-3xl overflow-hidden">
          <div className="p-5 border-b border-slate-100 bg-slate-50/50">
            <h3 className="text-base font-black tracking-tight text-slate-900">Staff Leave Requests</h3>
            <p className="text-xs text-slate-500 mt-1">Review and approve/decline leave requests from staff members.</p>
          </div>
          
          <div className="divide-y divide-slate-100">
            {staffList.length === 0 ? (
              <div className="p-10 text-center text-slate-400">
                <p className="font-black">No staff accounts found.</p>
              </div>
            ) : (() => {
              const allLeaveRequests: Array<{ emp: UserAccount; req: LeaveRequest }> = [];
              staffList.forEach(staff => {
                const leaveReqs = staff.employeeProfile?.leaveRequests || [];
                leaveReqs.forEach(req => {
                  allLeaveRequests.push({ emp: staff, req });
                });
              });

              const pendingRequests = allLeaveRequests.filter(({ req }) => req.status === 'Pending');
              const processedRequests = allLeaveRequests.filter(({ req }) => req.status !== 'Pending');

              return (
                <>
                  {/* Pending Requests */}
                  <div className="p-5">
                    <h4 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-3">
                      PENDING ({pendingRequests.length})
                    </h4>
                    {pendingRequests.length === 0 ? (
                      <p className="text-xs text-slate-400">No pending leave requests.</p>
                    ) : (
                      <div className="space-y-3">
                        {pendingRequests.map(({ emp, req }) => {
                          const startDate = new Date(req.startDate).toLocaleDateString('en-GB');
                          const endDate = new Date(req.endDate).toLocaleDateString('en-GB');
                          const days = Math.ceil((new Date(req.endDate).getTime() - new Date(req.startDate).getTime()) / 86400000) + 1;
                          
                          return (
                            <div key={req.id} className="bg-amber-50 border-l-4 border-amber-400 p-3.5 rounded flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-black ${emp.avatarColor}`}>
                                    {emp.initials}
                                  </div>
                                  <span className="font-black text-sm text-slate-900">{emp.name}</span>
                                </div>
                                <p className="text-xs text-slate-600 ml-9">
                                  <span className="font-bold">{req.type}</span> · {startDate} to {endDate} ({days} day{days !== 1 ? 's' : ''})
                                </p>
                                <p className="text-[10px] text-slate-500 ml-9 mt-1">{req.reason}</p>
                              </div>
                              <div className="flex gap-2 flex-shrink-0">
                                <button
                                  onClick={() => onLeaveDecision?.(emp.id, req.id, 'Approved')}
                                  className="flex items-center gap-1 bg-emerald-500 hover:bg-emerald-600 text-white font-black text-[10px] uppercase tracking-widest px-3 py-2 rounded-lg border border-emerald-700 transition-all"
                                >
                                  <CheckCircle className="w-3 h-3" />
                                  Approve
                                </button>
                                <button
                                  onClick={() => onLeaveDecision?.(emp.id, req.id, 'Declined')}
                                  className="flex items-center gap-1 bg-rose-500 hover:bg-rose-600 text-white font-black text-[10px] uppercase tracking-widest px-3 py-2 rounded-lg border border-rose-700 transition-all"
                                >
                                  <XCircle className="w-3 h-3" />
                                  Decline
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Processed Requests */}
                  {processedRequests.length > 0 && (
                    <div className="p-5 border-t border-slate-100">
                      <h4 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-3">
                        PROCESSED ({processedRequests.length})
                      </h4>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {processedRequests.map(({ emp, req }) => {
                          const startDate = new Date(req.startDate).toLocaleDateString('en-GB');
                          const endDate = new Date(req.endDate).toLocaleDateString('en-GB');
                          const statusColor = req.status === 'Approved' 
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : 'bg-rose-50 border-rose-200 text-rose-700';
                          
                          return (
                            <div key={req.id} className={`${statusColor} border rounded-lg p-2.5 flex items-center justify-between text-[10px]`}>
                              <div>
                                <span className="font-black">{emp.name}</span> · {req.type} · {startDate}
                              </div>
                              <span className="font-black uppercase tracking-wider">{req.status}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Staff Leave Balance */}
                  <div className="p-5 border-t border-slate-100">
                    <h4 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-3">
                      LEAVE BALANCE
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {staffList.map(staff => (
                        <div key={staff.id} className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900">{staff.name}</span>
                          <span className="text-xs font-black text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded">
                            {staff.employeeProfile?.leaveBalance ?? 0} days
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
