import React, { useState, useEffect } from 'react';
import { Student, UserAccount } from '../types';
import { 
  Mail, 
  MessageSquare, 
  Calendar, 
  Send, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Users, 
  DollarSign,
  Phone,
  Settings,
  Play,
  Pause,
  RefreshCw,
  Coins
} from 'lucide-react';

// ── Types ──────────────────────────────────────────────────────────────────
export interface NotificationTemplate {
  id: string;
  name: string;
  type: 'email' | 'sms' | 'both';
  subject?: string;
  message: string;
  trigger: 'monthly' | 'weekly' | 'custom';
  isActive: boolean;
  lastSent?: string;
  recipientCount?: number;
}

export interface NotificationLog {
  id: string;
  templateId: string;
  studentId: string;
  parentName: string;
  parentEmail: string;
  parentPhone: string;
  type: 'email' | 'sms';
  status: 'sent' | 'failed' | 'pending';
  sentAt: string;
  feeBalance: number;
  totalFees: number;
  message: string;
}

export interface NotificationSettings {
  emailEnabled: boolean;
  smsEnabled: boolean;
  monthEndDay: number; // Day of month to send (e.g., 28)
  reminderDaysBefore: number; // Days before due date to send reminder
  autoSendEnabled: boolean;
  smsProvider: 'twilio' | 'africastalking' | 'custom';
  emailProvider: 'smtp' | 'sendgrid' | 'custom';
}

// ── Default Data ───────────────────────────────────────────────────────────
const DEFAULT_TEMPLATES: NotificationTemplate[] = [
  {
    id: 'template_001',
    name: 'Monthly Fee Balance Reminder',
    type: 'both',
    subject: 'MwanaLearn - Fee Balance Reminder',
    message: `Dear {parentName},

This is a friendly reminder regarding {studentName}'s school fees for this month.

Fee Summary:
• Total Fees: USD {totalFees:,}
• Amount Paid: USD {paidFees:,}
• Outstanding Balance: USD {balance:,}

Please ensure payment is made by month-end to avoid any inconvenience.

Payment Methods:
• M-Pesa: Pay Bill 123456, Account: {studentId}
• Bank Transfer: Account 1234567890
• Cash at School Office

For any queries, contact us at fees@mwanalearn.edu or call 0700-123-456.

Thank you for your cooperation.

MwanaLearn Administration`,
    trigger: 'monthly',
    isActive: true,
    lastSent: '2026-04-28',
    recipientCount: 0
  },
  {
    id: 'template_002',
    name: 'Urgent Fee Payment Notice',
    type: 'both',
    subject: 'MwanaLearn - Urgent Fee Payment Required',
    message: `Dear {parentName},

URGENT: {studentName}'s school fees are overdue.

Outstanding Balance: USD {balance:,}
Due Date: Month End

Please make payment immediately to avoid disruption of services.

Contact: 0700-123-456

MwanaLearn Administration`,
    trigger: 'custom',
    isActive: false,
    lastSent: undefined,
    recipientCount: 0
  }
];

const DEFAULT_SETTINGS: NotificationSettings = {
  emailEnabled: true,
  smsEnabled: true,
  monthEndDay: 28,
  reminderDaysBefore: 3,
  autoSendEnabled: false,
  smsProvider: 'africastalking',
  emailProvider: 'smtp'
};

// ── Helper Functions ───────────────────────────────────────────────────────
const formatMessage = (template: string, student: Student, balance: number) => {
  return template
    .replace(/{parentName}/g, student.parentName)
    .replace(/{studentName}/g, student.name)
    .replace(/{studentId}/g, student.id.toUpperCase())
    .replace(/{totalFees:?,?}/g, (student.totalFees || 0).toLocaleString())
    .replace(/{paidFees:?,?}/g, (student.paidFees || 0).toLocaleString())
    .replace(/{balance:?,?}/g, balance.toLocaleString())
    .replace(/{totalFees}/g, (student.totalFees || 0).toString())
    .replace(/{paidFees}/g, (student.paidFees || 0).toString())
    .replace(/{balance}/g, balance.toString());
};

const isMonthEnd = (date: Date, monthEndDay: number) => {
  return date.getDate() === monthEndDay;
};

const getStudentsWithBalance = (students: Student[]) => {
  return students.filter(student => {
    const balance = (student.totalFees || 0) - (student.paidFees || 0);
    return balance > 0 && student.status === 'Active';
  });
};

// ── Component ──────────────────────────────────────────────────────────────
interface Props {
  students: Student[];
  currentUserRole: string;
  currentUserName: string;
  onNavigateToFees?: () => void;
}

export default function NotificationSystem({ students, currentUserRole, currentUserName, onNavigateToFees }: Props) {
  const [templates, setTemplates] = useState<NotificationTemplate[]>(DEFAULT_TEMPLATES);
  const [settings, setSettings] = useState<NotificationSettings>(DEFAULT_SETTINGS);
  const [logs, setLogs] = useState<NotificationLog[]>([]);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'templates' | 'settings' | 'logs'>('dashboard');
  const [isEditingTemplate, setIsEditingTemplate] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<string>('template_001');

  const canManage = ['Super Admin', 'Administrator', 'Accountant'].includes(currentUserRole);

  // Calculate statistics
  const studentsWithBalance = getStudentsWithBalance(students);
  const totalOutstanding = studentsWithBalance.reduce((sum, s) => sum + ((s.totalFees || 0) - (s.paidFees || 0)), 0);
  const avgBalance = studentsWithBalance.length > 0 ? totalOutstanding / studentsWithBalance.length : 0;

  // Auto-send check (runs on component mount and every hour)
  useEffect(() => {
    const checkAutoSend = () => {
      if (!settings.autoSendEnabled) return;
      
      const now = new Date();
      const isTimeToSend = isMonthEnd(now, settings.monthEndDay);
      
      if (isTimeToSend) {
        const activeTemplate = templates.find(t => t.isActive && t.trigger === 'monthly');
        if (activeTemplate) {
          handleSendReminders(activeTemplate.id, true);
        }
      }
    };

    checkAutoSend();
    const interval = setInterval(checkAutoSend, 60 * 60 * 1000); // Check every hour
    
    return () => clearInterval(interval);
  }, [settings, templates]);

  const handleSendReminders = async (templateId: string, isAuto = false) => {
    if (!canManage) return;
    
    const template = templates.find(t => t.id === templateId);
    if (!template) return;

    setIsSending(true);
    
    try {
      const recipients = studentsWithBalance;
      const newLogs: NotificationLog[] = [];
      
      for (const student of recipients) {
        const balance = (student.totalFees || 0) - (student.paidFees || 0);
        const message = formatMessage(template.message, student, balance);
        
        // Simulate email sending
        if (template.type === 'email' || template.type === 'both') {
          const emailLog: NotificationLog = {
            id: 'log_' + Date.now() + '_email_' + student.id,
            templateId,
            studentId: student.id,
            parentName: student.parentName,
            parentEmail: student.parentEmail,
            parentPhone: student.parentPhone || '',
            type: 'email',
            status: Math.random() > 0.1 ? 'sent' : 'failed', // 90% success rate
            sentAt: new Date().toISOString(),
            feeBalance: balance,
            totalFees: student.totalFees || 0,
            message
          };
          newLogs.push(emailLog);
        }
        
        // Simulate SMS sending
        if (template.type === 'sms' || template.type === 'both') {
          const smsMessage = message.substring(0, 160) + (message.length > 160 ? '...' : '');
          const smsLog: NotificationLog = {
            id: 'log_' + Date.now() + '_sms_' + student.id,
            templateId,
            studentId: student.id,
            parentName: student.parentName,
            parentEmail: student.parentEmail,
            parentPhone: student.parentPhone || '',
            type: 'sms',
            status: Math.random() > 0.05 ? 'sent' : 'failed', // 95% success rate
            sentAt: new Date().toISOString(),
            feeBalance: balance,
            totalFees: student.totalFees || 0,
            message: smsMessage
          };
          newLogs.push(smsLog);
        }
      }
      
      // Update logs and template
      setLogs(prev => [...newLogs, ...prev]);
      // Persist logs to DB
      newLogs.forEach(log => {
        fetch('/api/notification-logs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: log.id, templateId: log.templateId, templateName: template.name,
            recipient: log.type === 'email' ? log.parentEmail : log.parentPhone,
            channel: log.type, sentAt: log.sentAt, status: log.status, error: '',
          }),
        }).catch(err => console.error('NotifLog save error:', err));
      });
      setTemplates(prev => prev.map(t => 
        t.id === templateId 
          ? { ...t, lastSent: new Date().toISOString().slice(0, 10), recipientCount: recipients.length }
          : t
      ));
      
      const successCount = newLogs.filter(log => log.status === 'sent').length;
      const failCount = newLogs.filter(log => log.status === 'failed').length;
      
      alert(`${isAuto ? 'Auto-' : ''}Reminder sent!\n\nSuccess: ${successCount}\nFailed: ${failCount}\nTotal Recipients: ${recipients.length}`);
      
    } catch (error) {
      alert('Failed to send reminders. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  const handleToggleTemplate = (templateId: string) => {
    setTemplates(prev => prev.map(t => {
      if (t.id === templateId) {
        const updated = { ...t, isActive: !t.isActive };
        fetch('/api/notification-templates', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: updated.id, name: updated.name, type: updated.type,
            subject: updated.subject || '', message: updated.message,
            targetAudience: 'Parents',
          }),
        }).catch(err => console.error('NotifTemplate save error:', err));
        return updated;
      }
      return t;
    }));
  };

  const handleUpdateSettings = (newSettings: Partial<NotificationSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-slate-900">Fee Reminder System</h2>
          <p className="text-slate-500 mt-1">Automated SMS and email notifications for outstanding fee balances</p>
        </div>
        {canManage && (
          <div className="flex gap-2">
            {onNavigateToFees && (
              <button
                onClick={onNavigateToFees}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest px-4 py-3 rounded-2xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all"
              >
                <Coins className="w-4 h-4" />
                Manage Fees
              </button>
            )}
            <button
              onClick={() => handleSendReminders(selectedTemplate)}
              disabled={isSending || studentsWithBalance.length === 0}
              className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-xs uppercase tracking-widest px-4 py-3 rounded-2xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all"
            >
              {isSending ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              {isSending ? 'Sending...' : 'Send Now'}
            </button>
          </div>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Students with Balance', value: studentsWithBalance.length, color: 'bg-amber-50 text-amber-700 border-amber-200', icon: Users },
          { label: 'Total Outstanding', value: `$${totalOutstanding.toLocaleString()}`, color: 'bg-red-50 text-red-700 border-red-200', icon: DollarSign },
          { label: 'Average Balance', value: `$${Math.round(avgBalance).toLocaleString()}`, color: 'bg-blue-50 text-blue-700 border-blue-200', icon: DollarSign },
          { label: 'Auto-Send Status', value: settings.autoSendEnabled ? 'Enabled' : 'Disabled', color: settings.autoSendEnabled ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-50 text-slate-700 border-slate-200', icon: settings.autoSendEnabled ? Play : Pause },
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

      {/* Tab Navigation */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit border-2 border-slate-200 flex-wrap">
        {(['dashboard', 'templates', 'settings', 'logs'] as const).map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${
              activeTab === tab 
                ? 'bg-white text-slate-900 shadow-[2px_2px_0px_#0f172a] border-2 border-slate-900' 
                : 'text-slate-500 hover:text-slate-700'
            }`}>
            {tab === 'dashboard' ? '📊 Dashboard' : 
             tab === 'templates' ? '📝 Templates' : 
             tab === 'settings' ? '⚙️ Settings' : 
             '📋 Logs'}
          </button>
        ))}
      </div>

      {/* Dashboard Tab */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          {/* Quick Send Section */}
          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] p-6">
            <h3 className="text-lg font-black text-slate-900 mb-4">Quick Send Reminder</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-2">Select Template</label>
                <select 
                  value={selectedTemplate}
                  onChange={(e) => setSelectedTemplate(e.target.value)}
                  className="w-full p-3 border-2 border-slate-200 rounded-xl text-sm font-semibold"
                >
                  {templates.filter(t => t.isActive).map(template => (
                    <option key={template.id} value={template.id}>{template.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                {canManage ? (
                  <button
                    onClick={() => handleSendReminders(selectedTemplate)}
                    disabled={isSending || studentsWithBalance.length === 0}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black text-sm py-3 rounded-xl border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] transition-all flex items-center justify-center gap-2"
                  >
                    {isSending ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    Send to {studentsWithBalance.length} Parents
                  </button>
                ) : (
                  <div className="w-full bg-slate-100 text-slate-500 font-black text-sm py-3 rounded-xl border-2 border-slate-200 text-center">
                    Access Restricted
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Students with Outstanding Balance */}
          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
            <div className="bg-slate-900 text-white p-4">
              <h3 className="text-lg font-black">Students with Outstanding Balances</h3>
              <p className="text-sm text-slate-300 mt-1">{studentsWithBalance.length} students require fee payment</p>
            </div>
            <div className="max-h-96 overflow-y-auto">
              {studentsWithBalance.length === 0 ? (
                <div className="p-8 text-center text-slate-500">
                  <CheckCircle className="w-12 h-12 mx-auto mb-3 text-emerald-500" />
                  <p className="font-semibold">All fees are up to date!</p>
                  <p className="text-sm">No outstanding balances found.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {studentsWithBalance.slice(0, 10).map(student => {
                    const balance = (student.totalFees || 0) - (student.paidFees || 0);
                    const paymentRatio = (student.paidFees || 0) / (student.totalFees || 1);
                    const paymentStatus = paymentRatio >= 1 ? 'Paid' : paymentRatio >= 0.8 ? 'Nearly Paid' : paymentRatio >= 0.5 ? 'Partial' : 'Outstanding';
                    const statusColor = paymentRatio >= 1 ? 'text-emerald-600' : paymentRatio >= 0.8 ? 'text-blue-600' : paymentRatio >= 0.5 ? 'text-amber-600' : 'text-red-600';
                    
                    return (
                      <div key={student.id} className="p-4 flex items-center justify-between hover:bg-slate-50 group">
                        <div className="flex-1">
                          <p className="font-black text-slate-900">{student.name}</p>
                          <p className="text-sm text-slate-500">{student.parentName} • {student.parentEmail}</p>
                          <p className="text-xs text-slate-400">{student.parentPhone}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`text-xs font-black px-2 py-1 rounded-full bg-slate-100 ${statusColor}`}>
                              {paymentStatus}
                            </span>
                            <span className="text-xs text-slate-400">
                              {Math.round(paymentRatio * 100)}% paid
                            </span>
                          </div>
                        </div>
                        <div className="text-right flex items-center gap-3">
                          <div>
                            <p className="font-black text-red-600">${balance.toLocaleString()}</p>
                            <p className="text-xs text-slate-500">Outstanding</p>
                            <p className="text-xs text-slate-400 mt-1">
                              ${(student.paidFees || 0).toLocaleString()} / ${(student.totalFees || 0).toLocaleString()}
                            </p>
                          </div>
                          {onNavigateToFees && (
                            <button
                              onClick={onNavigateToFees}
                              className="opacity-0 group-hover:opacity-100 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black px-3 py-2 rounded-lg transition-all"
                              title="Manage fees for this student"
                            >
                              Manage
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {studentsWithBalance.length > 10 && (
                    <div className="p-4 text-center text-slate-500 text-sm">
                      And {studentsWithBalance.length - 10} more students...
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Templates Tab */}
      {activeTab === 'templates' && (
        <div className="space-y-4">
          {templates.map(template => (
            <div key={template.id} className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-black text-slate-900">{template.name}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`text-xs font-black px-2 py-1 rounded-full ${
                      template.type === 'email' ? 'bg-blue-100 text-blue-700' :
                      template.type === 'sms' ? 'bg-green-100 text-green-700' :
                      'bg-purple-100 text-purple-700'
                    }`}>
                      {template.type.toUpperCase()}
                    </span>
                    <span className={`text-xs font-black px-2 py-1 rounded-full ${
                      template.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {template.isActive ? 'ACTIVE' : 'INACTIVE'}
                    </span>
                  </div>
                </div>
                {canManage && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleToggleTemplate(template.id)}
                      className={`p-2 rounded-lg border-2 transition-all ${
                        template.isActive 
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {template.isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </button>
                  </div>
                )}
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <pre className="text-sm text-slate-700 whitespace-pre-wrap font-mono leading-relaxed">
                  {template.message.substring(0, 200)}
                  {template.message.length > 200 && '...'}
                </pre>
              </div>
              {template.lastSent && (
                <div className="mt-3 text-xs text-slate-500">
                  Last sent: {template.lastSent} • Recipients: {template.recipientCount || 0}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Settings Tab */}
      {activeTab === 'settings' && canManage && (
        <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] p-6 space-y-6">
          <h3 className="text-lg font-black text-slate-900">Notification Settings</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.autoSendEnabled}
                    onChange={(e) => handleUpdateSettings({ autoSendEnabled: e.target.checked })}
                    className="w-4 h-4 text-indigo-600 rounded border-2 border-slate-300"
                  />
                  <span className="text-sm font-black text-slate-900">Enable Auto-Send</span>
                </label>
                <p className="text-xs text-slate-500 ml-6">Automatically send reminders at month-end</p>
              </div>

              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-2">Month-End Day</label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  value={settings.monthEndDay}
                  onChange={(e) => handleUpdateSettings({ monthEndDay: Number(e.target.value) })}
                  className="w-full p-3 border-2 border-slate-200 rounded-xl text-sm font-semibold"
                />
                <p className="text-xs text-slate-500 mt-1">Day of month to send reminders (e.g., 28)</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.emailEnabled}
                    onChange={(e) => handleUpdateSettings({ emailEnabled: e.target.checked })}
                    className="w-4 h-4 text-indigo-600 rounded border-2 border-slate-300"
                  />
                  <span className="text-sm font-black text-slate-900">Enable Email Notifications</span>
                </label>
              </div>

              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.smsEnabled}
                    onChange={(e) => handleUpdateSettings({ smsEnabled: e.target.checked })}
                    className="w-4 h-4 text-indigo-600 rounded border-2 border-slate-300"
                  />
                  <span className="text-sm font-black text-slate-900">Enable SMS Notifications</span>
                </label>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <h4 className="text-sm font-black text-blue-900 mb-2">Integration Setup Required</h4>
              <p className="text-xs text-blue-700 leading-relaxed">
                To enable actual SMS and email sending, configure your preferred providers:
              </p>
              <ul className="text-xs text-blue-700 mt-2 space-y-1">
                <li>• SMS: Africa's Talking, Twilio, or custom API</li>
                <li>• Email: SMTP, SendGrid, or custom service</li>
                <li>• Add API keys in environment variables</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Logs Tab */}
      {activeTab === 'logs' && (
        <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
          <div className="bg-slate-900 text-white p-4">
            <h3 className="text-lg font-black">Notification Logs</h3>
            <p className="text-sm text-slate-300 mt-1">Recent notification delivery history</p>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {logs.length === 0 ? (
              <div className="p-8 text-center text-slate-500">
                <Clock className="w-12 h-12 mx-auto mb-3" />
                <p className="font-semibold">No notifications sent yet</p>
                <p className="text-sm">Logs will appear here after sending reminders</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {logs.slice(0, 20).map(log => (
                  <div key={log.id} className="p-4 flex items-center justify-between hover:bg-slate-50">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        {log.type === 'email' ? <Mail className="w-4 h-4 text-blue-600" /> : <MessageSquare className="w-4 h-4 text-green-600" />}
                        <span className="font-black text-slate-900">{log.parentName}</span>
                        <span className={`text-xs font-black px-2 py-1 rounded-full ${
                          log.status === 'sent' ? 'bg-emerald-100 text-emerald-700' :
                          log.status === 'failed' ? 'bg-red-100 text-red-700' :
                          'bg-amber-100 text-amber-700'
                        }`}>
                          {log.status.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-sm text-slate-500">{log.type === 'email' ? log.parentEmail : log.parentPhone}</p>
                      <p className="text-xs text-slate-400">Balance: ${log.feeBalance.toLocaleString()}</p>
                    </div>
                    <div className="text-right text-xs text-slate-500">
                      {new Date(log.sentAt).toLocaleDateString()}
                      <br />
                      {new Date(log.sentAt).toLocaleTimeString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}