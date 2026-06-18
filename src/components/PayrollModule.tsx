import React, { useState, useRef } from 'react';
import { UserAccount } from '../types';
import {
  Coins, Download, Search, CheckCircle, Clock, AlertCircle,
  TrendingUp, Users, FileText, X, Printer, Eye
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
  paymentMethod: 'Direct Deposit' | 'Bank Transfer' | 'Check' | 'Cash';
  bankAccount?: string;
}

// ── Helpers ────────────────────────────────────────────────────────────────
const ZMW = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const MONTHS = [
  '2026-06', '2026-05', '2026-04', '2026-03', '2026-02', '2026-01',
  '2025-12', '2025-11', '2025-10'
];

const MONTH_LABELS: Record<string, string> = {
  '2026-06': 'June 2026',     '2026-05': 'May 2026',
  '2026-04': 'April 2026',    '2026-03': 'March 2026',
  '2026-02': 'February 2026', '2026-01': 'January 2026',
  '2025-12': 'December 2025', '2025-11': 'November 2025', '2025-10': 'October 2025'
};

function buildPayroll(accounts: UserAccount[], month: string): PayrollRecord[] {
  // Deduplicate by employeeId — only one payroll record per person per month
  const seen = new Set<string>();

  return accounts
    .filter(a => {
      if (!a.employeeProfile) return false;
      if (seen.has(a.id)) return false;
      seen.add(a.id);
      return true;
    })
    .map(a => {
      const ep = a.employeeProfile!;
      const basic = Math.max(0, Number(ep.salary) || 0);

      // ── Zimbabwe statutory allowances ─────────────────────────────────
      const allowances = [
        { name: 'Housing Allowance',    amount: Math.round(basic * 0.15) },
        { name: 'Transport Allowance',  amount: Math.round(basic * 0.05) },
        { name: 'Medical Allowance',    amount: Math.round(basic * 0.03) },
      ];
      const gross = basic + allowances.reduce((s, x) => s + x.amount, 0);

      // ── Zimbabwe Statutory Deductions (USD) ───────────────────────────
      // PAYE — Zimbabwe Revenue Authority (ZIMRA) brackets (USD/month)
      let paye = 0;
      if (gross > 3000)       paye = Math.round((gross - 3000) * 0.40 + 665);
      else if (gross > 1500)  paye = Math.round((gross - 1500) * 0.30 + 215);
      else if (gross > 700)   paye = Math.round((gross -  700) * 0.20 +  55);
      else if (gross > 300)   paye = Math.round((gross -  300) * 0.10 +  15);
      else if (gross > 100)   paye = Math.round((gross -  100) * 0.10);
      // else paye = 0 (below tax threshold)

      // AIDS Levy — 3% of PAYE
      const aidsLevy = Math.round(paye * 0.03);

      // NSSA (National Social Security Authority) — 4.5% of gross, capped at $6.30/month
      const nssa = Math.min(Math.round(gross * 0.045 * 100) / 100, 6.30);

      // ZIMDEF (Zimbabwe Manpower Development Fund) — 1% of basic
      const zimdef = Math.round(basic * 0.01 * 100) / 100;

      const deductions = [
        { name: 'PAYE Tax',   amount: Math.round(paye   * 100) / 100 },
        { name: 'AIDS Levy',  amount: Math.round(aidsLevy * 100) / 100 },
        { name: 'NSSA',       amount: Math.round(nssa   * 100) / 100 },
        { name: 'ZIMDEF',     amount: Math.round(zimdef  * 100) / 100 },
      ];

      const totalDed = deductions.reduce((s, x) => s + x.amount, 0);

      return {
        id:             `pr_${a.id}_${month}`,
        employeeId:     a.id,
        employeeName:   a.name,
        role:           a.role,
        department:     ep.department,
        month,
        basicSalary:    basic,
        allowances,
        deductions,
        grossPay:       gross,
        netPay:         Math.round((gross - totalDed) * 100) / 100,
        status:         month < '2026-05' ? 'Paid'
                      : month === '2026-05' ? 'Processed'
                      : 'Pending',
        paidDate:       month < '2026-05' ? `${month}-28` : undefined,
        paymentMethod:  'Bank Transfer',
      } as PayrollRecord;
    });
}

// ── Payslip generator — opens a print-ready HTML page ─────────────────────
function generatePayslipHtml(record: PayrollRecord): string {
  const totalDeductions = record.deductions.reduce((s, d) => s + d.amount, 0);
  const totalAllowances = record.allowances.reduce((s, a) => s + a.amount, 0);

  const rows = (items: { name: string; amount: number }[], color: string) =>
    items.map(i => `
      <tr>
        <td style="padding:6px 12px;font-size:12px;color:#475569;">${i.name}</td>
        <td style="padding:6px 12px;font-size:12px;font-weight:700;color:${color};text-align:right;">${ZMW(i.amount)}</td>
      </tr>`).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>Payslip — ${record.employeeName} — ${MONTH_LABELS[record.month] ?? record.month}</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:'Segoe UI',Arial,sans-serif;background:#f8fafc;color:#1e293b;padding:32px}
    .page{max-width:680px;margin:0 auto;background:#fff;border:2px solid #0f172a;border-radius:16px;overflow:hidden;box-shadow:4px 4px 0 #0f172a}
    .header{background:#0f172a;color:#fff;padding:28px 32px}
    .header-top{display:flex;justify-content:space-between;align-items:flex-start}
    .school-name{font-size:20px;font-weight:900;letter-spacing:0.05em}
    .school-sub{font-size:11px;color:#94a3b8;margin-top:2px;font-weight:600}
    .payslip-badge{background:#6366f1;color:#fff;font-size:10px;font-weight:900;padding:4px 12px;border-radius:999px;letter-spacing:0.1em;text-transform:uppercase;border:1px solid #818cf8}
    .emp-row{display:flex;justify-content:space-between;align-items:flex-end;margin-top:20px;padding-top:20px;border-top:1px solid #334155}
    .emp-name{font-size:18px;font-weight:900}
    .emp-meta{font-size:11px;color:#94a3b8;margin-top:3px}
    .month-badge{font-size:13px;font-weight:900;color:#a5b4fc}
    .status-badge{display:inline-flex;align-items:center;gap:4px;font-size:10px;font-weight:900;padding:3px 10px;border-radius:999px;text-transform:uppercase;letter-spacing:0.08em;margin-top:4px}
    .paid{background:#d1fae5;color:#065f46;border:1px solid #6ee7b7}
    .body{padding:28px 32px;display:grid;grid-template-columns:1fr 1fr;gap:24px}
    .section-title{font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.12em;color:#64748b;margin-bottom:10px;padding-bottom:6px;border-bottom:2px solid #e2e8f0}
    table{width:100%;border-collapse:collapse}
    .total-row td{font-weight:900;border-top:2px solid #e2e8f0;padding-top:8px}
    .net-box{grid-column:1/-1;background:#f0fdf4;border:2px solid #16a34a;border-radius:12px;padding:20px;display:flex;justify-content:space-between;align-items:center}
    .net-label{font-size:14px;font-weight:900;color:#14532d;text-transform:uppercase;letter-spacing:0.08em}
    .net-amount{font-size:28px;font-weight:900;color:#16a34a}
    .net-sub{font-size:11px;color:#4ade80;margin-top:2px}
    .statutory-note{grid-column:1/-1;font-size:10px;color:#64748b;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px 14px;line-height:1.6}
    .footer{background:#f8fafc;border-top:2px solid #e2e8f0;padding:16px 32px;display:flex;justify-content:space-between;align-items:center}
    .footer-note{font-size:10px;color:#94a3b8;font-weight:600}
    .sig-line{border-top:2px solid #94a3b8;padding-top:6px;font-size:10px;color:#64748b;font-weight:700;text-align:center;width:160px}
    @media print{body{padding:0;background:#fff}.page{box-shadow:none;border-radius:0;border:none}button{display:none}}
  </style>
</head>
<body>
  <div class="page">
    <div class="header">
      <div class="header-top">
        <div>
          <div class="school-name">MwanaLearn School</div>
          <div class="school-sub">Human Resources · Payroll Department</div>
        </div>
        <div class="payslip-badge">Pay Slip</div>
      </div>
      <div class="emp-row">
        <div>
          <div class="emp-name">${record.employeeName}</div>
          <div class="emp-meta">${record.role} &nbsp;·&nbsp; ${record.department} &nbsp;·&nbsp; ID: ${record.employeeId}</div>
          <span class="status-badge paid">✓ Paid</span>
        </div>
        <div style="text-align:right">
          <div class="month-badge">${MONTH_LABELS[record.month] ?? record.month}</div>
          <div style="font-size:11px;color:#94a3b8;margin-top:4px">Paid: ${record.paidDate ?? new Date().toISOString().slice(0,10)}</div>
          <div style="font-size:11px;color:#94a3b8;">Method: ${record.paymentMethod}</div>
        </div>
      </div>
    </div>

    <div class="body">
      <!-- Earnings -->
      <div>
        <div class="section-title">Earnings</div>
        <table>
          <tr>
            <td style="padding:6px 12px;font-size:12px;color:#475569;">Basic Salary</td>
            <td style="padding:6px 12px;font-size:12px;font-weight:700;text-align:right;">${ZMW(record.basicSalary)}</td>
          </tr>
          ${rows(record.allowances, '#16a34a')}
          <tr class="total-row">
            <td style="padding:6px 12px;font-size:12px;font-weight:900;">Gross Pay</td>
            <td style="padding:6px 12px;font-size:12px;font-weight:900;text-align:right;">${ZMW(record.grossPay)}</td>
          </tr>
        </table>
      </div>
      <!-- Deductions -->
      <div>
        <div class="section-title">Deductions</div>
        <table>
          ${rows(record.deductions, '#dc2626')}
          <tr class="total-row">
            <td style="padding:6px 12px;font-size:12px;font-weight:900;">Total Deductions</td>
            <td style="padding:6px 12px;font-size:12px;font-weight:900;color:#dc2626;text-align:right;">-${ZMW(totalDeductions)}</td>
          </tr>
        </table>
      </div>
      <!-- Net Pay -->
      <div class="net-box">
        <div>
          <div class="net-label">Net Pay</div>
          <div class="net-sub">Take-home &middot; ${record.paymentMethod}</div>
        </div>
        <div class="net-amount">${ZMW(record.netPay)}</div>
      </div>
      <!-- Statutory note -->
      <div class="statutory-note">
        <strong>Zimbabwe Statutory Deductions:</strong> PAYE computed per ZIMRA USD tax tables &nbsp;|&nbsp; 
        AIDS Levy = 3% of PAYE &nbsp;|&nbsp; 
        NSSA = 4.5% of gross (max $6.30) &nbsp;|&nbsp; 
        ZIMDEF = 1% of basic salary &nbsp;&mdash;&nbsp; 
        All figures in United States Dollars (USD).
      </div>
    </div>

    <div class="footer">
      <div class="footer-note">This is a computer-generated payslip and requires no signature.</div>
      <div class="sig-line">Authorised Signatory</div>
    </div>
  </div>

  <div style="text-align:center;margin-top:24px">
    <button onclick="window.print()" style="background:#4f46e5;color:#fff;border:none;padding:12px 32px;font-size:14px;font-weight:900;border-radius:10px;cursor:pointer;letter-spacing:0.05em;margin-right:8px">
      🖨️ Print Payslip
    </button>
    <button onclick="window.close()" style="background:#e2e8f0;color:#334155;border:none;padding:12px 24px;font-size:14px;font-weight:900;border-radius:10px;cursor:pointer;letter-spacing:0.05em">
      Close
    </button>
  </div>
</body>
</html>`;
}

function openPayslip(record: PayrollRecord) {
  const html = generatePayslipHtml(record);
  const win = window.open('', '_blank', 'width=760,height=900,scrollbars=yes');
  if (win) {
    win.document.write(html);
    win.document.close();
  }
}

// ── Component ──────────────────────────────────────────────────────────────
interface Props { accounts: UserAccount[]; currentUserRole: string; }

export default function PayrollModule({ accounts, currentUserRole }: Props) {
  const [selectedMonth, setSelectedMonth]   = useState('2026-06');
  const [searchQuery, setSearchQuery]       = useState('');
  const [selectedRecord, setSelectedRecord] = useState<PayrollRecord | null>(null);
  const [records, setRecords]               = useState<PayrollRecord[]>(() => buildPayroll(accounts, '2026-06'));
  const [isProcessingAll, setIsProcessingAll] = useState(false);
  const [justPaid, setJustPaid]             = useState<string | null>(null); // track newly-paid for animation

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

  const totalGross      = records.reduce((s, r) => s + r.grossPay, 0);
  const totalNet        = records.reduce((s, r) => s + r.netPay, 0);
  const totalDeductions = records.reduce((s, r) => s + r.deductions.reduce((d, x) => d + x.amount, 0), 0);
  const paidCount       = records.filter(r => r.status === 'Paid').length;
  const pendingCount    = records.filter(r => r.status === 'Pending').length;

  const handleProcessAll = () => {
    if (!canEdit) return;
    setIsProcessingAll(true);
    setTimeout(() => {
      setRecords(prev => prev.map(r => r.status === 'Pending' ? { ...r, status: 'Processed' } : r));
      setIsProcessingAll(false);
    }, 1500);
  };

  const handleMarkPaid = (id: string, openSlip = false) => {
    const paidDate = new Date().toISOString().slice(0, 10);
    const updatedRecord = records.find(r => r.id === id);
    if (!updatedRecord) return;

    const paid = { ...updatedRecord, status: 'Paid' as const, paidDate };
    setRecords(prev => prev.map(r => r.id === id ? paid : r));
    if (selectedRecord?.id === id) setSelectedRecord(paid);
    setJustPaid(id);
    setTimeout(() => setJustPaid(null), 3000);

    // Persist to DB
    fetch('/api/payroll-records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: paid.id, employeeId: paid.employeeId, employeeName: paid.employeeName,
        period: paid.month, amount: paid.netPay, paymentDate: paidDate,
        status: 'Paid', method: paid.paymentMethod,
        notes: paid.bankAccount ? `Account: ${paid.bankAccount}` : '',
      }),
    }).catch(err => console.error('PayrollRecord save error:', err));

    // Auto-open payslip after payment
    if (openSlip) {
      setTimeout(() => openPayslip(paid), 300);
    }
  };

  const statusBadge = (status: PayrollRecord['status']) => {
    if (status === 'Paid')      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (status === 'Processed') return 'bg-blue-50 text-blue-700 border-blue-200';
    return 'bg-amber-50 text-amber-700 border-amber-200';
  };

  const statusIcon = (status: PayrollRecord['status']) => {
    if (status === 'Paid')      return <CheckCircle className="w-3 h-3" />;
    if (status === 'Processed') return <Clock className="w-3 h-3" />;
    return <AlertCircle className="w-3 h-3" />;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-slate-900">Payroll Management</h2>
          <p className="text-slate-500 mt-1">Process salaries, allowances, deductions &amp; payslips</p>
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
          { label: 'Total Gross Pay',  value: ZMW(totalGross),      color: 'bg-indigo-50 text-indigo-700 border-indigo-200',   icon: TrendingUp },
          { label: 'Total Net Pay',    value: ZMW(totalNet),        color: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: Coins },
          { label: 'Total Deductions', value: ZMW(totalDeductions), color: 'bg-red-50 text-red-700 border-red-200',             icon: FileText },
          { label: 'Employees',        value: `${paidCount} paid / ${pendingCount} pending`, color: 'bg-purple-50 text-purple-700 border-purple-200', icon: Users },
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
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search employee, department, role..."
              className="w-full pl-10 pr-4 py-3 border-2 border-slate-200 rounded-xl text-sm focus:border-indigo-500 focus:outline-none" />
          </div>

          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px]">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    {['Employee', 'Department', 'Gross Pay', 'Net Pay', 'Status', 'Actions'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-[10px] font-black uppercase tracking-widest">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.length === 0 ? (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-400 font-semibold">No employees found</td></tr>
                  ) : filtered.map(record => (
                    <tr key={record.id}
                      onClick={() => setSelectedRecord(record)}
                      className={`hover:bg-slate-50 transition-colors cursor-pointer ${
                        selectedRecord?.id === record.id ? 'bg-indigo-50/50' : ''
                      } ${justPaid === record.id ? 'bg-emerald-50' : ''}`}>
                      <td className="px-4 py-3">
                        <div className="text-sm font-black text-slate-900">{record.employeeName}</div>
                        <div className="text-[10px] text-slate-400 font-semibold">{record.role}</div>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-600">{record.department}</td>
                      <td className="px-4 py-3 text-sm font-black text-slate-700">{ZMW(record.grossPay)}</td>
                      <td className="px-4 py-3 text-sm font-black text-emerald-700">{ZMW(record.netPay)}</td>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-full border flex items-center gap-1 w-fit ${statusBadge(record.status)}`}>
                          {statusIcon(record.status)} {record.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          {canEdit && record.status !== 'Paid' && (
                            <button onClick={e => { e.stopPropagation(); handleMarkPaid(record.id, true); }}
                              className="text-[11px] font-black text-white bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1.5 rounded-lg border border-emerald-700 transition-colors whitespace-nowrap flex items-center gap-1">
                              <CheckCircle className="w-3 h-3" /> Pay &amp; Slip
                            </button>
                          )}
                          {record.status === 'Paid' && (
                            <button onClick={e => { e.stopPropagation(); openPayslip(record); }}
                              className="text-[11px] font-black text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1.5 rounded-lg border border-indigo-200 transition-colors whitespace-nowrap flex items-center gap-1">
                              <Eye className="w-3 h-3" /> View Slip
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Detail Panel */}
        <div className="lg:col-span-1">
          {selectedRecord ? (
            <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden sticky top-24">
              <div className="bg-slate-900 text-white p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Payslip Preview</div>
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
                      <span className="font-black text-slate-900">{ZMW(selectedRecord.basicSalary)}</span>
                    </div>
                    {selectedRecord.allowances.map(a => (
                      <div key={a.name} className="flex justify-between text-sm">
                        <span className="text-slate-500 font-semibold">{a.name}</span>
                        <span className="font-black text-emerald-700">+{ZMW(a.amount)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between text-sm border-t border-slate-200 pt-1.5 mt-1.5">
                      <span className="font-black text-slate-900">Gross Pay</span>
                      <span className="font-black text-slate-900">{ZMW(selectedRecord.grossPay)}</span>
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
                        <span className="font-black text-red-600">-{ZMW(d.amount)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between text-sm border-t border-slate-200 pt-1.5 mt-1.5">
                      <span className="font-black text-slate-900">Total Deductions</span>
                      <span className="font-black text-red-600">-{ZMW(selectedRecord.deductions.reduce((s, d) => s + d.amount, 0))}</span>
                    </div>
                  </div>
                </div>
                {/* Net Pay */}
                <div className="bg-emerald-50 border-2 border-emerald-200 rounded-xl p-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-black text-emerald-900">NET PAY</span>
                    <span className="text-xl font-black text-emerald-700">{ZMW(selectedRecord.netPay)}</span>
                  </div>
                  <div className="text-[10px] text-emerald-600 font-semibold mt-1">
                    via {selectedRecord.paymentMethod}
                    {selectedRecord.paidDate && ` · ${selectedRecord.paidDate}`}
                  </div>
                </div>
                {/* Actions */}
                <div className="space-y-2">
                  {canEdit && selectedRecord.status !== 'Paid' && (
                    <button onClick={() => handleMarkPaid(selectedRecord.id, true)}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-900 flex items-center justify-center gap-2 shadow-[3px_3px_0px_#0f172a] transition-all">
                      <CheckCircle className="w-4 h-4" /> Mark Paid &amp; Generate Payslip
                    </button>
                  )}
                  {selectedRecord.status === 'Paid' && (
                    <button onClick={() => openPayslip(selectedRecord)}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-900 flex items-center justify-center gap-2 shadow-[3px_3px_0px_#0f172a] transition-all">
                      <Eye className="w-4 h-4" /> View / Print Payslip
                    </button>
                  )}
                  <button onClick={() => openPayslip(selectedRecord)}
                    className="w-full bg-white hover:bg-slate-50 text-slate-700 font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-200 flex items-center justify-center gap-2 transition-all">
                    <Printer className="w-4 h-4" /> Print Payslip
                  </button>
                  <button onClick={() => openPayslip(selectedRecord)}
                    className="w-full bg-white hover:bg-slate-50 text-slate-700 font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-200 flex items-center justify-center gap-2 transition-all">
                    <Download className="w-4 h-4" /> Download / Save PDF
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white border-2 border-dashed border-slate-300 rounded-2xl p-10 text-center space-y-3 sticky top-24">
              <Coins className="w-12 h-12 mx-auto text-slate-300" />
              <p className="text-sm font-black text-slate-500">Select an employee</p>
              <p className="text-xs text-slate-400">Click any row to view payslip details</p>
            </div>
          )}
        </div>
      </div>

      {/* Summary Footer */}
      <div className="bg-slate-900 text-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-black">{MONTH_LABELS[selectedMonth]} Payroll Summary</h3>
            <p className="text-sm text-slate-400 mt-1">{records.length} employees · {paidCount} paid · {pendingCount} pending</p>
          </div>
          <div className="grid grid-cols-3 gap-6 text-center">
            <div>
              <div className="text-xl font-black text-emerald-400">{ZMW(totalGross)}</div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider font-black mt-0.5">Gross Payroll</div>
            </div>
            <div>
              <div className="text-xl font-black text-red-400">{ZMW(totalDeductions)}</div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider font-black mt-0.5">Deductions</div>
            </div>
            <div>
              <div className="text-xl font-black text-white">{ZMW(totalNet)}</div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider font-black mt-0.5">Net Payroll</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
