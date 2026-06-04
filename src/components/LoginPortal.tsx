import React, { useState } from 'react';
import { UserAccount, Student } from '../types';
import { 
  Shield, 
  Key, 
  Users, 
  ArrowRight, 
  GraduationCap, 
  UserCheck, 
  Sparkles, 
  BookOpen, 
  Mail, 
  Lock, 
  Check, 
  Eye, 
  EyeOff,
  Coins,
  Library,
  Briefcase,
  UserPlus,
  Compass,
  CheckCircle2,
  ChevronDown
} from 'lucide-react';

interface LoginPortalProps {
  accounts: UserAccount[];
  students: Student[];
  onLoginSuccess: (user: UserAccount) => void;
  onRegisterSuccess: (user: UserAccount) => void;
  dbConnected: boolean;
}

export default function LoginPortal({ accounts, students, onLoginSuccess, onRegisterSuccess, dbConnected }: LoginPortalProps) {
  const [activeMode, setActiveMode] = useState<'login' | 'register' | 'reset-password'>('login');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [roleFilter, setRoleFilter] = useState<string>('All');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Registration states
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<'Student'>('Student'); // Hard-coded to Student only
  const [regLinkedStudentId, setRegLinkedStudentId] = useState(''); // Link to existing student record
  const [isRegistering, setIsRegistering] = useState(false);
  const [regSuccessMessage, setRegSuccessMessage] = useState<string | null>(null);

  // Password reset states
  const [resetEmail, setResetEmail] = useState('');
  const [resetStep, setResetStep] = useState<1 | 2>(1);
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [resetIsLoading, setResetIsLoading] = useState(false);
  const [resetSuccessMessage, setResetSuccessMessage] = useState<string | null>(null);

  // Group accounts by role category for display filtering
  const filteredAccounts = accounts.filter(acc => {
    if (roleFilter === 'All') return true;
    if (roleFilter === 'Admin') return acc.role === 'Super Admin' || acc.role === 'Administrator';
    if (roleFilter === 'Faculty') return acc.role === 'Teacher';
    if (roleFilter === 'Finance') return acc.role === 'Accountant';
    return acc.role === roleFilter; // Student, Parent
  });

  const getRoleBadgeColor = (role: string) => {
    switch(role) {
      case 'Super Admin': return 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-300';
      case 'Administrator': return 'bg-indigo-100 text-indigo-800 border-indigo-300';
      case 'Teacher': return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'Accountant': return 'bg-teal-100 text-teal-800 border-teal-300';
      case 'Student': return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'Parent': return 'bg-amber-100 text-amber-800 border-amber-300';
      default: return 'bg-slate-100 text-slate-800 border-slate-300';
    }
  };

  const getRoleIcon = (role: string) => {
    switch(role) {
      case 'Super Admin': return <Shield className="w-3.5 h-3.5 text-fuchsia-600" />;
      case 'Administrator': return <Shield className="w-3.5 h-3.5 text-indigo-600" />;
      case 'Teacher': return <Briefcase className="w-3.5 h-3.5 text-emerald-600" />;
      case 'Accountant': return <Coins className="w-3.5 h-3.5 text-teal-600" />;
      case 'Student': return <GraduationCap className="w-3.5 h-3.5 text-blue-600" />;
      case 'Parent': return <Users className="w-3.5 h-3.5 text-amber-600" />;
      default: return <UserCheck className="w-3.5 h-3.5 text-slate-600" />;
    }
  };

  const handleManualLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!emailInput.trim()) {
      setErrorMessage('Please enter your email address.');
      return;
    }

    if (passwordInput.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }

    setIsLoggingIn(true);

    // Simulate database lookup latency for realistic feels
    setTimeout(() => {
      const match = accounts.find(acc => acc.email.trim().toLowerCase() === emailInput.trim().toLowerCase());
      if (match) {
        // Enforce the custom password if set, otherwise allow standard default/unconfigured logins
        const customPass = localStorage.getItem('sms_password_' + match.email.trim().toLowerCase());
        if (customPass && passwordInput !== customPass) {
          setErrorMessage('Security verification failed. Invalid password credentials.');
          setIsLoggingIn(false);
          return;
        }
        onLoginSuccess(match);
      } else {
        setErrorMessage('Profile not found. Please review active registries or sign up first.');
        setIsLoggingIn(false);
      }
    }, 600);
  };

  const handleManualRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setRegSuccessMessage(null);

    if (!regLinkedStudentId) {
      setErrorMessage('Please select your student record from the enrolled students list.');
      return;
    }

    // Validate that the selected student exists and is active
    const selectedStudent = students.find(s => s.id === regLinkedStudentId && s.status === 'Active');
    if (!selectedStudent) {
      setErrorMessage('Selected student record is not valid or not active.');
      return;
    }

    // Check if this student record is already linked to an account
    const existingAccount = accounts.find(acc => acc.linkedStudentId === regLinkedStudentId);
    if (existingAccount) {
      setErrorMessage('This student record is already linked to an account. Please contact administration if this is an error.');
      return;
    }

    if (!regName.trim()) {
      setErrorMessage('Full name is required.');
      return;
    }

    if (!regEmail.trim()) {
      setErrorMessage('A valid email address is required.');
      return;
    }

    // Check if email already exists
    const exists = accounts.some(acc => acc.email.toLowerCase().trim() === regEmail.toLowerCase().trim());
    if (exists) {
      setErrorMessage('An account with this email address has already been registered.');
      return;
    }

    if (regPassword.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }

    setIsRegistering(true);

    setTimeout(() => {
      const newId = 'acc' + String(accounts.length + 101);
      const parts = regName.trim().split(' ');
      const initials = parts.map(p => p[0]).join('').toUpperCase().slice(0, 2) || 'US';

      const colors = [
        'bg-indigo-600 text-white ring-2 ring-indigo-300',
        'bg-emerald-600 text-white ring-2 ring-emerald-300',
        'bg-amber-600 text-white ring-2 ring-amber-300',
        'bg-rose-600 text-white ring-2 ring-rose-300',
        'bg-purple-600 text-white ring-2 ring-purple-300',
        'bg-teal-600 text-white ring-2 ring-teal-300'
      ];
      const avatarColor = colors[accounts.length % colors.length];

      // Create student account linked to enrolled student record
      const newAccountObj: UserAccount = {
        id: newId,
        name: regName.trim(),
        email: regEmail.trim().toLowerCase(),
        role: 'Student', // Hard-coded to Student
        initials,
        avatarColor,
        linkedStudentId: regLinkedStudentId, // Link to enrolled student record
        subjectArea: undefined // Students don't have subject areas
      };

      try {
        // Persist password key to localStorage associated with email node
        localStorage.setItem('sms_password_' + regEmail.trim().toLowerCase(), regPassword);
        onRegisterSuccess(newAccountObj);
        setRegSuccessMessage(`Student registration complete! Linked to ${selectedStudent.name} (${selectedStudent.gradeLevel}). Instantiating session...`);
        
        setTimeout(() => {
          onLoginSuccess(newAccountObj);
        }, 1000);
      } catch (err: any) {
        setErrorMessage('Failed to configure registration security certificate.');
        setIsRegistering(false);
      }
    }, 800);
  };

  const handleResetCheckEmail = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setResetSuccessMessage(null);

    const match = accounts.find(acc => acc.email.trim().toLowerCase() === resetEmail.trim().toLowerCase());
    if (!match) {
      setErrorMessage('No active registration files found matching this email node.');
      return;
    }

    setResetIsLoading(true);
    setTimeout(() => {
      setResetIsLoading(false);
      setResetStep(2);
    }, 600);
  };

  const handleResetPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    
    if (resetNewPassword.length < 6) {
      setErrorMessage('New password key must be at least 6 characters.');
      return;
    }

    if (resetNewPassword !== resetConfirmPassword) {
      setErrorMessage('The passwords specified do not match.');
      return;
    }

    setResetIsLoading(true);
    setTimeout(() => {
      // Save password in client-side secure store
      localStorage.setItem('sms_password_' + resetEmail.trim().toLowerCase(), resetNewPassword);
      setResetIsLoading(false);
      setResetSuccessMessage('Security key updated! Redirecting to sign in node...');
      
      // Clear states & autofill email input
      setEmailInput(resetEmail);
      setPasswordInput(resetNewPassword);
      
      setTimeout(() => {
        setResetStep(1);
        setResetEmail('');
        setResetNewPassword('');
        setResetConfirmPassword('');
        setActiveMode('login');
      }, 2000);
    }, 800);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/30 to-slate-100 text-slate-900 flex flex-col font-sans" id="login-portal-screen">
      {/* Top Banner Accent */}
      <div className="h-1.5 bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 w-full"></div>

      {/* Main Container */}
      <div className="flex-1 w-full max-w-7xl mx-auto px-4 py-8 md:py-12 flex flex-col justify-center gap-8 md:gap-12">
        
        {/* Banner/Header Block */}
        <div className="text-center space-y-4 max-w-2xl mx-auto">
          {/* Logo */}
          <div className="flex justify-center mb-2">
            <div className="flex items-center gap-3">
              <BookOpen className="w-12 h-12 text-indigo-600" />
              <span className="text-3xl font-black text-slate-900 tracking-tight">MwanaLearn</span>
            </div>
          </div>
          <p className="text-slate-500 font-medium text-sm md:text-base leading-relaxed max-w-lg mx-auto">
            Welcome to the school management portal. Sign in to access grades, attendance, financial records, AI tools, and more.
          </p>
          {/* Feature pills */}
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            {['📊 Grades & Reports', '📅 Attendance', '💰 Finance', '📚 Library', '🎓 ECD', '📡 Live Classes'].map(f => (
              <span key={f} className="text-[10px] font-black bg-white border-2 border-slate-200 text-slate-600 px-3 py-1.5 rounded-full shadow-sm">{f}</span>
            ))}
          </div>
        </div>

        {/* Centered Login Card Entry Form */}
        <div className="max-w-xl mx-auto w-full space-y-4" id="login-form-card">
          
          {/* View Switcher Tabs (Hidden in reset-password mode) */}
          {activeMode !== 'reset-password' && (
            <div className="flex border-2 border-slate-900 rounded-2xl overflow-hidden p-1 bg-slate-100 shadow-[3px_3px_0px_#0f172a]" id="login-or-register-tabs">
              <button
                type="button"
                onClick={() => {
                  setActiveMode('login');
                  setErrorMessage(null);
                  setRegSuccessMessage(null);
                }}
                className={`flex-1 py-2.5 text-xs font-black uppercase tracking-widest rounded-xl transition-all cursor-pointer ${
                  activeMode === 'login' 
                    ? 'bg-indigo-600 text-white border-2 border-slate-950 shadow-2xs' 
                    : 'text-slate-650 hover:text-slate-900 font-bold'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveMode('register');
                  setErrorMessage(null);
                  setRegSuccessMessage(null);
                }}
                className={`flex-1 py-2.5 text-xs font-black uppercase tracking-widest rounded-xl transition-all cursor-pointer ${
                  activeMode === 'register' 
                    ? 'bg-indigo-600 text-white border-2 border-slate-950 shadow-2xs' 
                    : 'text-slate-650 hover:text-slate-900 font-bold'
                }`}
              >
                Student Registration
              </button>
            </div>
          )}

          {activeMode === 'login' ? (
            <form 
              onSubmit={handleManualLogin}
              className="bg-white border-3 border-slate-900 rounded-2xl p-6 md:p-8 shadow-[6px_6px_0px_#0f172a] flex flex-col gap-5 relative overflow-hidden"
            >
              {/* Badge visual indicator */}
              <div className="absolute top-0 right-0 transform translate-x-8 -translate-y-2 bg-indigo-600 text-white font-mono text-[9px] font-bold px-8 py-2 rotate-45 border-b border-slate-900 shadow">
                SECURE
              </div>

              <div className="space-y-1">
                <h3 className="text-xl font-black text-slate-950 flex items-center gap-2">
                  <Key className="w-5 h-5 text-indigo-600" />
                  Sign In Securely
                </h3>
                <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Access active sandbox container</p>
              </div>

              {/* Error Alert segment */}
              {errorMessage && (
                <div className="bg-rose-50 border-2 border-rose-300 text-rose-800 p-3 rounded-xl text-xs font-semibold animate-in shake duration-200">
                  {errorMessage}
                </div>
              )}

              {/* Email entry field */}
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">
                  Email Registration Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    placeholder="e.g. helena.vance@MwanaLearn.edu"
                    value={emailInput}
                    onChange={(e) => {
                      setEmailInput(e.target.value);
                      setErrorMessage(null);
                    }}
                    className="w-full text-slate-900 bg-slate-50 border-2 border-slate-200 hover:border-slate-900 focus:border-indigo-600 focus:bg-white rounded-xl py-3 pl-11 pr-4 text-xs font-bold outline-hidden transition-all placeholder:text-slate-400/80"
                  />
                </div>
              </div>

              {/* Password entry field */}
              <div className="space-y-1">
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">
                    Security Access Key (Password)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveMode('reset-password');
                      setErrorMessage(null);
                      setRegSuccessMessage(null);
                    }}
                    className="text-[10px] text-indigo-600 hover:text-indigo-800 font-extrabold hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="Enter password"
                    value={passwordInput}
                    onChange={(e) => {
                      setPasswordInput(e.target.value);
                      setErrorMessage(null);
                    }}
                    className="w-full text-slate-900 bg-slate-50 border-2 border-slate-200 hover:border-slate-900 focus:border-indigo-600 focus:bg-white rounded-xl py-3 pl-11 pr-11 text-xs font-bold outline-hidden transition-all placeholder:text-slate-400/80"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 rounded-md transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Submit Authentication button */}
              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white border-2 border-slate-900 py-3.5 px-4 rounded-xl text-xs font-black uppercase tracking-widest cursor-pointer shadow-[3px_3px_0px_#0f172a] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-2"
              >
                {isLoggingIn ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Authenticating Session...
                  </>
                ) : (
                  <>
                    Authenticate Session
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          ) : activeMode === 'register' ? (
            <form 
              onSubmit={handleManualRegister}
              className="bg-white border-3 border-slate-900 rounded-2xl p-6 md:p-8 shadow-[6px_6px_0px_#0f172a] flex flex-col gap-4 relative overflow-hidden"
            >
              {/* Badge visual indicator */}
              <div className="absolute top-0 right-0 transform translate-x-8 -translate-y-2 bg-indigo-600 text-white font-mono text-[9px] font-bold px-8 py-2 rotate-45 border-b border-slate-900 shadow">
                SIGN UP
              </div>

              <div className="space-y-1">
                <h3 className="text-xl font-black text-slate-950 flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-indigo-600" />
                  Student Registration
                </h3>
                <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Create your student account</p>
              </div>

              {/* Errors & Success segments */}
              {errorMessage && (
                <div className="bg-rose-50 border-2 border-rose-300 text-rose-800 p-3 rounded-xl text-xs font-semibold animate-in shake duration-200">
                  {errorMessage}
                </div>
              )}

              {regSuccessMessage && (
                <div className="bg-emerald-50 border-2 border-emerald-300 text-emerald-800 p-3 rounded-xl text-xs font-semibold flex items-center gap-2 animate-pulse">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 inline shrink-0" />
                  <span>{regSuccessMessage}</span>
                </div>
              )}

              {/* Name entry */}
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">
                  Full Profile Display Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={32}
                  placeholder={regLinkedStudentId ? "Auto-filled from student record" : "Select a student record first"}
                  value={regName}
                  readOnly={!!regLinkedStudentId}
                  onChange={(e) => {
                    if (!regLinkedStudentId) {
                      setRegName(e.target.value);
                      setErrorMessage(null);
                    }
                  }}
                  className={`w-full text-slate-900 border-2 rounded-xl py-2.5 px-4 text-xs font-bold outline-hidden transition-all placeholder:text-slate-400/80 ${
                    regLinkedStudentId 
                      ? 'bg-slate-100 border-slate-300 cursor-not-allowed' 
                      : 'bg-slate-50 border-slate-200 hover:border-slate-900 focus:border-indigo-600 focus:bg-white'
                  }`}
                />
                {regLinkedStudentId && (
                  <p className="text-xs text-slate-500 mt-1">Name automatically filled from selected student record</p>
                )}
              </div>

              {/* Email entry */}
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">
                  Enterprise Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="name@MwanaLearn.edu"
                  value={regEmail}
                  onChange={(e) => {
                    setRegEmail(e.target.value);
                    setErrorMessage(null);
                  }}
                  className="w-full text-slate-900 bg-slate-50 border-2 border-slate-200 hover:border-slate-900 focus:border-indigo-600 focus:bg-white rounded-xl py-2.5 px-4 text-xs font-bold outline-hidden transition-all placeholder:text-slate-400/80"
                />
              </div>

              {/* Student Registration Notice */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">
                  Registration Type
                </label>
                <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-3 flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-blue-600" />
                  <span className="text-sm font-black text-blue-900">Student Account Registration</span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  You are registering as a student. Staff accounts must be created by administrators.
                </p>
              </div>

              {/* Student Information Notice */}
              <div className="space-y-1 animate-in slide-in-from-top-1 duration-150">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">
                  Link to Enrolled Student Record
                </label>
                <div className="relative">
                  <select
                    value={regLinkedStudentId}
                    required
                    onChange={(e) => {
                      setRegLinkedStudentId(e.target.value);
                      // Auto-fill name if student is selected
                      const selectedStudent = students.find(s => s.id === e.target.value);
                      if (selectedStudent) {
                        setRegName(selectedStudent.name);
                      }
                      setErrorMessage(null);
                    }}
                    className="w-full text-slate-900 bg-slate-50 border-2 border-slate-200 hover:border-slate-900 focus:border-indigo-600 focus:bg-white rounded-xl py-2.5 px-3 text-xs font-bold outline-hidden transition-all appearance-none cursor-pointer"
                  >
                    <option value="">-- Select your student record --</option>
                    {students.filter(st => {
                      // Only show active students who don't already have accounts
                      const hasAccount = accounts.some(acc => acc.linkedStudentId === st.id);
                      return st.status === 'Active' && !hasAccount;
                    }).map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name} ({st.gradeLevel}) - ID: {st.id.toUpperCase()}
                      </option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-500">
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Select your student record from the enrolled students list. Your name will be auto-filled from the student record.
                </p>
              </div>

              {/* Password field */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-50 block">
                    Security Passphrase Key
                  </label>
                </div>
                <input
                  type="password"
                  required
                  placeholder="At least 6 characters"
                  value={regPassword}
                  onChange={(e) => {
                    setRegPassword(e.target.value);
                    setErrorMessage(null);
                  }}
                  className="w-full text-slate-900 bg-slate-50 border-2 border-slate-200 hover:border-slate-900 focus:border-indigo-600 focus:bg-white rounded-xl py-2.5 px-4 text-xs font-bold outline-hidden transition-all placeholder:text-slate-400/80"
                />
              </div>

              {/* Register button submits authorization */}
              <button
                type="submit"
                disabled={isRegistering}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white border-2 border-slate-900 py-3.5 px-4 rounded-xl text-xs font-black uppercase tracking-widest cursor-pointer shadow-[3px_3px_0px_#0f172a] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-2"
              >
                {isRegistering ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Registering Workspace Node...
                  </>
                ) : (
                  <>
                    Complete Student Registration
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          ) : (
            <form 
              onSubmit={resetStep === 1 ? handleResetCheckEmail : handleResetPasswordSubmit}
              className="bg-white border-3 border-slate-900 rounded-2xl p-6 md:p-8 shadow-[6px_6px_0px_#0f172a] flex flex-col gap-5 relative overflow-hidden"
            >
              {/* Badge visual indicator */}
              <div className="absolute top-0 right-0 transform translate-x-8 -translate-y-2 bg-indigo-600 text-white font-mono text-[9px] font-bold px-8 py-2 rotate-45 border-b border-slate-900 shadow">
                RESET KEY
              </div>

              <div className="space-y-1">
                <h3 className="text-xl font-black text-slate-950 flex items-center gap-2">
                  <Key className="w-5 h-5 text-indigo-600" />
                  Reset Security Key
                </h3>
                <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">
                  {resetStep === 1 ? 'Verify account identity clearance' : 'Establish new secure passphrase'}
                </p>
              </div>

              {/* Errors & Success segments */}
              {errorMessage && (
                <div className="bg-rose-50 border-2 border-rose-300 text-rose-800 p-3 rounded-xl text-xs font-semibold animate-in shake duration-200">
                  {errorMessage}
                </div>
              )}

              {resetSuccessMessage && (
                <div className="bg-emerald-50 border-2 border-emerald-300 text-emerald-800 p-3 rounded-xl text-xs font-semibold flex items-center gap-2 animate-pulse">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 inline shrink-0" />
                  <span>{resetSuccessMessage}</span>
                </div>
              )}

              {resetStep === 1 ? (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">
                      Registered Profile Email
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="email"
                        required
                        placeholder="e.g. helena.vance@MwanaLearn.edu"
                        value={resetEmail}
                        onChange={(e) => {
                          setResetEmail(e.target.value);
                          setErrorMessage(null);
                        }}
                        className="w-full text-slate-900 bg-slate-50 border-2 border-slate-200 hover:border-slate-900 focus:border-indigo-600 focus:bg-white rounded-xl py-3 pl-11 pr-4 text-xs font-bold outline-hidden transition-all placeholder:text-slate-400/80"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={resetIsLoading}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white border-2 border-slate-900 py-3.5 px-4 rounded-xl text-xs font-black uppercase tracking-widest cursor-pointer shadow-[3px_3px_0px_#0f172a] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-2"
                  >
                    {resetIsLoading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Validating Identity Node...
                      </>
                    ) : (
                      <>
                        Verify Account Identity
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">
                      New Security Passphrase
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="password"
                        required
                        placeholder="At least 6 characters"
                        value={resetNewPassword}
                        onChange={(e) => {
                          setResetNewPassword(e.target.value);
                          setErrorMessage(null);
                        }}
                        className="w-full text-slate-900 bg-slate-50 border-2 border-slate-200 hover:border-slate-900 focus:border-indigo-600 focus:bg-white rounded-xl py-3 pl-11 pr-4 text-xs font-bold outline-hidden transition-all placeholder:text-slate-400/80"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">
                      Confirm Passphrase
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="password"
                        required
                        placeholder="Re-enter password"
                        value={resetConfirmPassword}
                        onChange={(e) => {
                          setResetConfirmPassword(e.target.value);
                          setErrorMessage(null);
                        }}
                        className="w-full text-slate-900 bg-slate-50 border-2 border-slate-200 hover:border-slate-900 focus:border-indigo-600 focus:bg-white rounded-xl py-3 pl-11 pr-4 text-xs font-bold outline-hidden transition-all placeholder:text-slate-400/80"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={resetIsLoading}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white border-2 border-slate-900 py-3.5 px-4 rounded-xl text-xs font-black uppercase tracking-widest cursor-pointer shadow-[3px_3px_0px_#0f172a] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-2"
                  >
                    {resetIsLoading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Establishing Key...
                      </>
                    ) : (
                      <>
                        Update Passphrase Credential
                        <Check className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setResetStep(1);
                  setResetEmail('');
                  setResetNewPassword('');
                  setResetConfirmPassword('');
                  setActiveMode('login');
                  setErrorMessage(null);
                  setResetSuccessMessage(null);
                }}
                className="w-full text-center text-[10px] text-slate-500 hover:text-slate-900 font-extrabold uppercase mt-2 select-none cursor-pointer hover:underline"
              >
                Back to Sign In Node
              </button>
            </form>
          )}

        </div>

        {/* Footer info lock */}
        <div className="text-center text-[10px] text-slate-400 font-mono uppercase tracking-widest pb-6 pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-center gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 opacity-40" />
            <span className="font-black">MwanaLearn</span>
          </div>
          <span>School Management System · Secured Platform Services</span>
        </div>
      </div>
    </div>
  );
}
