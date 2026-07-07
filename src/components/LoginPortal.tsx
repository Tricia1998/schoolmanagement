import React, { useState } from 'react';
import { UserAccount, Student } from '../types';
import {
  Shield, Key, Users, ArrowRight, GraduationCap, UserCheck, BookOpen,
  Mail, Lock, Check, Eye, EyeOff, Coins, Briefcase, UserPlus,
  CheckCircle2, Search, AlertTriangle, CheckCircle, Clock, Star,
  Zap, Crown, X,
} from 'lucide-react';

interface LoginPortalProps {
  accounts: UserAccount[];
  students: Student[];
  onLoginSuccess: (user: UserAccount) => void;
  onRegisterSuccess: (user: UserAccount) => void;
  dbConnected: boolean;
}

// ── Helpers ────────────────────────────────────────────────────────────────
function getSchoolOwnerAccount(acc: UserAccount, accounts: UserAccount[]) {
  if (acc.centralAccountId) {
    const school = accounts.find(a => a.id === acc.centralAccountId && a.role === 'School');
    if (school) return school;
  }

  if (acc.linkedStudentId) {
    const studentSubaccount = accounts.find(a => a.role === 'Student' && a.linkedStudentId === acc.linkedStudentId && a.centralAccountId);
    if (studentSubaccount?.centralAccountId) {
      return accounts.find(a => a.id === studentSubaccount.centralAccountId && a.role === 'School');
    }
  }

  return undefined;
}

function getSchoolSubscriptionExpiry(acc: UserAccount, accounts: UserAccount[]): string | undefined {
  const school = getSchoolOwnerAccount(acc, accounts);
  return school?.subscriptionExpiry;
}

function getEffectiveSubscriptionExpiry(acc: UserAccount, accounts: UserAccount[]): string | undefined {
  if (acc.accountType === 'demo' || acc.subscriptionPlan === 'demo') {
    return acc.subscriptionExpiry;
  }
  const schoolExpiry = getSchoolSubscriptionExpiry(acc, accounts);
  return schoolExpiry || acc.subscriptionExpiry;
}

function isAccountExpired(acc: UserAccount, accounts: UserAccount[]): boolean {
  const expiry = getEffectiveSubscriptionExpiry(acc, accounts);
  if (!expiry) return false;
  return expiry < new Date().toISOString().slice(0, 10);
}

function daysRemaining(acc: UserAccount, accounts: UserAccount[]): number | null {
  const expiry = getEffectiveSubscriptionExpiry(acc, accounts);
  if (!expiry) return null;
  return Math.max(0, Math.ceil(
    (new Date(expiry).getTime() - Date.now()) / 86_400_000
  ));
}

function planLabel(plan?: string) {
  switch (plan) {
    case 'demo':     return { text: 'Demo',     cls: 'bg-slate-100 text-slate-700 border-slate-300' };
    case 'basic':    return { text: 'Basic',    cls: 'bg-blue-100 text-blue-700 border-blue-300' };
    case 'standard': return { text: 'Standard', cls: 'bg-indigo-100 text-indigo-700 border-indigo-300' };
    case 'premium':  return { text: 'Premium',  cls: 'bg-amber-100 text-amber-700 border-amber-300' };
    default:         return null;
  }
}

function getDefaultSchoolCentralAccountId(accounts: UserAccount[]): string | undefined {
  const schoolAccount = accounts.find(a => a.role === 'School');
  if (schoolAccount?.id) return schoolAccount.id;
  const schoolAdmin = accounts.find(a => a.role === 'School Admin' && a.centralAccountId);
  return schoolAdmin?.centralAccountId;
}

const AVATAR_COLORS = [
  'bg-indigo-600 text-white ring-2 ring-indigo-300',
  'bg-emerald-600 text-white ring-2 ring-emerald-300',
  'bg-amber-600 text-white ring-2 ring-amber-300',
  'bg-rose-600 text-white ring-2 ring-rose-300',
  'bg-purple-600 text-white ring-2 ring-purple-300',
  'bg-teal-600 text-white ring-2 ring-teal-300',
];

export default function LoginPortal({ accounts, students, onLoginSuccess, onRegisterSuccess, dbConnected }: LoginPortalProps) {
  type Mode = 'login' | 'register-student' | 'register-parent' | 'reset-password';
  const [activeMode, setActiveMode] = useState<Mode>('login');
  const [errorMessage, setErrorMessage]   = useState<string | null>(null);

  // ── Login state ──────────────────────────────────────────────────────────
  const [emailInput, setEmailInput]       = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword]   = useState(false);
  const [isLoggingIn, setIsLoggingIn]     = useState(false);

  // ── Student registration state ───────────────────────────────────────────
  const [sRegName, setSRegName]           = useState('');
  const [sRegEmail, setSRegEmail]         = useState('');
  const [sRegPassword, setSRegPassword]   = useState('');
  const [sRegLinkedId, setSRegLinkedId]   = useState('');
  const [sRegSearch, setSRegSearch]       = useState('');
  const [sIsRegistering, setSIsRegistering] = useState(false);
  const [sRegSuccess, setSRegSuccess]     = useState<string | null>(null);

  // ── Parent registration state ────────────────────────────────────────────
  const [pRegName, setPRegName]           = useState('');
  const [pRegEmail, setPRegEmail]         = useState('');
  const [pRegPassword, setPRegPassword]   = useState('');
  const [pRegLinkedId, setPRegLinkedId]   = useState('');
  const [pRegSearch, setPRegSearch]       = useState('');
  const [pIsRegistering, setPIsRegistering] = useState(false);
  const [pRegSuccess, setPRegSuccess]     = useState<string | null>(null);

  // ── Password reset state ─────────────────────────────────────────────────
  const [resetEmail, setResetEmail]               = useState('');
  const [resetStep, setResetStep]                 = useState<1|2>(1);
  const [resetNewPass, setResetNewPass]           = useState('');
  const [resetConfirmPass, setResetConfirmPass]   = useState('');
  const [resetLoading, setResetLoading]           = useState(false);
  const [resetSuccess, setResetSuccess]           = useState<string | null>(null);

  const clearErrors = () => { setErrorMessage(null); };
  const switchMode  = (m: Mode) => { setActiveMode(m); clearErrors(); setSRegSuccess(null); setPRegSuccess(null); setResetSuccess(null); };

  // ── Login handler — tries user accounts first, then school registry ───────
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearErrors();
    if (!emailInput.trim())       { setErrorMessage('Please enter your email or school ID.'); return; }
    if (passwordInput.length < 6) { setErrorMessage('Password must be at least 6 characters.'); return; }
    setIsLoggingIn(true);

    const input = emailInput.trim().toLowerCase();

    // 1. Try user account login (by email)
    const match = accounts.find(a => a.email.trim().toLowerCase() === input);
    if (match) {
      const storedPass = localStorage.getItem('sms_password_' + match.email.trim().toLowerCase());
      if (storedPass && passwordInput !== storedPass) {
        setErrorMessage('Incorrect password. Please try again or use Forgot Password.');
        setIsLoggingIn(false);
        return;
      }
      if (match.role !== 'Super Admin' && isAccountExpired(match, accounts)) {
        setErrorMessage(
          match.accountType === 'demo'
            ? '⏰ Your demo account expired. Contact the school to get a full subscription.'
            : '⚠️ Your subscription has expired. Please contact the school administrator to renew.'
        );
        setIsLoggingIn(false);
        return;
      }
      onLoginSuccess(match);
      return;
    }

    // 2. No user account found — try school registry login
    // Schools log in with their school ID (slug) or email like admin@mufakose1.mwanalearn
    try {
      const res = await fetch('/api/schools/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: input, password: passwordInput }),
      });
      const data = await res.json();

      if (data.success) {
        // Set active school so all subsequent API calls are scoped correctly
        const { setActiveSchoolId } = await import('../apiFetch');
        setActiveSchoolId(data.schoolId);

        // Build a synthetic Administrator session for this school
        const schoolUser: UserAccount = {
          id: 'school_' + data.schoolId,
          name: data.name,
          role: 'Administrator',
          initials: data.name.slice(0, 2).toUpperCase(),
          avatarColor: 'bg-indigo-700 text-white ring-2 ring-indigo-300',
          email: input,
          schoolId: data.schoolId,
          accountType: 'staff',
          subscriptionPlan: data.plan,
          subscriptionExpiry: data.planExpiry || undefined,
          registeredAt: new Date().toISOString(),
        };
        localStorage.setItem('sms_password_' + schoolUser.email, passwordInput);
        onRegisterSuccess(schoolUser);
        onLoginSuccess(schoolUser);
        return;
      }
      // Show the specific server error (wrong password, expired, etc.)
      if (data.error) {
        setErrorMessage(data.error);
        setIsLoggingIn(false);
        return;
      }
    } catch {
      // Server error — fall through to generic error
    }

    setErrorMessage('No account or school found. Check your email / school ID and password.');
    setIsLoggingIn(false);
  };

  // ── Student registration handler ─────────────────────────────────────────
  const handleStudentRegister = (e: React.FormEvent) => {
    e.preventDefault();
    clearErrors(); setSRegSuccess(null);
    if (!sRegLinkedId)       { setErrorMessage('Search for and select your enrolled student record.'); return; }
    const student = students.find(s => s.id === sRegLinkedId && s.status === 'Active');
    if (!student)            { setErrorMessage('Student record not found or not active. Contact admin.'); return; }
    if (accounts.some(a => a.role === 'Student' && a.linkedStudentId === sRegLinkedId)) {
      setErrorMessage(`A student account already exists for ${student.name}. Contact admin if you need access.`); return;
    }
    if (!sRegName.trim())    { setErrorMessage('Full name is required.'); return; }
    if (!sRegEmail.trim())   { setErrorMessage('Email address is required.'); return; }
    if (accounts.some(a => a.email.toLowerCase().trim() === sRegEmail.toLowerCase().trim())) {
      setErrorMessage('An account with this email already exists.'); return;
    }
    if (sRegPassword.length < 6) { setErrorMessage('Password must be at least 6 characters.'); return; }
    setSIsRegistering(true);
    setTimeout(() => {
      const newAcc: UserAccount = {
        id: 'acc_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
        name: sRegName.trim(),
        email: sRegEmail.trim().toLowerCase(),
        role: 'Student',
        initials: sRegName.trim().split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2) || 'ST',
        avatarColor: AVATAR_COLORS[accounts.length % AVATAR_COLORS.length],
        linkedStudentId: sRegLinkedId,
        centralAccountId: getDefaultSchoolCentralAccountId(accounts),
        accountType: 'student',
        subscriptionPlan: 'basic',
        subscriptionExpiry: (() => { const d = new Date(); d.setDate(d.getDate() + 30); return d.toISOString().slice(0, 10); })(),
        registeredAt: new Date().toISOString(),
      };
      localStorage.setItem('sms_password_' + newAcc.email, sRegPassword);
      onRegisterSuccess(newAcc);
      setSRegSuccess(`Student account created for ${student.name} (${student.gradeLevel}). Signing you in...`);
      setTimeout(() => onLoginSuccess(newAcc), 1000);
    }, 800);
  };

  // ── Parent registration handler ───────────────────────────────────────────
  const handleParentRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    clearErrors(); setPRegSuccess(null);
    if (!pRegLinkedId)       { setErrorMessage('Search for and select your child\'s student record.'); return; }
    const student = students.find(s => s.id === pRegLinkedId && s.status === 'Active');
    if (!student)            { setErrorMessage('Student record not found or not active. Contact admin.'); return; }
    if (accounts.some(a => a.role === 'Parent' && a.linkedStudentId === pRegLinkedId)) {
      setErrorMessage(`A parent account is already registered for ${student.name}. Contact admin if you need access.`); return;
    }
    if (!pRegName.trim())    { setErrorMessage('Your full name is required.'); return; }
    if (!pRegEmail.trim())   { setErrorMessage('Email address is required.'); return; }
    if (accounts.some(a => a.email.toLowerCase().trim() === pRegEmail.toLowerCase().trim())) {
      setErrorMessage('An account with this email already exists.'); return;
    }
    if (pRegPassword.length < 6) { setErrorMessage('Password must be at least 6 characters.'); return; }
    setPIsRegistering(true);
    try {
      const res = await fetch('/api/register-parent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: pRegName.trim(),
          email: pRegEmail.trim().toLowerCase(),
          linkedStudentId: pRegLinkedId,
          centralAccountId: getDefaultSchoolCentralAccountId(accounts),
        }),
      });
      const data = await res.json();
      if (!data.success) { setErrorMessage(data.error || 'Registration failed. Try again.'); setPIsRegistering(false); return; }
      const newAcc: UserAccount = { ...data.account };
      localStorage.setItem('sms_password_' + newAcc.email, pRegPassword);
      onRegisterSuccess(newAcc);
      setPRegSuccess(`Parent account created! Linked to ${student.name} (${student.gradeLevel}). Subscription active for 30 days. Signing you in...`);
      setTimeout(() => onLoginSuccess(newAcc), 1200);
    } catch {
      setErrorMessage('Server unreachable. Please check your connection and try again.');
      setPIsRegistering(false);
    }
  };

  // ── Password reset handlers ───────────────────────────────────────────────
  const handleResetStep1 = (e: React.FormEvent) => {
    e.preventDefault(); clearErrors();
    if (!accounts.find(a => a.email.toLowerCase() === resetEmail.toLowerCase())) {
      setErrorMessage('No account found with this email.'); return;
    }
    setResetLoading(true);
    setTimeout(() => { setResetLoading(false); setResetStep(2); }, 600);
  };

  const handleResetStep2 = (e: React.FormEvent) => {
    e.preventDefault(); clearErrors();
    if (resetNewPass.length < 6) { setErrorMessage('Password must be at least 6 characters.'); return; }
    if (resetNewPass !== resetConfirmPass) { setErrorMessage('Passwords do not match.'); return; }
    setResetLoading(true);
    setTimeout(() => {
      localStorage.setItem('sms_password_' + resetEmail.toLowerCase(), resetNewPass);
      setResetLoading(false);
      setResetSuccess('Password updated! Redirecting to sign in...');
      setEmailInput(resetEmail); setPasswordInput(resetNewPass);
      setTimeout(() => { setResetStep(1); setResetEmail(''); setResetNewPass(''); setResetConfirmPass(''); switchMode('login'); }, 2000);
    }, 800);
  };

  // ── Student search shared helper ─────────────────────────────────────────
  // NOTE: this is rendered as inline JSX, not as a component, to avoid the
  // "component defined inside render" focus-loss bug.
  const renderStudentSearch = (
    label: string,
    searchVal: string,
    setSearchVal: (v: string) => void,
    linkedId: string,
    setLinkedId: (v: string) => void,
    setName: (v: string) => void,
    excludeRole: 'Student' | 'Parent',
  ) => {
    const suggestions = searchVal.length >= 2 && !linkedId
      ? students.filter(s =>
          s.name.toLowerCase().includes(searchVal.toLowerCase()) &&
          s.status === 'Active' &&
          !accounts.some(a => a.role === excludeRole && a.linkedStudentId === s.id)
        ).slice(0, 6)
      : [];
    const linked = students.find(s => s.id === linkedId);
    return (
      <div className="space-y-1.5">
        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">{label}</label>
        {!linkedId ? (
          <>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Type student's full name…"
                value={searchVal}
                onChange={e => { setSearchVal(e.target.value); clearErrors(); }}
                className="w-full bg-slate-50 border-2 border-slate-200 hover:border-slate-900 focus:border-indigo-600 focus:bg-white rounded-xl py-2.5 pl-9 pr-4 text-xs font-bold outline-none transition-all placeholder:text-slate-400/80"
              />
            </div>
            {searchVal.length >= 2 && (suggestions.length > 0 ? (
              <div className="bg-white border-2 border-slate-200 rounded-xl overflow-hidden shadow-lg">
                {suggestions.map(s => (
                  <button key={s.id} type="button"
                    onClick={() => { setSearchVal(s.name); setLinkedId(s.id); setName(s.name); clearErrors(); }}
                    className="w-full text-left px-4 py-2.5 hover:bg-indigo-50 flex items-center justify-between border-b last:border-0 border-slate-100 transition-colors">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-black text-[10px]">{s.name.slice(0, 2).toUpperCase()}</div>
                      <span className="text-xs font-black text-slate-800">{s.name}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">{s.gradeLevel}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="bg-red-50 border border-red-200 rounded-xl px-3 py-2 flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                <p className="text-[11px] text-red-700 font-black">No matching active student found. Check spelling or contact admin.</p>
              </div>
            ))}
          </>
        ) : linked ? (
          <div className="flex items-center gap-3 bg-emerald-50 border-2 border-emerald-300 rounded-xl px-3 py-2.5">
            <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center font-black text-xs shrink-0">{linked.name.slice(0, 2).toUpperCase()}</div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-black text-emerald-900 truncate">{linked.name}</p>
              <p className="text-[10px] text-emerald-600 font-mono">{linked.gradeLevel}</p>
            </div>
            <button type="button" onClick={() => { setLinkedId(''); setSearchVal(''); setName(''); }}
              className="text-slate-400 hover:text-rose-500 transition-colors"><X className="w-4 h-4" /></button>
          </div>
        ) : null}
      </div>
    );
  };

  // ── Shared field render helper (inline, not a component) ─────────────────
  const renderField = (
    label: string,
    value: string,
    onChange: (v: string) => void,
    placeholder: string,
    opts: { type?: string; Icon?: any } = {},
  ) => {
    const { type = 'text', Icon } = opts;
    return (
      <div className="space-y-1">
        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">{label}</label>
        <div className="relative">
          {Icon && <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />}
          <input
            type={type}
            value={value}
            onChange={e => { onChange(e.target.value); clearErrors(); }}
            placeholder={placeholder}
            className={`w-full text-slate-900 bg-slate-50 border-2 border-slate-200 hover:border-slate-900 focus:border-indigo-600 focus:bg-white rounded-xl py-2.5 text-xs font-bold outline-none transition-all placeholder:text-slate-400/80 ${Icon ? 'pl-10' : 'pl-4'} pr-4`}
          />
        </div>
      </div>
    );
  };

  const errorBox = errorMessage ? (
    <div className="bg-rose-50 border-2 border-rose-300 text-rose-800 p-3 rounded-xl text-xs font-semibold flex gap-2 items-start">
      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />{errorMessage}
    </div>
  ) : null;

  const successBox = (msg: string) => (
    <div className="bg-emerald-50 border-2 border-emerald-300 text-emerald-800 p-3 rounded-xl text-xs font-semibold flex items-center gap-2">
      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />{msg}
    </div>
  );

  const submitBtn = (label: React.ReactNode, color: 'indigo' | 'emerald' | 'amber' = 'indigo', disabled = false) => (
    <button
      type="submit"
      disabled={disabled}
      className={`w-full ${color === 'indigo' ? 'bg-indigo-600 hover:bg-indigo-700' : color === 'emerald' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-amber-500 hover:bg-amber-600'} text-white border-2 border-slate-900 py-3.5 px-4 rounded-xl text-xs font-black uppercase tracking-widest cursor-pointer shadow-[3px_3px_0px_#0f172a] active:translate-x-[0.5px] active:translate-y-[0.5px] active:shadow-none transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed`}
    >
      {label}
    </button>
  );

  // ── Tab bar ───────────────────────────────────────────────────────────────
  const TAB_MODES: { id: Mode; label: string }[] = [
    { id: 'login',            label: 'Sign In' },
    { id: 'register-student', label: 'Student Sign Up' },
    { id: 'register-parent',  label: 'Parent Sign Up' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/30 to-slate-100 text-slate-900 flex flex-col font-sans">
      <div className="h-1.5 bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 w-full" />

      <div className="flex-1 w-full max-w-2xl mx-auto px-4 py-8 flex flex-col justify-center gap-8">

        {/* Logo + tagline */}
        <div className="text-center space-y-3">
          <div className="flex justify-center items-center gap-3">
            <BookOpen className="w-11 h-11 text-indigo-600" />
            <span className="text-3xl font-black text-slate-900 tracking-tight">MwanaLearn</span>
          </div>
          <p className="text-slate-500 text-sm leading-relaxed max-w-md mx-auto">
            School management portal — grades, attendance, fees, notices and more.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {['📊 Grades', '📅 Attendance', '💰 Fees', '📚 Library', '🎓 ECD', '📡 Live Classes'].map(f => (
              <span key={f} className="text-[10px] font-black bg-white border-2 border-slate-200 text-slate-600 px-2.5 py-1 rounded-full">{f}</span>
            ))}
          </div>
        </div>

        {/* Mode tabs (hidden in reset-password) */}
        {activeMode !== 'reset-password' && (
          <div className="flex border-2 border-slate-900 rounded-2xl overflow-hidden p-1 bg-slate-100 shadow-[3px_3px_0px_#0f172a] gap-1">
            {TAB_MODES.map(t => (
              <button key={t.id} type="button" onClick={() => switchMode(t.id)}
                className={`flex-1 py-2.5 text-[11px] font-black uppercase tracking-wider rounded-xl transition-all ${activeMode === t.id ? 'bg-indigo-600 text-white border-2 border-slate-900 shadow' : 'text-slate-600 hover:text-slate-900'}`}>
                {t.label}
              </button>
            ))}
          </div>
        )}

        {/* ── LOGIN FORM ───────────────────────────────────────────────── */}
        {activeMode === 'login' && (
          <form onSubmit={handleLogin} className="bg-white border-2 border-slate-900 rounded-2xl p-6 md:p-8 shadow-[6px_6px_0px_#0f172a] flex flex-col gap-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 translate-x-8 -translate-y-2 bg-indigo-600 text-white font-mono text-[9px] font-bold px-8 py-2 rotate-45 border-b border-slate-900">SECURE</div>
            <div>
              <h3 className="text-xl font-black text-slate-950 flex items-center gap-2"><Key className="w-5 h-5 text-indigo-600" /> Sign In</h3>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mt-0.5">Access your school portal</p>
            </div>
            {errorBox}
            {renderField('Email or School ID', emailInput, setEmailInput, 'email@school.edu or school-id', { Icon: Mail })}
            <p className="text-[10px] text-slate-400 -mt-3">Staff and students enter their email. School admins enter their school ID (e.g. greenview-primary) or email.</p>
            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Password</label>
                <button type="button" onClick={() => switchMode('reset-password')}
                  className="text-[10px] text-indigo-600 hover:underline font-extrabold">Forgot Password?</button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input type={showPassword ? 'text' : 'password'} value={passwordInput}
                  onChange={e => { setPasswordInput(e.target.value); clearErrors(); }}
                  placeholder="Enter password" required
                  className="w-full bg-slate-50 border-2 border-slate-200 hover:border-slate-900 focus:border-indigo-600 rounded-xl py-2.5 pl-10 pr-10 text-xs font-bold outline-none transition-all placeholder:text-slate-400/80" />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            {submitBtn(
              isLoggingIn ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Signing in…</> : <>Authenticate Session <ArrowRight className="w-4 h-4" /></>,
              'indigo', isLoggingIn
            )}
          </form>
        )}

        {/* ── STUDENT REGISTRATION ─────────────────────────────────────── */}
        {activeMode === 'register-student' && (
          <form onSubmit={handleStudentRegister} className="bg-white border-2 border-slate-900 rounded-2xl p-6 md:p-8 shadow-[6px_6px_0px_#0f172a] flex flex-col gap-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 translate-x-8 -translate-y-2 bg-indigo-600 text-white font-mono text-[9px] font-bold px-8 py-2 rotate-45 border-b border-slate-900">SIGN UP</div>
            <div>
              <h3 className="text-xl font-black text-slate-950 flex items-center gap-2"><GraduationCap className="w-5 h-5 text-indigo-600" /> Student Registration</h3>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mt-0.5">Create your student portal account</p>
            </div>
            {errorBox}
            {sRegSuccess && successBox(sRegSuccess)}
            {renderStudentSearch('Find Your Enrolled Student Record', sRegSearch, setSRegSearch, sRegLinkedId, setSRegLinkedId, setSRegName, 'Student')}
            {renderField('Your Full Name', sRegName, setSRegName, 'Auto-filled from student record')}
            {renderField('Email Address', sRegEmail, setSRegEmail, 'your@email.com', { type: 'email', Icon: Mail })}
            {renderField('Password', sRegPassword, setSRegPassword, 'At least 6 characters', { type: 'password', Icon: Lock })}
            <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-3 flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-blue-600 shrink-0" />
              <p className="text-xs text-blue-800 font-semibold">Student accounts come with a 30-day free trial subscription.</p>
            </div>
            {submitBtn(
              sIsRegistering ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Creating Account…</> : <>Create Student Account <ArrowRight className="w-4 h-4" /></>,
              'indigo', sIsRegistering
            )}
          </form>
        )}

        {/* ── PARENT REGISTRATION ──────────────────────────────────────── */}
        {activeMode === 'register-parent' && (
          <form onSubmit={handleParentRegister} className="bg-white border-2 border-slate-900 rounded-2xl p-6 md:p-8 shadow-[6px_6px_0px_#0f172a] flex flex-col gap-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 translate-x-8 -translate-y-2 bg-amber-500 text-white font-mono text-[9px] font-bold px-8 py-2 rotate-45 border-b border-slate-900">PARENT</div>
            <div>
              <h3 className="text-xl font-black text-slate-950 flex items-center gap-2"><Users className="w-5 h-5 text-amber-500" /> Parent Registration</h3>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mt-0.5">Register to monitor your child's progress</p>
            </div>
            {errorBox}
            {pRegSuccess && successBox(pRegSuccess)}
            <div className="grid grid-cols-3 gap-2">
              {[
                { icon: '📊', text: 'View grades & reports' },
                { icon: '📅', text: 'Track attendance' },
                { icon: '💬', text: 'Message teachers' },
              ].map(f => (
                <div key={f.text} className="bg-amber-50 border border-amber-200 rounded-xl p-2 text-center">
                  <div className="text-lg">{f.icon}</div>
                  <p className="text-[9px] font-black text-amber-800 leading-tight mt-1">{f.text}</p>
                </div>
              ))}
            </div>
            {renderStudentSearch('Find Your Child\'s Student Record', pRegSearch, setPRegSearch, pRegLinkedId, setPRegLinkedId, setPRegName, 'Parent')}
            {renderField('Your Full Name (Parent / Guardian)', pRegName, setPRegName, 'e.g. Jane Doe')}
            {renderField('Your Email Address', pRegEmail, setPRegEmail, 'parent@email.com', { type: 'email', Icon: Mail })}
            {renderField('Password', pRegPassword, setPRegPassword, 'At least 6 characters', { type: 'password', Icon: Lock })}
            <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-3 flex items-start gap-2">
              <Star className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-black text-amber-900">30-day free Basic subscription included.</p>
                <p className="text-[10px] text-amber-700 mt-0.5">Contact the school to upgrade to Standard or Premium for continued access.</p>
              </div>
            </div>
            {submitBtn(
              pIsRegistering ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Registering…</> : <>Create Parent Account <ArrowRight className="w-4 h-4" /></>,
              'amber', pIsRegistering
            )}
          </form>
        )}

        {/* ── PASSWORD RESET ───────────────────────────────────────────── */}
        {activeMode === 'reset-password' && (
          <form onSubmit={resetStep === 1 ? handleResetStep1 : handleResetStep2}
            className="bg-white border-2 border-slate-900 rounded-2xl p-6 md:p-8 shadow-[6px_6px_0px_#0f172a] flex flex-col gap-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 translate-x-8 -translate-y-2 bg-indigo-600 text-white font-mono text-[9px] font-bold px-8 py-2 rotate-45 border-b border-slate-900">RESET</div>
            <div>
              <h3 className="text-xl font-black text-slate-950 flex items-center gap-2"><Key className="w-5 h-5 text-indigo-600" /> Reset Password</h3>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mt-0.5">{resetStep === 1 ? 'Verify your email address' : 'Set a new password'}</p>
            </div>
            {errorBox}
            {resetSuccess && successBox(resetSuccess)}
            {resetStep === 1 ? (
              renderField('Registered Email', resetEmail, setResetEmail, 'you@school.edu', { type: 'email', Icon: Mail })
            ) : (
              <>
                {renderField('New Password', resetNewPass, setResetNewPass, 'At least 6 characters', { type: 'password', Icon: Lock })}
                {renderField('Confirm Password', resetConfirmPass, setResetConfirmPass, 'Re-enter password', { type: 'password', Icon: Lock })}
              </>
            )}
            {submitBtn(
              resetLoading
                ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Processing…</>
                : resetStep === 1 ? <>Verify Email <ArrowRight className="w-4 h-4" /></> : <><Check className="w-4 h-4" /> Update Password</>,
              'indigo', resetLoading
            )}
            <button type="button" onClick={() => switchMode('login')}
              className="text-center text-[10px] text-slate-500 hover:text-slate-900 font-extrabold uppercase hover:underline">
              ← Back to Sign In
            </button>
          </form>
        )}

        {/* Footer */}
        <div className="text-center text-[10px] text-slate-400 font-mono uppercase tracking-widest pb-4 pt-2 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-center gap-3">
          <div className="flex items-center gap-2"><BookOpen className="w-4 h-4 opacity-40" /><span className="font-black">MwanaLearn</span></div>
          <span>School Management System · Secured Platform</span>
        </div>
      </div>
    </div>
  );
}
