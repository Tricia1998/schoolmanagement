import React, { useState } from 'react';
import { UserAccount } from '../types';
import {
  Coins, Download, Search, CheckCircle, Clock, AlertCircle,
  TrendingUp, Users, Calendar, FileText, Plus, X, Printer
} from 'lucide-react';

// ── Types ──────────────────────────────────────────────────────────────────
export interface PayrollRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  role: string;
  department: string;
  month: string; // YYYY-MM
  basicSalary: number;
  allowances: { name: string; amount: number }[];
  deductions: { name: string; amount: number }[];
  grossPay: number;
  netPay: number;
  status: 'Pending' | 'Processed' | 'Paid';
  paidDate?: string;
  paymentMethod: 'M-Pesa' | 'Bank Transfer' | 'Cash';
  bankAccount?: string;
  mpesaNumber?: string;
}

// ── Helpers ────────────────────────────────────────────────────────────────
const USD = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const MONTHS = [
  '2026-05', '2026-04', '2026-03', '2026-02', '2026-01',
  '2025-12', '2025-11', '2025-10'
];

const MONTH_LABELS: Record<string, string> = {
  '2026-05': 'May 2026', '2026-04': 'April 2026', '2026-03': 'March 2026',
  '2026-02': 'February 2026', '2026-01': 'January 2026',
  '2025-12': 'December 2025', '2025-11': 'November 2025', '2025-10': 'October 2025'
};

function buildPayroll(accounts: UserAccount[], month: string): PayrollRecord[] {
  return accounts
    .filter(a => a.employeeProfile)
    .map(a => {
      const ep = a.employeeProfile!;
      const basic = ep.salary;
      const allowances = [
        { name: 'House Allowance', amount: Math.round(basic * 0.15) },
        { name: 'Transport Allowance', amount: Math.round(basic * 0.05) },
        { name: 'Medical Allowance', amount: Math.round(basic * 0.03) },
      ];
      const gross = basic + allowances.reduce((s, x) => s + x.amount, 0);
      const paye = gross > 47059 ? Math.round((gross - 47059) * 0.25 + 8354) : gross > 32333 ? Math.round((gross - 32333) * 0.20 + 5354) : Math.round(gross * 0.10);
      const nhif = gross > 100000 ? 1700 : gross > 50000 ? 1500 : gross > 30000 ? 1200 : 850;
      const nssf = Math.min(Math.round(gross * 0.06), 2160);
      const deductions = [
        { name: 'PAYE Tax', amount: paye },
        { name: 'NHIF', amount: nhif },
        { name: 'NSSF', amount: nssf },
      ];
      const totalDed = deductions.reduce((s, x) => s + x.amount, 0);
      return {
        id: `pr_${a.id}_${month}`,
        employeeId: a.id,
        employeeName: a.name,
        role: a.role,
        department: ep.department,
        month,
        basicSalary: basic,
        allowances,
        deductions,
        grossPay: gross,
        netPay: gross - totalDed,
        status: month < '2026-05' ? 'Paid' : month === '2026-04' ? 'Processed' : 'Pending',
        paidDate: month < '2026-05' ? `${month}-28` : undefined,
        paymentMethod: 'M-Pesa',
        mpesaNumber: '07' + Math.floor(10000000 + Math.random() * 89999999),
      } as PayrollRecord;
    });
}

// ── Component ──────────────────────────────────────────────────────────────
interface Props { accounts: UserAccount[]; currentUserRole: string; }

export default function PayrollModule({ accounts, currentUserRole }: Props) {
  const [selectedMonth, setSelectedMonth] = useState('2026-05');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<PayrollRecord | null>(null);
  const [records, setRecords] = useState<PayrollRecord[]>(() => buildPayroll(accounts, '2026-05'));
  const [isProcessingAll, setIsProcessingAll] = useState(false);

  const canEdit = ['Super Admin', 'Administrator', 'Accountant'].includes(currentUserRole);

  const handleMonthChange = (month: string) => {
    setSelectedMonth(month);
    setRecords(buildPayroll(accounts, month));
    setSelectedRecord(null);
  };

  const filtered = records.filter(r =>
    r.employeeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalGross = records.reduce((s, r) => s + r.grossPay, 0);
  const totalNet = records.reduce((s, r) => s + r.netPay, 0);
  const totalDeductions = records.reduce((s, r) => s + r.deductions.reduce((d, x) => d + x.amount, 0), 0);
  const paidCount = records.filter(r => r.status === 'Paid').length;
  const pendingCount = records.filter(r => r.status === 'Pending').length;

  const handleProcessAll = () => {
    if (!canEdit) return;
    setIsProcessingAll(true);
    setTimeout(() => {
      setRecords(prev => prev.map(r => r.status === 'Pending' ? { ...r, status: 'Processed' } : r));
      setIsProcessingAll(false);
    }, 1500);
  };

  const handleMarkPaid = (id: string) => {
    const paidDate = new Date().toISOString().slice(0, 10);
    setRecords(prev => prev.map(r => r.id === id ? { ...r, status: 'Paid', paidDate } : r));
    if (selectedRecord?.id === id) setSelectedRecord(prev => prev ? { ...prev, status: 'Paid', paidDate } : null);
    const record = records.find(r => r.id === id);
    if (record) {
      fetch('/api/payroll-records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: record.id, employeeId: record.employeeId, employeeName: record.employeeName,
          period: record.month, amount: record.netPay, paymentDate: paidDate,
          status: 'Paid', method: record.paymentMethod,
          notes: record.mpesaNumber ? `M-Pesa: ${record.mpesaNumber}` : '',
        }),
      }).catch(err => console.error('PayrollRecord save error:', err));
    }
  };

  const statusBadge = (status: PayrollRecord['status']) => {
    if (status === 'Paid') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (status === 'Processed') return 'bg-blue-50 text-blue-700 border-blue-200';
    return 'bg-amber-50 text-amber-700 border-amber-200';
  };

  const statusIcon = (status: PayrollRecord['status']) => {
    if (status === 'Paid') return <CheckCircle className="w-3 h-3" />;
    if (status === 'Processed') return <Clock className="w-3 h-3" />;
    return <AlertCircle className="w-3 h-3" />;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-slate-900">Payroll Management</h2>
          <p className="text-slate-500 mt-1">Process salaries, allowances, deductions & payslips</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <select value={selectedMonth} onChange={e => handleMonthChange(e.target.value)}
            className="border-2 border-slate-900 rounded-xl px-3 py-2.5 text-sm font-black bg-white shadow-[2px_2px_0px_#0f172a]">
            {MONTHS.map(m => <option key={m} value={m}>{MONTH_LABELS[m]}</option>)}
          </select>
          {canEdit && (
            <button onClick={handleProcessAll} disabled={isProcessingAll || pendingCount === 0}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black text-xs uppercase tracking-widest px-4 py-2.5 rounded-xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
              {isProcessingAll ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Coins className="w-4 h-4" />}
              {isProcessingAll ? 'Processing...' : 'Process All'}
            </button>
          )}
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Gross Pay', value: USD(totalGross), color: 'bg-indigo-50 text-indigo-700 border-indigo-200', icon: TrendingUp },
          { label: 'Total Net Pay', value: USD(totalNet), color: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: Coins },
          { label: 'Total Deductions', value: USD(totalDeductions), color: 'bg-red-50 text-red-700 border-red-200', icon: FileText },
          { label: 'Employees', value: `${paidCount} paid / ${pendingCount} pending`, color: 'bg-purple-50 text-purple-700 border-purple-200', icon: Users },
        ].map(stat => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className={`rounded-2xl border-2 p-4 ${stat.color}`}>
              <Icon className="w-5 h-5 mb-2 opacity-70" />
              <div className="text-lg font-black leading-tight">{stat.value}</div>
              <div className="text-[10px] font-black uppercase tracking-wider mt-1 opacity-70">{stat.label}</div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Payroll Table */}
        <div className="lg:col-span-2 space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search employee, department, role..."
              className="w-full pl-10 pr-4 py-3 border-2 border-slate-200 rounded-xl text-sm focus:border-indigo-500 focus:outline-none" />
          </div>

          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    {['Employee', 'Department', 'Basic Salary', 'Gross Pay', 'Net Pay', 'Status', 'Action'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-[10px] font-black uppercase tracking-widest">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.length === 0 ? (
                    <tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-400 font-semibold">No employees found</td></tr>
                  ) : filtered.map(record => (
                    <tr key={record.id}
                      onClick={() => setSelectedRecord(record)}
                      className={`hover:bg-slate-50 transition-colors cursor-pointer ${selectedRecord?.id === record.id ? 'bg-indigo-50/50' : ''}`}>
                      <td className="px-4 py-3">
                        <div className="text-sm font-black text-slate-900">{record.employeeName}</div>
                        <div className="text-[10px] text-slate-400 font-semibold">{record.role}</div>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-600">{record.department}</td>
                      <td className="px-4 py-3 text-sm font-black text-slate-700">{USD(record.basicSalary)}</td>
                      <td className="px-4 py-3 text-sm font-black text-slate-700">{USD(record.grossPay)}</td>
                      <td className="px-4 py-3 text-sm font-black text-emerald-700">{USD(record.netPay)}</td>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-full border flex items-center gap-1 w-fit ${statusBadge(record.status)}`}>
                          {statusIcon(record.status)} {record.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {canEdit && record.status !== 'Paid' && (
                          <button onClick={e => { e.stopPropagation(); handleMarkPaid(record.id); }}
                            className="text-xs font-black text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg border border-emerald-200 transition-colors whitespace-nowrap">
                            Mark Paid
                          </button>
                        )}
                        {record.status === 'Paid' && (
                          <span className="text-[10px] text-slate-400 font-mono">{record.paidDate}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Payslip Detail Panel */}
        <div className="lg:col-span-1">
          {selectedRecord ? (
            <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden sticky top-24">
              {/* Payslip Header */}
              <div className="bg-slate-900 text-white p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Payslip</div>
                    <h3 className="text-lg font-black">{selectedRecord.employeeName}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">{selectedRecord.role} · {selectedRecord.department}</p>
                  </div>
                  <button onClick={() => setSelectedRecord(null)} className="p-1.5 hover:bg-slate-700 rounded-lg transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs font-black text-slate-300">{MONTH_LABELS[selectedRecord.month]}</span>
                  <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-full border flex items-center gap-1 ${statusBadge(selectedRecord.status)}`}>
                    {statusIcon(selectedRecord.status)} {selectedRecord.status}
                  </span>
                </div>
              </div>

              <div className="p-5 space-y-4">
                {/* Earnings */}
                <div>
                  <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Earnings</h4>
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 font-semibold">Basic Salary</span>
                      <span className="font-black text-slate-900">{USD(selectedRecord.basicSalary)}</span>
                    </div>
                    {selectedRecord.allowances.map(a => (
                      <div key={a.name} className="flex justify-between text-sm">
                        <span className="text-slate-500 font-semibold">{a.name}</span>
                        <span className="font-black text-emerald-700">+{USD(a.amount)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between text-sm border-t border-slate-200 pt-1.5 mt-1.5">
                      <span className="font-black text-slate-900">Gross Pay</span>
                      <span className="font-black text-slate-900">{USD(selectedRecord.grossPay)}</span>
                    </div>
                  </div>
                </div>

                {/* Deductions */}
                <div>
                  <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Deductions</h4>
                  <div className="space-y-1.5">
                    {selectedRecord.deductions.map(d => (
                      <div key={d.name} className="flex justify-between text-sm">
                        <span className="text-slate-500 font-semibold">{d.name}</span>
                        <span className="font-black text-red-600">-{USD(d.amount)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between text-sm border-t border-slate-200 pt-1.5 mt-1.5">
                      <span className="font-black text-slate-900">Total Deductions</span>
                      <span className="font-black text-red-600">-{USD(selectedRecord.deductions.reduce((s, d) => s + d.amount, 0))}</span>
                    </div>
                  </div>
                </div>

                {/* Net Pay */}
                <div className="bg-emerald-50 border-2 border-emerald-200 rounded-xl p-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-black text-emerald-900">NET PAY</span>
                    <span className="text-xl font-black text-emerald-700">{USD(selectedRecord.netPay)}</span>
                  </div>
                  <div className="text-[10px] text-emerald-600 font-semibold mt-1">
                    via {selectedRecord.paymentMethod}
                    {selectedRecord.mpesaNumber && ` · ${selectedRecord.mpesaNumber}`}
                  </div>
                </div>

                {/* Actions */}
                <div className="space-y-2">
                  {canEdit && selectedRecord.status !== 'Paid' && (
                    <button onClick={() => handleMarkPaid(selectedRecord.id)}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-900 flex items-center justify-center gap-2 shadow-[3px_3px_0px_#0f172a] transition-all">
                      <CheckCircle className="w-4 h-4" /> Mark as Paid
                    </button>
                  )}
                  <button className="w-full bg-white hover:bg-slate-50 text-slate-700 font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-200 flex items-center justify-center gap-2 transition-all">
                    <Printer className="w-4 h-4" /> Print Payslip
                  </button>
                  <button className="w-full bg-white hover:bg-slate-50 text-slate-700 font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-200 flex items-center justify-center gap-2 transition-all">
                    <Download className="w-4 h-4" /> Download PDF
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white border-2 border-dashed border-slate-300 rounded-2xl p-10 text-center space-y-3 sticky top-24">
              <Coins className="w-12 h-12 mx-auto text-slate-300" />
              <p className="text-sm font-black text-slate-500">Select an employee</p>
              <p className="text-xs text-slate-400">Click any row to view their payslip details</p>
            </div>
          )}
        </div>
      </div>

      {/* Payroll Summary Footer */}
      <div className="bg-slate-900 text-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-black">{MONTH_LABELS[selectedMonth]} Payroll Summary</h3>
            <p className="text-sm text-slate-400 mt-1">{records.length} employees · {paidCount} paid · {pendingCount} pending</p>
          </div>
          <div className="grid grid-cols-3 gap-6 text-center">
            <div>
              <div className="text-xl font-black text-emerald-400">{USD(totalGross)}</div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider font-black mt-0.5">Gross Payroll</div>
            </div>
            <div>
              <div className="text-xl font-black text-red-400">{USD(totalDeductions)}</div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider font-black mt-0.5">Deductions</div>
            </div>
            <div>
              <div className="text-xl font-black text-white">{USD(totalNet)}</div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider font-black mt-0.5">Net Payroll</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
