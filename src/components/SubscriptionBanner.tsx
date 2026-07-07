import React, { useState } from 'react';
import { Clock, AlertTriangle, Crown, X, Zap, Star } from 'lucide-react';
import { UserAccount } from '../types';

function getSchoolOwnerAccount(user: UserAccount, accounts: UserAccount[]) {
  if (user.centralAccountId) {
    const school = accounts.find(acc => acc.id === user.centralAccountId && acc.role === 'School');
    if (school) return school;
  }

  if (user.linkedStudentId) {
    const studentSubaccount = accounts.find(acc => acc.role === 'Student' && acc.linkedStudentId === user.linkedStudentId && acc.centralAccountId);
    if (studentSubaccount?.centralAccountId) {
      return accounts.find(acc => acc.id === studentSubaccount.centralAccountId && acc.role === 'School');
    }
  }

  return undefined;
}

function getSchoolSubscriptionExpiry(user: UserAccount, accounts: UserAccount[]): string | undefined {
  const school = getSchoolOwnerAccount(user, accounts);
  return school?.subscriptionExpiry;
}

function getEffectiveSubscriptionExpiry(user: UserAccount, accounts: UserAccount[]): string | undefined {
  if (user.accountType === 'demo' || user.subscriptionPlan === 'demo') {
    return user.subscriptionExpiry;
  }
  const schoolExpiry = getSchoolSubscriptionExpiry(user, accounts);
  return schoolExpiry || user.subscriptionExpiry;
}

function getEffectiveSubscriptionPlan(user: UserAccount, accounts: UserAccount[]): UserAccount['subscriptionPlan'] | undefined {
  if (user.accountType === 'demo' || user.subscriptionPlan === 'demo') return 'demo';
  const school = getSchoolOwnerAccount(user, accounts);
  return school?.subscriptionPlan || user.subscriptionPlan;
}

export function isAccountExpired(acc: UserAccount): boolean {
  if (!acc.subscriptionExpiry) return false;
  return acc.subscriptionExpiry < new Date().toISOString().slice(0, 10);
}

export function daysRemaining(acc: UserAccount): number | null {
  if (!acc.subscriptionExpiry) return null;
  return Math.max(0, Math.ceil(
    (new Date(acc.subscriptionExpiry).getTime() - Date.now()) / 86_400_000
  ));
}

// ── Demo / expiry banner shown inside the app header area ─────────────────
interface DemoExpiryBannerProps {
  currentUser: UserAccount;
  accounts: UserAccount[];
}

export function DemoExpiryBanner({ currentUser, accounts }: DemoExpiryBannerProps) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;
  if (currentUser.role === 'Super Admin') return null;

  const effectiveExpiry = getEffectiveSubscriptionExpiry(currentUser, accounts);
  if (!effectiveExpiry) return null;

  const effectivePlan = getEffectiveSubscriptionPlan(currentUser, accounts);
  const effectiveUser = { ...currentUser, subscriptionExpiry: effectiveExpiry, subscriptionPlan: effectivePlan };

  const days = daysRemaining(effectiveUser);
  const isDemo = effectiveUser.accountType === 'demo' || effectiveUser.subscriptionPlan === 'demo';
  const expired = effectiveExpiry < new Date().toISOString().slice(0, 10);

  // Don't show if plenty of time left (> 7 days) and not demo
  if (!expired && !isDemo && (days ?? 999) > 7) return null;

  if (expired) {
    return (
      <div className="bg-rose-600 text-white px-4 py-2.5 flex items-center justify-between gap-3 text-xs font-black">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            {isDemo
              ? 'Demo account expired. Contact the school admin to get a full subscription.'
              : 'Your subscription has expired. Contact the school administrator to renew access.'}
          </span>
        </div>
        <button onClick={() => setDismissed(true)} className="p-1 hover:bg-rose-500 rounded-lg transition-colors shrink-0">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  // Demo or expiring soon (≤ 7 days)
  const bgClass = isDemo ? 'bg-slate-800 text-slate-100' : 'bg-amber-500 text-white';
  const icon    = isDemo ? <Zap className="w-4 h-4 shrink-0" /> : <Clock className="w-4 h-4 shrink-0" />;

  return (
    <div className={`${bgClass} px-4 py-2 flex items-center justify-between gap-3 text-xs font-black`}>
      <div className="flex items-center gap-2">
        {icon}
        <span>
          {isDemo
            ? `Demo account · expires in ${days} day${days !== 1 ? 's' : ''}. Contact school admin to upgrade.`
            : `Subscription expires in ${days} day${days !== 1 ? 's' : ''} (${effectiveExpiry}). Contact admin to renew.`}
        </span>
      </div>
      <button onClick={() => setDismissed(true)} className="p-1 hover:opacity-70 rounded-lg transition-colors shrink-0">
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

// ── Full-screen expired wall shown after login for expired non-admin users ─
interface SubscriptionExpiredScreenProps {
  currentUser: UserAccount;
  onSignOut: () => void;
}

export function SubscriptionExpiredScreen({ currentUser, onSignOut }: SubscriptionExpiredScreenProps) {
  const isDemo = currentUser.accountType === 'demo' || currentUser.subscriptionPlan === 'demo';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4 font-sans">
      <div className="bg-white border-2 border-slate-900 rounded-3xl shadow-[8px_8px_0px_#0f172a] max-w-md w-full p-8 text-center space-y-6">
        {/* Icon */}
        <div className="flex justify-center">
          <div className={`w-20 h-20 rounded-full flex items-center justify-center border-4 border-slate-900 shadow-[4px_4px_0px_#0f172a] ${isDemo ? 'bg-slate-100' : 'bg-rose-100'}`}>
            {isDemo ? <Zap className="w-10 h-10 text-slate-600" /> : <AlertTriangle className="w-10 h-10 text-rose-600" />}
          </div>
        </div>

        {/* Heading */}
        <div>
          <h2 className="text-2xl font-black text-slate-900">
            {isDemo ? 'Demo Expired' : 'Subscription Expired'}
          </h2>
          <p className="text-slate-500 text-sm mt-2 leading-relaxed">
            {isDemo
              ? 'Your 1-day demo account has expired. Thank you for trying MwanaLearn!'
              : `Your ${currentUser.subscriptionPlan || 'subscription'} plan expired on ${currentUser.subscriptionExpiry}.`}
          </p>
        </div>

        {/* Plan info */}
        <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-4 text-left space-y-2">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Account Details</p>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full ${currentUser.avatarColor} flex items-center justify-center font-black text-sm shrink-0`}>
              {currentUser.initials}
            </div>
            <div>
              <p className="font-black text-slate-900 text-sm">{currentUser.name}</p>
              <p className="text-[10px] text-slate-400 font-mono">{currentUser.email}</p>
            </div>
          </div>
        </div>

        {/* Upgrade plans */}
        <div className="space-y-2 text-left">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Available Plans</p>
          {[
            { plan: 'Basic',    days: 30,  color: 'border-blue-200 bg-blue-50',    badge: 'bg-blue-100 text-blue-700',    icon: '📘' },
            { plan: 'Standard', days: 90,  color: 'border-indigo-200 bg-indigo-50', badge: 'bg-indigo-100 text-indigo-700', icon: '📗' },
            { plan: 'Premium',  days: 365, color: 'border-amber-200 bg-amber-50',   badge: 'bg-amber-100 text-amber-700',   icon: '👑' },
          ].map(p => (
            <div key={p.plan} className={`flex items-center justify-between border-2 ${p.color} rounded-xl px-4 py-2.5`}>
              <div className="flex items-center gap-2">
                <span className="text-base">{p.icon}</span>
                <span className="text-sm font-black text-slate-800">{p.plan}</span>
              </div>
              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${p.badge}`}>{p.days} days</span>
            </div>
          ))}
          <p className="text-[10px] text-slate-400 text-center pt-1">Contact the school administrator to activate a plan.</p>
        </div>

        <button
          onClick={onSignOut}
          className="w-full bg-slate-900 hover:bg-slate-700 text-white border-2 border-slate-900 py-3 rounded-xl text-xs font-black uppercase tracking-widest shadow-[3px_3px_0px_#0f172a] active:shadow-none active:translate-x-[1px] active:translate-y-[1px] transition-all"
        >
          Sign Out
        </button>
      </div>
    </div>
  );
}
