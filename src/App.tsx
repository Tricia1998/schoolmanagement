import React, { useState, useEffect } from "react";
import {
  Send,
  Check,
  X,
  Sparkles,
  UserPlus,
  BookOpen,
  Phone,
  Mail,
  Sliders,
  Search,
  CheckCircle,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronRight,
  ChevronDown,
  ChevronLeft,
  Coins,
  ClipboardList,
  Shield,
  UserCheck,
  RefreshCw,
  FlaskConical,
  Bell,
  LayoutGrid,
  FileText,
  Video,
  Baby,
  DollarSign,
  Upload,
  Fingerprint,
  Database,
  ClipboardCheck,
  Archive,
  Crown,
  Zap,
  Building2,
  Users,
  Calendar,
  Plus,
  Trash2,
  MessageSquare,
  GraduationCap,
  Menu,
} from "lucide-react";

import {
  UserAccount,
  PayFrequency,
  Student,
  Assignment,
  Grade,
  AttendanceRecord,
  CommunicationLog,
  StaffAttendanceRecord,
  Asset,
  LeaveType,
  TimetableDay,
  Subject,
  EmployeeProfile,
  StaffAttendanceStatus,
  LeaveRequest,
  PaymentRequest,
  AttendanceStatus,
} from "./types";

import {
  INITIAL_STUDENTS,
  INITIAL_ASSIGNMENTS,
  INITIAL_GRADES,
  INITIAL_ATTENDANCE,
  INITIAL_COMMUNICATIONS,
  INITIAL_STAFF_ATTENDANCE,
  INITIAL_ASSETS,
} from "./data";

import LoginPortal from "./components/LoginPortal";
import {
  SubscriptionExpiredScreen,
  DemoExpiryBanner,
  isAccountExpired,
} from "./components/SubscriptionBanner";
import type { HomeworkItem as HomeworkItemType } from "./components/HomeworkLibrary";
import ParentPortal from "./components/ParentPortal";
import Dashboard from "./components/Dashboard";
import UnifiedAttendanceModule from "./components/UnifiedAttendanceModule";
import type { Period as UnifiedPeriod } from "./components/UnifiedAttendanceModule";
import AssetRegister from "./components/AssetRegister";
import TimetableModule from "./components/TimetableModule";
import ExamResultsModule from "./components/ExamResultsModule";
import LibraryModule from "./components/LibraryModule";
import PastPapersModule from "./components/PastPapersModule";
import PracticeQuestionsModule from "./components/PracticeQuestionsModule";
import LessonPlanModule from "./components/LessonPlanModule";
import HomeworkLibrary from "./components/HomeworkLibrary";
import ECDModule from "./components/ECDModule";
import LiveTutorialModule from "./components/LiveTutorialModule";
import NoticesModule from "./components/NoticesModule";
import PayrollModule from "./components/PayrollModule";
import NotificationSystem from "./components/NotificationSystem";
import SchoolManager from "./components/SchoolManager";
import ImportModule from "./components/ImportModule";
import DatabaseViewer from "./components/DatabaseViewer";
import BoardingModule from "./components/BoardingModule";
import TransportModule from "./components/TransportModule";

function getSchoolOwnerAccount(
  user: UserAccount,
  accounts: UserAccount[],
): UserAccount | undefined {
  if (user.centralAccountId) {
    // First check registered schools registry (new system)
    // Then fall back to accounts with School role (legacy)
    const school = accounts.find(
      (acc) => acc.id === user.centralAccountId,
    );
    if (school) return school;
  }

  if (user.linkedStudentId) {
    const studentSubaccount = accounts.find(
      (acc) =>
        acc.role === "Student" &&
        acc.linkedStudentId === user.linkedStudentId &&
        acc.centralAccountId,
    );
    if (studentSubaccount?.centralAccountId) {
      return accounts.find(
        (acc) =>
          acc.id === studentSubaccount.centralAccountId &&
          acc.role === "School",
      );
    }
  }

  return undefined;
}

function getSchoolSubscriptionExpiry(
  user: UserAccount,
  accounts: UserAccount[],
): string | undefined {
  const school = getSchoolOwnerAccount(user, accounts);
  return school?.subscriptionExpiry;
}

function getEffectiveSubscriptionExpiry(
  user: UserAccount,
  accounts: UserAccount[],
): string | undefined {
  if (user.accountType === "demo" || user.subscriptionPlan === "demo") {
    return user.subscriptionExpiry;
  }

  const schoolExpiry = getSchoolSubscriptionExpiry(user, accounts);
  return schoolExpiry || user.subscriptionExpiry;
}

function getEffectiveSubscriptionPlan(
  user: UserAccount,
  accounts: UserAccount[],
): UserAccount["subscriptionPlan"] | undefined {
  if (user.accountType === "demo" || user.subscriptionPlan === "demo")
    return "demo";
  const school = getSchoolOwnerAccount(user, accounts);
  return school?.subscriptionPlan || user.subscriptionPlan;
}

function getAccountWithEffectiveSubscription(
  user: UserAccount,
  accounts: UserAccount[],
): UserAccount {
  return {
    ...user,
    subscriptionExpiry: getEffectiveSubscriptionExpiry(user, accounts),
    subscriptionPlan: getEffectiveSubscriptionPlan(user, accounts),
  };
}

function normalizeCapturedAccounts(accounts: UserAccount[]): UserAccount[] {
  return accounts.map((acc) =>
    getAccountWithEffectiveSubscription(acc, accounts),
  );
}

function buildEffectiveCurrentUser(
  user: UserAccount,
  accounts: UserAccount[],
): UserAccount {
  return getAccountWithEffectiveSubscription(user, accounts);
}

import { setActiveSchoolId, initActiveSchoolId, getActiveSchoolId } from './apiFetch';

// ── ReceiptViewer — lazy-loads receipt from server on first expand ──────────
function ReceiptViewer({ paymentId, fileName, mimeType, cachedDataUrl }: {
  paymentId: string; fileName?: string; mimeType?: string; cachedDataUrl?: string;
}) {
  const [dataUrl, setDataUrl] = React.useState<string | null>(cachedDataUrl ?? null);
  const [loading, setLoading] = React.useState(false);
  const [expanded, setExpanded] = React.useState(false);
  const [err, setErr] = React.useState('');

  const load = async () => {
    if (dataUrl) { setExpanded(true); return; }
    setLoading(true); setErr('');
    try {
      const res = await fetch(`/api/payment-requests/${paymentId}/receipt`);
      const json = await res.json();
      if (json.receiptDataUrl) { setDataUrl(json.receiptDataUrl); setExpanded(true); }
      else setErr('Receipt file not found.');
    } catch { setErr('Could not load receipt.'); }
    finally { setLoading(false); }
  };

  const isImage = mimeType?.startsWith('image/') || fileName?.match(/\.(png|jpe?g|gif|bmp)$/i);
  const isPdf   = mimeType === 'application/pdf' || fileName?.match(/\.pdf$/i);

  return (
    <div className="mt-3">
      {!expanded ? (
        <button onClick={load} disabled={loading}
          className="flex items-center gap-2 text-xs font-black text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-3 py-2 rounded-xl transition-all disabled:opacity-50">
          {loading
            ? <><div className="w-3.5 h-3.5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" /> Loading receipt…</>
            : <>📎 View Receipt{fileName ? `: ${fileName}` : ''}</>}
        </button>
      ) : (
        <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-black text-indigo-800 uppercase tracking-widest">Proof of Payment</p>
            <button onClick={() => setExpanded(false)} className="text-[10px] text-indigo-500 underline font-black">Hide</button>
          </div>
          {dataUrl && isImage && <img src={dataUrl} alt={fileName ?? 'Receipt'} className="max-w-full rounded-lg border border-indigo-300" />}
          {dataUrl && isPdf && (
            <button onClick={() => {
              // Chrome blocks data: URIs for PDFs — convert to blob URL instead
              const b64 = dataUrl.split(',')[1];
              const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
              const blob = new Blob([bytes], { type: 'application/pdf' });
              const url  = URL.createObjectURL(blob);
              const a    = window.open(url, '_blank');
              // Revoke after a short delay to allow the tab to load
              setTimeout(() => URL.revokeObjectURL(url), 30000);
            }} className="text-indigo-700 underline text-xs font-black">
              Open PDF — {fileName}
            </button>
          )}
          {dataUrl && !isImage && !isPdf && <a href={dataUrl} download={fileName ?? 'receipt'} className="text-indigo-700 underline text-xs font-black">Download — {fileName}</a>}
        </div>
      )}
      {err && <p className="text-xs text-red-600 font-black mt-1">{err}</p>}
    </div>
  );
}

export default function App() {
  // Navigation
  const [activeTab, setActiveTab] = useState<string>("dashboard");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [accountsPageTab, setAccountsPageTab] = useState<
    "accounts" | "leave-requests"
  >("accounts");
  // Initialize activeTerm from localStorage or default to 'Term 1'
  const [activeTerm, setActiveTerm] = useState<"Term 1" | "Term 2" | "Term 3">(
    () => {
      const saved = localStorage.getItem("activeTerm");
      return saved === "Term 1" || saved === "Term 2" || saved === "Term 3"
        ? saved
        : "Term 1";
    },
  );

  // Database presence states
  const [dbStatus, setDbStatus] = useState<{
    connected: boolean;
    host: string;
    database: string;
  } | null>(null);
  const [isLoadingData, setIsLoadingData] = useState(true);

  // Database dynamic connection config modal states
  const [isDbModalOpen, setIsDbModalOpen] = useState(false);
  const [dbConfigForm, setDbConfigForm] = useState({
    host: "localhost",
    port: "3306",
    user: "root",
    password: "",
    database: "mwanalearn",
  });
  const [dbErrorMsg, setDbErrorMsg] = useState<string | null>(null);
  const [isTestingDb, setIsTestingDb] = useState(false);

  // Multi-Account System States
  const [accounts, setAccounts] = useState<UserAccount[]>(() => {
    try {
      const saved = localStorage.getItem("sms_accounts");
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });
  const [currentUser, setCurrentUser] = useState<UserAccount>(() => {
    try {
      const saved = localStorage.getItem("sms_current_user");
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      id: "acc_superadmin",
      name: "Super Admin",
      role: "Super Admin",
      initials: "SA",
      avatarColor: "bg-fuchsia-700 text-white ring-2 ring-fuchsia-300",
      email: "admin@admin.com",
    };
  });
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem("sms_is_logged_in") === "true";
  });

  // Account Switching & Dropdown UI states
  const [isAccountDropdownOpen, setIsAccountDropdownOpen] = useState(false);
  const [isAddingNewAccount, setIsAddingNewAccount] = useState(false);
  const [newAccountForm, setNewAccountForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "Parent" as
      | "Super Admin"
      | "School"
      | "School Admin"
      | "Administrator"
      | "Teacher"
      | "Student"
      | "Accountant"
      | "Parent"
      | "Librarian",
    centralAccountId: "",
    linkedStudentId: "",
    subjectArea: "Mathematics",
    position: "",
    department: "",
    hireDate: "2026-01-01",
    salary: 0,
    payFrequency: "Monthly" as PayFrequency,
    leaveBalance: 0,
    performanceRating: 4,
    performanceNotes: "",
  });

  const allRoleOptions: UserAccount["role"][] = [
    "Super Admin",
    "School",
    "School Admin",
    "Administrator",
    "Teacher",
    "Student",
    "Accountant",
    "Parent",
    "Librarian",
  ];

  const availableRoleOptions =
    currentUser.role === "School Admin"
      ? ([
          "School Admin",
          "Administrator",
          "Teacher",
          "Librarian",
          "Accountant",
          "Parent",
          "Student",
        ] as UserAccount["role"][])
      : allRoleOptions;

  // Printer System States
  const [printDoc, setPrintDoc] = useState<{
    type: "results" | "invoice" | "class-report" | "billing-ledger";
    studentId?: string;
  } | null>(null);

  // Persistence Key States
  const [students, setStudents] = useState<Student[]>([]);
  const [paymentRequests, setPaymentRequests] = useState<PaymentRequest[]>([]);
  const [feesFilter, setFeesFilter] = useState<"all" | "paid" | "arrears">(
    "all",
  );
  const [feesSearchQuery, setFeesSearchQuery] = useState("");
  const [selectedFeesStudentId, setSelectedFeesStudentId] = useState<
    string | null
  >(null);
  const [payAmountInput, setPayAmountInput] = useState<string>("500");
  const [billingAmountInput, setBillingAmountInput] = useState<string>("0");
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [communications, setCommunications] = useState<CommunicationLog[]>([]);
  const [staffAttendance, setStaffAttendance] = useState<
    StaffAttendanceRecord[]
  >([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [homework, setHomework] = useState<HomeworkItemType[]>([]);
  // Registered schools from the schools registry (loaded for school selector UI)
  const [registeredSchools, setRegisteredSchools] = useState<Array<{id:string;name:string;plan:string;status:string}>>([]);
  const [periods, setPeriods] = useState<UnifiedPeriod[]>([]);

  // Staff Management Modal States
  const [leaveRequestModal, setLeaveRequestModal] = useState<{
    open: boolean;
    employeeId: string;
    startDate: string;
    endDate: string;
    type: LeaveType;
    reason: string;
  } | null>(null);
  const [timetableModal, setTimetableModal] = useState<{
    open: boolean;
    employeeId: string;
    subject: string;
    day: TimetableDay;
    startTime: string;
    endTime: string;
    room: string;
  } | null>(null);
  const [performanceModal, setPerformanceModal] = useState<{
    open: boolean;
    employeeId: string;
    rating: number;
    notes: string;
  } | null>(null);

  // Database Sync write API helpers
  const saveStudent = async (s: Student) => {
    try {
      await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(s),
      });
    } catch (e) {
      console.error("Failed database push: student table", e);
    }
  };

  const savePaymentRequest = async (request: PaymentRequest) => {
    try {
      await fetch("/api/payment-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });
    } catch (e) {
      console.error("Failed database push: payment request table", e);
    }
  };

  const submitPaymentRequest = (
    studentId: string,
    amount: number,
    receiptFileName: string | undefined,
    receiptDataUrl: string | undefined,
    receiptMimeType: string | undefined,
    note: string,
    submittedBy: string,
    submittedByName: string,
  ) => {
    const newRequest: PaymentRequest = {
      id: `payment_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      studentId,
      submittedBy,
      submittedByName,
      amount,
      receiptFileName,
      receiptMimeType,
      receiptDataUrl,
      note,
      status: "Pending",
      submittedAt: new Date().toISOString(),
    };
    setPaymentRequests((prev) => [newRequest, ...prev]);
    setTimeout(() => savePaymentRequest(newRequest), 0);
  };

  const handlePaymentRequestDecision = (
    requestId: string,
    decision: "Approved" | "Declined",
    reviewerId: string,
    reviewerName: string,
    reviewNote?: string,
  ) => {
    const request = paymentRequests.find((r) => r.id === requestId);
    if (!request) return;

    const updatedRequest: PaymentRequest = {
      ...request,
      status: decision,
      reviewedAt: new Date().toISOString(),
      reviewedBy: reviewerName,
      reviewNote,
    };

    setPaymentRequests((prev) =>
      prev.map((r) => (r.id !== requestId ? r : updatedRequest)),
    );
    savePaymentRequest(updatedRequest);

    if (decision === "Approved") {
      setStudents((prev) =>
        prev.map((student) => {
          if (student.id !== request.studentId) return student;
          const updatedPaid = Math.min(
            (student.paidFees || 0) + request.amount,
            student.totalFees || 0,
          );
          const updatedStudent = { ...student, paidFees: updatedPaid };
          saveStudent(updatedStudent);
          return updatedStudent;
        }),
      );
    }
  };

  const isReceiptImage = (mimeType?: string, fileName?: string) => {
    return Boolean(
      mimeType?.startsWith("image/") ||
      fileName?.match(/\.(png|jpe?g|gif|bmp)$/i),
    );
  };

  const renderReceiptPreview = (req: PaymentRequest) => {
    // receiptDataUrl is no longer in load-all — it's fetched on demand
    // Use the ReceiptViewer component which lazy-loads from the server
    if (!req.receiptFileName && !req.receiptMimeType) return null;
    return <ReceiptViewer paymentId={req.id} fileName={req.receiptFileName ?? undefined} mimeType={req.receiptMimeType ?? undefined} cachedDataUrl={req.receiptDataUrl ?? undefined} />;
  };

  const deleteStudent = async (id: string) => {
    try {
      await fetch(`/api/students/${id}`, { method: "DELETE" });
    } catch (e) {
      console.error("Failed database delete: student table", e);
    }
  };

  const saveAssignment = async (a: Assignment) => {
    try {
      await fetch("/api/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(a),
      });
    } catch (e) {
      console.error("Failed database push: assignment table", e);
    }
  };

  const deleteAssignment = async (id: string) => {
    try {
      await fetch(`/api/assignments/${id}`, { method: "DELETE" });
    } catch (e) {
      console.error("Failed database delete: assignment table", e);
    }
  };

  const saveGrade = async (g: Grade) => {
    try {
      await fetch("/api/grades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(g),
      });
    } catch (e) {
      console.error("Failed database push: grades table", e);
    }
  };

  const saveAttendance = async (att: AttendanceRecord) => {
    try {
      await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(att),
      });
    } catch (e) {
      console.error("Failed database push: attendance table", e);
    }
  };

  const saveCommunication = async (com: CommunicationLog) => {
    try {
      await fetch("/api/communications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(com),
      });
    } catch (e) {
      console.error("Failed database push: communications table", e);
    }
  };

  const saveAccount = async (acc: UserAccount) => {
    try {
      await fetch("/api/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(acc),
      });
    } catch (e) {
      console.error("Failed database push: accounts table", e);
    }
  };

  const saveStaffAttendance = async (record: StaffAttendanceRecord) => {
    try {
      await fetch("/api/staff-attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
      });
    } catch (e) {
      console.error("Failed database push: staff attendance table", e);
    }
  };

  const saveAsset = async (asset: Asset) => {
    try {
      const res = await fetch("/api/assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(asset),
      });
      const data = await res.json();
      // When DB is connected it returns a DB-assigned numeric id.
      // Sync it back into state so subsequent edits/deletes use the right id.
      if (data?.item?.id && String(data.item.id) !== String(asset.id)) {
        setAssets((prev) =>
          prev.map((a) =>
            a.id === asset.id ? { ...a, id: String(data.item.id) } : a,
          ),
        );
      }
    } catch (e) {
      console.error("Failed database push: assets table", e);
    }
  };

  const handleTestAndSaveDb = async () => {
    setIsTestingDb(true);
    setDbErrorMsg(null);
    try {
      const response = await fetch("/api/config-db", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dbConfigForm),
      });
      const data = await response.json();
      if (data.connected) {
        setDbStatus({
          connected: true,
          host: data.host,
          database: data.database,
        });
        alert(
          `✅ Connected successfully to active MySQL Database! Host details: ${data.host}, Database: ${data.database}\n\nSchool rosters are now synchronized with your local SQL Server instance.`,
        );
        setIsDbModalOpen(false);
        // Refresh to instantly load-all from the active physical SQL server
        window.location.reload();
      } else {
        setDbErrorMsg(
          data.error ||
            "Database connection failed. Ensure MariaDB/MySQL is running and inputs are correct.",
        );
        setDbStatus({
          connected: false,
          host: dbConfigForm.host,
          database: dbConfigForm.database,
        });
      }
    } catch (err: any) {
      setDbErrorMsg(
        err.message || "Failed to make connectivity check request.",
      );
    } finally {
      setIsTestingDb(false);
    }
  };

  // Lock body scroll when mobile sidebar drawer is open
  React.useEffect(() => {
    if (mobileSidebarOpen) {
      document.body.classList.add('sidebar-open');
    } else {
      document.body.classList.remove('sidebar-open');
    }
    return () => document.body.classList.remove('sidebar-open');
  }, [mobileSidebarOpen]);

  // Primary Database Loader
  useEffect(() => {
    // ── Version-based localStorage flush ──────────────────────────────────
    // Bumping this version clears all cached placeholder data from old sessions.
    const DATA_VERSION = "v4_superadmin_pass";
    if (localStorage.getItem("sms_data_version") !== DATA_VERSION) {
      [
        "sms_students",
        "sms_assignments",
        "sms_grades",
        "sms_attendance",
        "sms_communications",
      ].forEach((k) => localStorage.removeItem(k));
      localStorage.setItem("sms_data_version", DATA_VERSION);
    }

    // ── Seed Super Admin password ──────────────────────────────────────────
    // Always ensure the Super Admin default password is set.
    // If the admin has changed it via reset-password, their custom value stays.
    const superAdminKey = "sms_password_admin@admin.com";
    if (!localStorage.getItem(superAdminKey)) {
      localStorage.setItem(superAdminKey, "admin@123");
    }

    async function initPlatformState() {
      try {
        const response = await fetch("/api/load-all");
        const data = await response.json();

        // Sync the active school ID silently — this confirms the current
        // school identity but does NOT trigger a reload.
        if (data.schoolId) {
          initActiveSchoolId(data.schoolId);
        }

        if (data) {
          if (data.students !== undefined) setStudents(data.students);
          if (data.assignments !== undefined) setAssignments(data.assignments);
          if (data.grades !== undefined) setGrades(data.grades);
          if (data.attendance !== undefined) setAttendance(data.attendance);
          if (data.communications !== undefined)
            setCommunications(data.communications);
          if (data.paymentRequests !== undefined)
            setPaymentRequests(data.paymentRequests);
          if (data.staffAttendance !== undefined)
            setStaffAttendance(data.staffAttendance);
          if (data.assets !== undefined) setAssets(data.assets);
          if (data.homework !== undefined) setHomework(data.homework);

          // Load registered schools for the school selector UI
          // Use the platform admin key from localStorage if available
          try {
            const platformKey = localStorage.getItem('sms_platform_key') || 'mwanalearn-platform-admin';
            const schoolsRes = await fetch('/api/schools', { headers: { 'x-platform-key': platformKey } });
            const schoolsData = await schoolsRes.json();
            if (schoolsData.success && schoolsData.schools) {
              setRegisteredSchools(schoolsData.schools.filter((s: any) => s.status === 'active'));
            }
          } catch { /* non-critical — school selector will just be empty */ }

          // Seed account passwords from the server into localStorage so login works
          // on any browser without needing the admin to manually set them.
          try {
            const pwRes = await fetch('/api/account-passwords');
            const pwData = await pwRes.json();
            if (pwData.success && pwData.passwords) {
              Object.entries(pwData.passwords).forEach(([email, password]) => {
                const key = 'sms_password_' + email.toLowerCase();
                if (!localStorage.getItem(key)) {
                  localStorage.setItem(key, password as string);
                }
              });
            }
          } catch { /* non-critical */ }
          if (data.accounts !== undefined) {
            const loadedAccounts = normalizeCapturedAccounts(data.accounts);
            setAccounts(loadedAccounts);
            // Restore the previously active user from localStorage
            const savedUser = localStorage.getItem("sms_current_user");
            if (savedUser) {
              try {
                const parsed = JSON.parse(savedUser);
                const stillExists = loadedAccounts.find(
                  (a: any) => a.id === parsed.id,
                );
                if (stillExists) {
                  // Use the fresh DB copy so profile changes are reflected
                  setCurrentUser(stillExists);
                }
                // If not found in DB accounts, keep the localStorage version as-is
                // (do NOT fall back to accounts[0] — that would switch the user)
              } catch (parseErr) {
                // JSON parse failed — only then fall back to first account
                if (loadedAccounts.length > 0)
                  setCurrentUser(loadedAccounts[0]);
              }
            }
            // If nothing was saved at all, keep the default initial state
          }

          setDbStatus({
            connected: data.connected,
            host: data.host || "localhost",
            database: data.database || "mwanalearn",
          });
          if (data.host) {
            setDbConfigForm({
              host: data.host,
              port: String(data.port || "3306"),
              user: data.user || "root",
              password: "",
              database: data.database || "mwanalearn",
            });
          }
        }
      } catch (err) {
        console.error(
          "Failed to connect to full-stack loaders, starting fallback system state:",
          err,
        );
        // Fallback states load
        setStudents(INITIAL_STUDENTS);
        setAssignments(INITIAL_ASSIGNMENTS);
        setGrades(INITIAL_GRADES);
        setAttendance(INITIAL_ATTENDANCE);
        setCommunications(INITIAL_COMMUNICATIONS);
        // Restore cached accounts from localStorage so locally created admin accounts survive updates.
        try {
          const cachedAccounts = localStorage.getItem("sms_accounts");
          if (cachedAccounts) setAccounts(JSON.parse(cachedAccounts));
        } catch {
          /* ignore parse errors */
        }
        // Restore assets from localStorage cache if available
        try {
          const cachedAssets = localStorage.getItem("sms_assets");
          if (cachedAssets) setAssets(JSON.parse(cachedAssets));
        } catch {
          /* ignore parse errors */
        }
      } finally {
        setIsLoadingData(false);
      }
    }
    initPlatformState();
  }, []);

  // Reload data when the user switches to a DIFFERENT school account.
  // Re-fetches load-all with the new school ID instead of reloading the page.
  useEffect(() => {
    const handleSchoolChange = async (e: Event) => {
      const newId = (e as CustomEvent).detail;
      if (!newId) return;
      setIsLoadingData(true);
      try {
        const response = await fetch('/api/load-all');
        const data = await response.json();
        if (data) {
          if (data.students   !== undefined) setStudents(data.students);
          if (data.grades     !== undefined) setGrades(data.grades);
          if (data.attendance !== undefined) setAttendance(data.attendance);
          if (data.assignments!== undefined) setAssignments(data.assignments);
          if (data.communications !== undefined) setCommunications(data.communications);
          if (data.assets     !== undefined) setAssets(data.assets);
          if (data.homework   !== undefined) setHomework(data.homework);
          if (data.accounts   !== undefined) {
            const loaded = normalizeCapturedAccounts(data.accounts);
            setAccounts(loaded);
          }
        }
      } catch (e) {
        console.error('School switch reload failed', e);
      } finally {
        setIsLoadingData(false);
        setActiveTab('dashboard');
      }
    };
    window.addEventListener('schoolIdChanged', handleSchoolChange);
    return () => window.removeEventListener('schoolIdChanged', handleSchoolChange);
  }, []);

  // Save changes back to localStorage automatically for second-tier fallback redundancy
  useEffect(() => {
    if (accounts.length > 0) {
      localStorage.setItem("sms_accounts", JSON.stringify(accounts));
    }
  }, [accounts]);

  useEffect(() => {
    localStorage.setItem("sms_current_user", JSON.stringify(currentUser));
  }, [currentUser]);

  useEffect(() => {
    if (students.length > 0) {
      localStorage.setItem("sms_students", JSON.stringify(students));
    }
  }, [students]);

  useEffect(() => {
    if (assignments.length > 0) {
      localStorage.setItem("sms_assignments", JSON.stringify(assignments));
    }
  }, [assignments]);

  useEffect(() => {
    if (grades.length > 0) {
      localStorage.setItem("sms_grades", JSON.stringify(grades));
    }
  }, [grades]);

  useEffect(() => {
    if (attendance.length > 0) {
      localStorage.setItem("sms_attendance", JSON.stringify(attendance));
    }
  }, [attendance]);

  useEffect(() => {
    if (communications.length > 0) {
      localStorage.setItem(
        "sms_communications",
        JSON.stringify(communications),
      );
    }
  }, [communications]);

  useEffect(() => {
    if (paymentRequests.length > 0) {
      localStorage.setItem(
        "sms_payment_requests",
        JSON.stringify(paymentRequests),
      );
    }
  }, [paymentRequests]);

  useEffect(() => {
    if (staffAttendance.length > 0) {
      localStorage.setItem(
        "sms_staffAttendance",
        JSON.stringify(staffAttendance),
      );
    }
  }, [staffAttendance]);

  useEffect(() => {
    if (assets.length > 0) {
      localStorage.setItem("sms_assets", JSON.stringify(assets));
    }
  }, [assets]);

  // ── Active school ID (drives all client-side filtering) ───────────────────
  // This is the schoolId sent as X-School-ID on every API request.
  // All data arriving from load-all is already server-scoped by this value.
  // Client-side derived views use it as the source of truth for filtering.
  const activeSchoolId = getActiveSchoolId() || 'default';

  const schoolSubaccountMap = accounts.reduce<Record<string, UserAccount[]>>(
    (map, user) => {
      if (user.centralAccountId) {
        if (!map[user.centralAccountId]) map[user.centralAccountId] = [];
        map[user.centralAccountId].push(user);
      }
      return map;
    },
    {},
  );

  const visibleAccounts =
    currentUser.role === "School Admin" && currentUser.centralAccountId
      ? accounts.filter(
          (acc) =>
            acc.id === currentUser.centralAccountId ||
            acc.id === currentUser.id ||
            acc.centralAccountId === currentUser.centralAccountId ||
            (acc as any).schoolId === activeSchoolId,
        )
      : currentUser.role === "Super Admin" || currentUser.role === "Administrator"
        ? accounts
        : accounts.filter(
            (acc) =>
              !(acc as any).schoolId ||
              (acc as any).schoolId === activeSchoolId,
          );

  const visiblePaymentRequests =
    currentUser.role === "School Admin" && currentUser.centralAccountId
      ? paymentRequests.filter((req) => {
          const submitter = accounts.find((acc) => acc.id === req.submittedBy);
          return (
            submitter?.centralAccountId === currentUser.centralAccountId ||
            (submitter as any)?.schoolId === activeSchoolId
          );
        })
      : paymentRequests;

  // ── School-scoped filtering ────────────────────────────────────────────────
  // Since load-all is already server-scoped by activeSchoolId (via X-School-ID
  // header), all state arrays contain only this school's data. The helpers
  // below provide an extra client-side guard for edge cases (e.g. cached data
  // from a previous session) and for the "Only My School" checkbox.

  const isSchoolScopedUser =
    currentUser.role !== "Super Admin" &&
    currentUser.role !== "Administrator";

  // A student belongs to the current school if its schoolId matches, or
  // (legacy) if its centralAccountId matches, or if a linked account does.
  const isStudentInCurrentSchool = (student: Student) => {
    // Primary: server-stamped schoolId (new records)
    const studentSchoolId = (student as any).schoolId;
    if (studentSchoolId) return studentSchoolId === activeSchoolId;
    // Legacy fallback: centralAccountId chain
    if (currentUser.centralAccountId) {
      const studentCentral = (student as any).centralAccountId;
      if (studentCentral) return studentCentral === currentUser.centralAccountId;
      return accounts.some(
        (acc) =>
          acc.linkedStudentId === student.id &&
          acc.centralAccountId === currentUser.centralAccountId,
      );
    }
    // Super Admin / Administrator — see everything
    return true;
  };

  const visibleStudents = isSchoolScopedUser
    ? students.filter(isStudentInCurrentSchool)
    : students;

  const [showOnlyMySchool, setShowOnlyMySchool] = useState<boolean>(false);

  // studentsForView: what the roster and gradebook iterate over
  const studentsForView = showOnlyMySchool
    ? students.filter(isStudentInCurrentSchool)
    : isSchoolScopedUser
      ? visibleStudents
      : students;

  const gradesForView = isSchoolScopedUser
    ? grades.filter((g) => {
        const student = students.find((s) => s.id === g.studentId);
        return student ? isStudentInCurrentSchool(student) : false;
      })
    : grades;

  const attendanceForView = isSchoolScopedUser
    ? attendance.filter((a) => {
        const student = students.find((s) => s.id === a.studentId);
        return student ? isStudentInCurrentSchool(student) : false;
      })
    : attendance;

  const communicationsForView = isSchoolScopedUser
    ? communications.filter((c) => {
        const student = students.find((s) => s.id === c.studentId);
        return student ? isStudentInCurrentSchool(student) : false;
      })
    : communications;

  const assignmentsForView = isSchoolScopedUser
    ? (() => {
        const asgIds = new Set(gradesForView.map((g) => g.assignmentId));
        const filtered = assignments.filter((a) => asgIds.has(a.id));
        return filtered.length > 0 ? filtered : assignments;
      })()
    : assignments;

  const homeworkForView = isSchoolScopedUser
    ? homework.filter((h) => {
        const hwSchoolId = (h as any).schoolId;
        if (hwSchoolId) return hwSchoolId === activeSchoolId;
        // Legacy fallback
        if (h.centralAccountId && currentUser.centralAccountId)
          return h.centralAccountId === currentUser.centralAccountId;
        const teacher = accounts.find((acc) => acc.id === h.teacherId);
        return teacher?.centralAccountId === currentUser.centralAccountId;
      })
    : homework;

  const visibleAssets = isSchoolScopedUser
    ? assets.filter((asset) => {
        const assetSchoolId = (asset as any).schoolId;
        if (assetSchoolId) return assetSchoolId === activeSchoolId;
        // Legacy: try assigned account
        if (!asset.assignedTo) return true; // unassigned assets visible to all
        const acc = accounts.find((a) => a.id === asset.assignedTo);
        return !acc || acc.centralAccountId === currentUser.centralAccountId;
      })
    : assets;

  const staffAttendanceForView = isSchoolScopedUser
    ? staffAttendance.filter((sA) => {
        const saSchoolId = (sA as any).schoolId;
        if (saSchoolId) return saSchoolId === activeSchoolId;
        const acc = accounts.find((a) => a.id === sA.employeeId);
        return !acc || acc.centralAccountId === currentUser.centralAccountId;
      })
    : staffAttendance;

  // School accounts count now comes from the registered schools registry
  const visibleSchoolAccountsCount = registeredSchools.length;
  const visibleSubaccountCount =
    currentUser.role === "School Admin" && currentUser.centralAccountId
      ? accounts.filter((a) => a.centralAccountId === currentUser.centralAccountId).length
      : currentUser.role === "Administrator" && (currentUser as any).schoolId
        ? accounts.filter((a) => (a as any).schoolId === (currentUser as any).schoolId).length
        : Object.values(schoolSubaccountMap).reduce((sum, list) => sum + list.length, 0);

  // General App Settings & Search States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubjectFilter, setSelectedSubjectFilter] =
    useState<string>("All");
  const [attendanceDate, setAttendanceDate] = useState<string>("2026-05-28"); // Default current target date

  // Student Pagination & Filtering States
  const [studentsCurrentPage, setStudentsCurrentPage] = useState(1);
  const [studentsPerPage, setStudentsPerPage] = useState(10);
  const [studentsGradeFilter, setStudentsGradeFilter] = useState<string>("All");
  const [studentsStatusFilter, setStudentsStatusFilter] =
    useState<string>("All");
  const [studentsGenderFilter, setStudentsGenderFilter] =
    useState<string>("All");
  const [studentsSortBy, setStudentsSortBy] = useState<
    "name" | "grade" | "average" | "fees"
  >("name");
  const [studentsSortOrder, setStudentsSortOrder] = useState<"asc" | "desc">(
    "asc",
  );

  // Add Student Form States
  const [isAddingStudent, setIsAddingStudent] = useState(false);
  const [newStudent, setNewStudent] = useState({
    name: "",
    gradeLevel: "Grade 1",
    gender: "Female",
    parentName: "",
    parentEmail: "",
    parentPhone: "",
    status: "Active" as "Active" | "Transferred" | "Graduated" | "Withdrawn",
    allergies: "",
    medicalConditions: "",
    emergencyContact: "",
  });
  const [isAddingAssignment, setIsAddingAssignment] = useState(false);
  const [newAssignment, setNewAssignment] = useState({
    subject: "Mathematics" as Subject,
    title: "",
    dueDate: "2026-05-29",
    maxPoints: 100,
  });

  // AI draft states
  const [commStudentId, setCommStudentId] = useState<string>("");
  const [commCategory, setCommCategory] = useState<
    "performance" | "attendance" | "behavior" | "announcement"
  >("performance");
  const [commTone, setCommTone] = useState<
    "encouraging" | "firm" | "informative" | "celebratory"
  >("encouraging");
  const [commTeacherNotes, setCommTeacherNotes] = useState<string>("");
  const [isDrafting, setIsDrafting] = useState<boolean>(false);
  const [draftedSubject, setDraftedSubject] = useState<string>("");
  const [draftedBody, setDraftedBody] = useState<string>("");
  const [draftMode, setDraftMode] = useState<"ai" | "fallback" | null>(null);
  const [draftError, setDraftError] = useState<string>("");
  const [draftWarning, setDraftWarning] = useState<string>("");

  // Auto-set parent details when commStudentId changes
  const activeCommStudent = students.find((s) => s.id === commStudentId);

  // Quick navigation helpers that can preconnect configurations
  const startCommunicationForStudent = (
    studentId: string,
    category:
      | "performance"
      | "attendance"
      | "behavior"
      | "announcement" = "performance",
  ) => {
    setCommStudentId(studentId);
    setCommCategory(category);
    // Auto-generate some baseline notes
    const student = students.find((s) => s.id === studentId);
    if (student) {
      if (category === "attendance") {
        const studentAbsences = attendance.filter(
          (a) => a.studentId === studentId && a.status === "Absent",
        );
        setCommTeacherNotes(
          `Absent incidents count: ${studentAbsences.length}. Please verify verification note.`,
        );
      } else if (category === "performance") {
        const studentGPA = calculateStudentAverage(studentId);
        setCommTeacherNotes(
          `Current grade status average: ${studentGPA}%. Standard homework submission check.`,
        );
      } else {
        setCommTeacherNotes("");
      }
    }
    setDraftedSubject("");
    setDraftedBody("");
    setDraftError("");
    setDraftWarning("");
    setActiveTab("communications");
  };

  // Account System Operations
  const getNextEmployeeNumber = () => {
    const employeeNumbers = accounts
      .map((acc) => acc.employeeProfile?.employeeNumber)
      .filter(Boolean)
      .map((num) => parseInt(num!.replace(/\D/g, ""), 10))
      .filter((n) => !isNaN(n));
    const next =
      employeeNumbers.length > 0 ? Math.max(...employeeNumbers) + 1 : 1;
    return `EMP${String(next).padStart(4, "0")}`;
  };

  const getPayrollAmount = (profile?: EmployeeProfile) => {
    if (!profile) return 0;
    switch (profile.payFrequency) {
      case "Weekly":
        return Math.round(profile.salary / 4);
      case "Bi-Weekly":
        return Math.round(profile.salary / 2);
      default:
        return profile.salary;
    }
  };

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();

    // Super Admin, Administrator, and School Admin can all create accounts
    const canCreate = ["Super Admin", "Administrator", "School Admin"].includes(currentUser.role);
    if (!canCreate) {
      alert("Access denied. Only Administrators and School Admins can create and allocate user roles.");
      return;
    }
    if (!newAccountForm.name || !newAccountForm.email) {
      alert("Please provide both display name and login email.");
      return;
    }

    // School-scoped roles cannot create Super Admin accounts
    const isSchoolLevel = currentUser.role === "School Admin" || 
      (currentUser.role === "Administrator" && !!(currentUser as any).schoolId);
    if (isSchoolLevel && ["School", "Super Admin"].includes(newAccountForm.role)) {
      alert("School admins may only create users tied to their own school. Choose a school-scoped role to continue.");
      return;
    }

    // Derive the school ID from the current user — covers all non-Super Admin roles
    const currentSchoolId =
      currentUser.schoolId ||
      (currentUser as any).schoolId ||
      currentUser.centralAccountId ||
      activeSchoolId ||
      undefined;

    const selectedCentralAccountId = ["School", "Super Admin"].includes(newAccountForm.role)
      ? ""
      : newAccountForm.centralAccountId || currentSchoolId || "";

    if (!["School", "Super Admin"].includes(newAccountForm.role)) {
      // Only Super Admin needs to explicitly pick a school — everyone else is auto-scoped
      if (currentUser.role === "Super Admin" && !selectedCentralAccountId) {
        alert("Please select the owning school account for this user.");
        return;
      }
    }

    if (["Parent", "Student"].includes(newAccountForm.role)) {
      if (!newAccountForm.linkedStudentId) {
        alert("Please choose a student record to link with this account.");
        return;
      }
    }

    // Validate password for all created accounts
    if (!newAccountForm.password || newAccountForm.password.length < 6) {
      alert(
        "All chosen accounts must have a secure password (minimum 6 characters).",
      );
      return;
    }

    const emailLower = newAccountForm.email.trim().toLowerCase();
    if (accounts.some((a) => a.email.trim().toLowerCase() === emailLower)) {
      alert(
        "An account with this email already exists. Please use a different email address.",
      );
      return;
    }

    const accountId = "acc_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const parts = newAccountForm.name.trim().split(" ");
    const initials =
      parts
        .map((p) => p[0])
        .join("")
        .toUpperCase()
        .slice(0, 2) || "US";

    const colors = [
      "bg-indigo-600 text-white ring-2 ring-indigo-300",
      "bg-emerald-600 text-white ring-2 ring-emerald-300",
      "bg-amber-600 text-white ring-2 ring-amber-300",
      "bg-rose-600 text-white ring-2 ring-rose-300",
      "bg-purple-600 text-white ring-2 ring-purple-300",
      "bg-teal-600 text-white ring-2 ring-teal-300",
    ];
    const avatarColor = colors[accounts.length % colors.length];

    const employeeProfile =
      newAccountForm.role === "Teacher" ||
      newAccountForm.role === "Accountant" ||
      newAccountForm.role === "Administrator" ||
      newAccountForm.role === "Super Admin" ||
      newAccountForm.role === "Librarian"
        ? {
            employeeNumber: getNextEmployeeNumber(),
            position:
              newAccountForm.position ||
              (newAccountForm.role === "Teacher"
                ? "Classroom Teacher"
                : newAccountForm.role),
            department:
              newAccountForm.department ||
              (newAccountForm.role === "Teacher"
                ? "Academic Affairs"
                : "Administration"),
            hireDate: newAccountForm.hireDate,
            salary: newAccountForm.salary,
            payFrequency: newAccountForm.payFrequency,
            leaveBalance: newAccountForm.leaveBalance,
            performanceRating: newAccountForm.performanceRating,
            performanceNotes: newAccountForm.performanceNotes,
            timetable: [],
            attendanceRecords: [],
            leaveRequests: [],
          }
        : undefined;

    const schoolExpiry = selectedCentralAccountId
      ? (registeredSchools.find((s) => s.id === selectedCentralAccountId) as any)?.planExpiry
        || accounts.find((a) => a.id === selectedCentralAccountId)?.subscriptionExpiry
      : undefined;

    const created: UserAccount = {
      id: accountId,
      name: newAccountForm.name,
      email: newAccountForm.email,
      role: newAccountForm.role,
      initials,
      avatarColor,
      centralAccountId: selectedCentralAccountId || undefined,
      linkedStudentId:
        newAccountForm.role === "Parent" || newAccountForm.role === "Student"
          ? newAccountForm.linkedStudentId
          : undefined,
      subjectArea:
        newAccountForm.role === "Teacher"
          ? newAccountForm.subjectArea
          : undefined,
      employeeProfile,
      // Tag with the school the account belongs to.
      // If a school was selected via the dropdown, use that schoolId.
      // Otherwise fall back to the active school of the current session.
      schoolId: selectedCentralAccountId || activeSchoolId || undefined,
      accountType:
        newAccountForm.role === "Parent"
          ? "parent"
          : newAccountForm.role === "Student"
            ? "student"
            : newAccountForm.role === "School"
              ? "school"
              : "staff",
      subscriptionPlan: "basic",
      subscriptionExpiry:
        schoolExpiry ||
        (() => {
          const d = new Date();
          d.setDate(d.getDate() + 30);
          return d.toISOString().slice(0, 10);
        })(),
      registeredAt: new Date().toISOString(),
    };

    setAccounts([...accounts, created]);
    localStorage.setItem(
      "sms_password_" + created.email.trim().toLowerCase(),
      newAccountForm.password,
    );
    saveAccount(created); // Sync SQL Table user_accounts
    setIsAddingNewAccount(false);
    setNewAccountForm({
      name: "",
      email: "",
      password: "",
      role: "Parent",
      centralAccountId: "",
      linkedStudentId: "",
      subjectArea: "Mathematics",
      position: "",
      department: "",
      hireDate: "2026-01-01",
      salary: 0,
      payFrequency: "Monthly",
      leaveBalance: 0,
      performanceRating: 4,
      performanceNotes: "",
    } as any);
    alert(`Successfully created ${created.role} account for ${created.name}!`);
  };

  const handleSwitchAccount = (acc: UserAccount) => {
    setCurrentUser(acc);
    setIsAccountDropdownOpen(false);
    setActiveTab("dashboard");
    // Re-scope API calls when switching to a different school account
    const schoolId = acc.centralAccountId || (acc.role === 'School' ? acc.id : null);
    if (schoolId) setActiveSchoolId(schoolId);
  };

  const addStaffAttendanceRecord = (
    employeeId: string,
    status: StaffAttendanceStatus,
    notes = "",
  ) => {
    const recordId = "stfatt" + Math.random().toString(36).substr(2, 9);
    const today = new Date().toISOString().slice(0, 10);

    setAccounts((prev) =>
      prev.map((acc) => {
        if (!acc.employeeProfile || acc.id !== employeeId) return acc;
        const existing = acc.employeeProfile.attendanceRecords || [];
        return {
          ...acc,
          employeeProfile: {
            ...acc.employeeProfile,
            attendanceRecords: [
              ...existing,
              {
                id: recordId,
                employeeId,
                date: today,
                status,
                notes,
              },
            ],
          },
        };
      }),
    );

    // Also save to the dedicated staff attendance register
    const newRecord: StaffAttendanceRecord = {
      id: recordId,
      employeeId,
      date: today,
      status,
      notes,
    };
    setStaffAttendance((prev) => [...prev, newRecord]);
    saveStaffAttendance(newRecord);
  };

  const askLeaveRequestForStaff = (employeeId: string) => {
    const employee = accounts.find(
      (acc) => acc.id === employeeId && acc.employeeProfile,
    );
    if (!employee || !employee.employeeProfile) return;

    // Set default values
    const defaultStartDate = new Date().toISOString().slice(0, 10);
    const defaultEndDate = defaultStartDate;
    const defaultType: LeaveType = "Vacation";
    const defaultReason = "Family commitment";

    setLeaveRequestModal({
      open: true,
      employeeId,
      startDate: defaultStartDate,
      endDate: defaultEndDate,
      type: defaultType,
      reason: defaultReason,
    });
  };

  const allocateTimetableSlot = (employeeId: string) => {
    const employee = accounts.find(
      (acc) => acc.id === employeeId && acc.employeeProfile,
    );
    if (!employee || !employee.employeeProfile) return;

    // Set default values
    const defaultSubject = "Mathematics";
    const defaultDay: TimetableDay = "Monday";
    const defaultStartTime = "08:00";
    const defaultEndTime = "09:45";
    const defaultRoom = "Assigned Room";

    setTimetableModal({
      open: true,
      employeeId,
      subject: defaultSubject,
      day: defaultDay,
      startTime: defaultStartTime,
      endTime: defaultEndTime,
      room: defaultRoom,
    });
  };

  const submitPerformanceReview = (employeeId: string) => {
    const employee = accounts.find(
      (acc) => acc.id === employeeId && acc.employeeProfile,
    );
    if (!employee || !employee.employeeProfile) return;

    // Set default values
    const defaultRating = employee.employeeProfile.performanceRating;
    const defaultNotes = employee.employeeProfile.performanceNotes || "";

    setPerformanceModal({
      open: true,
      employeeId,
      rating: defaultRating,
      notes: defaultNotes,
    });
  };

  // ── Leave Request Handlers ────────────────────────────────────────────────
  const handleSubmitLeaveRequest = () => {
    if (!leaveRequestModal) return;
    const { employeeId, startDate, endDate, type, reason } = leaveRequestModal;
    if (!startDate || !endDate || !reason.trim()) {
      alert("Please fill in all fields.");
      return;
    }
    if (endDate < startDate) {
      alert("End date cannot be before start date.");
      return;
    }

    const employee = accounts.find(
      (acc) => acc.id === employeeId && acc.employeeProfile,
    );
    const existingRequests = employee?.employeeProfile?.leaveRequests || [];
    const requestedStart = new Date(startDate).getTime();
    const requestedEnd = new Date(endDate).getTime();
    const overlaps = existingRequests.some((req) => {
      const existingStart = new Date(req.startDate).getTime();
      const existingEnd = new Date(req.endDate).getTime();
      return requestedStart <= existingEnd && existingStart <= requestedEnd;
    });

    if (overlaps) {
      alert(
        "Leave cannot be requested for dates that already have a request. Please choose a different date range.",
      );
      return;
    }

    const newRequest: LeaveRequest = {
      id: "leave_" + Date.now(),
      employeeId,
      startDate,
      endDate,
      type,
      reason: reason.trim(),
      status: "Pending",
      submittedAt: new Date().toISOString(),
    };
    setAccounts((prev) => {
      const next = prev.map((acc) => {
        if (acc.id !== employeeId || !acc.employeeProfile) return acc;
        return {
          ...acc,
          employeeProfile: {
            ...acc.employeeProfile,
            leaveRequests: [
              ...(acc.employeeProfile.leaveRequests || []),
              newRequest,
            ],
          },
        };
      });
      const updated = next.find((a) => a.id === employeeId);
      if (updated) setTimeout(() => saveAccount(updated), 0);
      return next;
    });
    setLeaveRequestModal(null);
    alert(`✅ Leave request submitted successfully. Awaiting admin approval.`);
  };

  const handleLeaveDecision = (
    employeeId: string,
    leaveId: string,
    decision: "Approved" | "Declined",
  ) => {
    let approvedLeaveDates: string[] = [];

    setAccounts((prev) =>
      prev.map((acc) => {
        if (acc.id !== employeeId || !acc.employeeProfile) return acc;
        let alreadyApproved = false;
        const updatedRequests = (acc.employeeProfile.leaveRequests || []).map(
          (lr) => {
            if (lr.id !== leaveId) return lr;
            alreadyApproved = lr.status === "Approved";
            return { ...lr, status: decision };
          },
        );

        let newBalance = acc.employeeProfile.leaveBalance;
        const updatedRequest = updatedRequests.find((r) => r.id === leaveId);
        if (decision === "Approved" && updatedRequest && !alreadyApproved) {
          const days =
            Math.ceil(
              (new Date(updatedRequest.endDate).getTime() -
                new Date(updatedRequest.startDate).getTime()) /
                86400000,
            ) + 1;
          newBalance = Math.max(0, (newBalance || 0) - days);

          const dates: string[] = [];
          const current = new Date(updatedRequest.startDate);
          const end = new Date(updatedRequest.endDate);
          while (current <= end) {
            dates.push(current.toISOString().slice(0, 10));
            current.setDate(current.getDate() + 1);
          }
          approvedLeaveDates = dates;
        }

        return {
          ...acc,
          employeeProfile: {
            ...acc.employeeProfile,
            leaveRequests: updatedRequests,
            leaveBalance: newBalance,
          },
        };
      }),
    );

    if (approvedLeaveDates.length > 0) {
      setStaffAttendance((prev) => {
        const updatedRecords = [...prev];

        approvedLeaveDates.forEach((date) => {
          const existingIndex = updatedRecords.findIndex(
            (r) => r.employeeId === employeeId && r.date === date,
          );
          if (existingIndex >= 0) {
            updatedRecords[existingIndex] = {
              ...updatedRecords[existingIndex],
              status: "On Leave",
            };
          } else {
            updatedRecords.push({
              id: `staff_att_${date}_${employeeId}`,
              employeeId,
              date,
              status: "On Leave",
              notes: `Auto-set by approved leave request ${leaveId}`,
            });
          }
        });

        updatedRecords
          .filter(
            (r) =>
              r.employeeId === employeeId &&
              approvedLeaveDates.includes(r.date),
          )
          .forEach((record) => saveStaffAttendance(record));

        return updatedRecords;
      });
    }

    setAccounts((prev) => {
      const updated = prev.find((a) => a.id === employeeId);
      if (updated) setTimeout(() => saveAccount(updated), 0);
      return prev;
    });
  };

  const handleDeleteAccount = (id: string) => {
    const target = accounts.find((a) => a.id === id);
    if (!target) return;

    if (currentUser.role === "School Admin") {
      if (
        !currentUser.centralAccountId ||
        target.centralAccountId !== currentUser.centralAccountId
      ) {
        alert(
          "Access denied. School Admin can only delete accounts attached to their own school.",
        );
        return;
      }
      if (target.role === "School" || target.role === "Super Admin") {
        alert(
          "Access denied. School Admin cannot delete the school owner or global Super Admin accounts.",
        );
        return;
      }
    } else if (currentUser.role !== "Super Admin") {
      alert(
        "Access denied. Only Super Admin or school-specific admins can delete user accounts.",
      );
      return;
    }

    if (currentUser.id === id) {
      alert(
        "You are currently using this account session. Please swap to another user prior to removal.",
      );
      return;
    }
    if (
      confirm("Are you sure you want to permanently delete this user account?")
    ) {
      setAccounts(accounts.filter((a) => a.id !== id));
      fetch(`/api/accounts/${id}`, { method: "DELETE" }).catch((err) =>
        console.error(err),
      );
    }
  };

  const handleAddResponseLog = (newLog: CommunicationLog) => {
    setCommunications([newLog, ...communications]);
    saveCommunication(newLog); // Sync SQL Table communications
  };

  // Helper calculation formulas

  // Calculate accumulated leave balance (2.5 days per month since hire date)
  const calculateLeaveBalance = (
    hireDate: string,
    usedLeave: number = 0,
  ): number => {
    const hire = new Date(hireDate);
    const today = new Date();

    // Calculate months since hire date
    const monthsDiff =
      (today.getFullYear() - hire.getFullYear()) * 12 +
      (today.getMonth() - hire.getMonth());

    // 2.5 days per month accumulated
    const accumulatedLeave = Math.max(0, monthsDiff * 2.5);

    // Subtract any used leave
    return Math.max(0, accumulatedLeave - usedLeave);
  };

  const isSchoolAdminOrHigher =
    currentUser.role === "Super Admin" ||
    currentUser.role === "Administrator" ||
    currentUser.role === "School Admin";
  const canManageSubscriptions =
    currentUser.role === "Super Admin" ||
    currentUser.role === "Administrator" ||
    currentUser.role === "School Admin";

  // Check if ECD Learning tab should be visible for current user
  const shouldShowECDTab = () => {
    // Always show for Super Admin, Administrator, School Admin, and Teacher
    if (isSchoolAdminOrHigher || currentUser.role === "Teacher") {
      return true;
    }

    // For Students, only show if they are in ECD grade
    if (currentUser.role === "Student" && currentUser.linkedStudentId) {
      const linkedStudent = students.find(
        (s) => s.id === currentUser.linkedStudentId,
      );
      return linkedStudent?.gradeLevel === "ECD";
    }

    return false;
  };
  function calculateStudentAverage(studentId: string): number {
    const studentGrades = grades.filter((g) => g.studentId === studentId);
    if (studentGrades.length === 0) return 0;

    let earnedSum = 0;
    let totalMaxSum = 0;

    studentGrades.forEach((g) => {
      const asg = assignments.find((a) => a.id === g.assignmentId);
      if (asg) {
        earnedSum += g.score;
        totalMaxSum += asg.maxPoints;
      }
    });

    return totalMaxSum > 0 ? Math.round((earnedSum / totalMaxSum) * 100) : 0;
  }

  // ── Role-scoped data views ─────────────────────────────────────────────
  // Students only see their own record; Teachers only see assignments in their subject.
  const myStudentId =
    currentUser.role === "Student" ? currentUser.linkedStudentId : undefined;
  const mySubject =
    currentUser.role === "Teacher" ? currentUser.subjectArea : undefined;

  // Grades visible to current user
  const visibleGrades = (() => {
    if (currentUser.role === "Student" && myStudentId)
      return grades.filter((g) => g.studentId === myStudentId);
    if (currentUser.role === "Teacher" && mySubject) {
      const myAssignmentIds = new Set(
        assignments.filter((a) => a.subject === mySubject).map((a) => a.id),
      );
      return grades.filter((g) => myAssignmentIds.has(g.assignmentId));
    }
    return grades; // Admin / others — full access
  })();

  // Attendance records visible to current user
  const visibleAttendance = (() => {
    if (currentUser.role === "Student" && myStudentId)
      return attendance.filter((r) => r.studentId === myStudentId);
    if (currentUser.role === "School Admin" && currentUser.centralAccountId)
      return attendanceForView;
    return attendance; // Teachers and other admins see everyone
  })();

  // Student filtering and pagination helpers
  const getFilteredAndSortedStudents = () => {
    // Always start from the school-scoped view
    let filtered = studentsForView.filter((student) => {
      const matchesSearch =
        student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        student.parentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        student.parentEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (student.parentPhone &&
          student.parentPhone
            .toLowerCase()
            .includes(searchQuery.toLowerCase()));

      const matchesGrade =
        studentsGradeFilter === "All" ||
        student.gradeLevel === studentsGradeFilter;
      const matchesStatus =
        studentsStatusFilter === "All" ||
        student.status === studentsStatusFilter;
      const matchesGender =
        studentsGenderFilter === "All" ||
        student.gender === studentsGenderFilter;

      return matchesSearch && matchesGrade && matchesStatus && matchesGender;
    });

    // Sort students
    filtered.sort((a, b) => {
      let aValue, bValue;

      switch (studentsSortBy) {
        case "name":
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case "grade":
          aValue = a.gradeLevel;
          bValue = b.gradeLevel;
          break;
        case "average":
          aValue = calculateStudentAverage(a.id);
          bValue = calculateStudentAverage(b.id);
          break;
        case "fees":
          aValue = (a.paidFees || 0) / (a.totalFees || 1);
          bValue = (b.paidFees || 0) / (b.totalFees || 1);
          break;
        default:
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
      }

      if (studentsSortOrder === "asc") {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });

    return filtered;
  };

  const getPaginatedStudents = () => {
    const filtered = getFilteredAndSortedStudents();
    const startIndex = (studentsCurrentPage - 1) * studentsPerPage;
    const endIndex = startIndex + studentsPerPage;
    return {
      students: filtered.slice(startIndex, endIndex),
      totalStudents: filtered.length,
      totalPages: Math.ceil(filtered.length / studentsPerPage),
    };
  };

  const getLetterGrade = (percent: number) => {
    if (percent >= 90) return "A";
    if (percent >= 80) return "B";
    if (percent >= 70) return "C";
    if (percent >= 60) return "D";
    return "F";
  };

  const getSubjectAverages = (studentId: string) => {
    const subjects = Array.from(new Set(assignments.map((asg) => asg.subject)));
    return subjects
      .map((subject) => {
        const subjectAsgs = assignments.filter(
          (asg) => asg.subject === subject,
        );
        let earned = 0;
        let maxTotal = 0;
        subjectAsgs.forEach((asg) => {
          const gradeObj = grades.find(
            (g) => g.studentId === studentId && g.assignmentId === asg.id,
          );
          if (gradeObj) {
            earned += gradeObj.score;
            maxTotal += asg.maxPoints;
          }
        });
        const percent =
          maxTotal > 0 ? Math.round((earned / maxTotal) * 100) : 0;
        return {
          subject,
          percent,
          letter: getLetterGrade(percent),
        };
      })
      .filter(
        (it) =>
          it.percent > 0 ||
          grades.some(
            (g) =>
              g.studentId === studentId &&
              assignments.some(
                (a) => a.id === g.assignmentId && a.subject === it.subject,
              ),
          ),
      );
  };

  // Calculate student rankings based on overall average
  const calculateStudentRankings = () => {
    const studentAverages = studentsForView.map((student) => {
      const average = calculateStudentAverage(student.id);
      return {
        studentId: student.id,
        studentName: student.name,
        average: average,
        letter: getLetterGrade(average),
      };
    });

    // Sort by average descending (highest first)
    return studentAverages.sort((a, b) => b.average - a.average);
  };

  // Calculate subject-wise rankings
  const calculateSubjectRankings = () => {
    const subjects = Array.from(new Set(assignments.map((asg) => asg.subject)));
    const subjectRankings: Record<
      Subject,
      Array<{
        studentId: string;
        studentName: string;
        average: number;
        letter: string;
      }>
    > = {} as Record<
      Subject,
      Array<{
        studentId: string;
        studentName: string;
        average: number;
        letter: string;
      }>
    >;

    subjects.forEach((subject) => {
      // Calculate average for each student in this subject
      const studentSubjectAverages = studentsForView.map((student) => {
        const subjectAsgs = assignments.filter(
          (asg) => asg.subject === subject,
        );
        let earned = 0;
        let maxTotal = 0;
        subjectAsgs.forEach((asg) => {
          const gradeObj = grades.find(
            (g) => g.studentId === student.id && g.assignmentId === asg.id,
          );
          if (gradeObj) {
            earned += gradeObj.score;
            maxTotal += asg.maxPoints;
          }
        });
        const average =
          maxTotal > 0 ? Math.round((earned / maxTotal) * 100) : 0;
        return {
          studentId: student.id,
          studentName: student.name,
          average: average,
          letter: getLetterGrade(average),
        };
      });

      // Sort by average descending (highest first)
      subjectRankings[subject] = studentSubjectAverages.sort(
        (a, b) => b.average - a.average,
      );
    });

    return subjectRankings;
  };

  const generateStudentId = () => {
    // Use a combination of school ID slug + timestamp + random suffix
    // so IDs are globally unique across schools and never collide in the DB.
    const schoolSlug = (activeSchoolId || 'school').replace(/[^a-z0-9]/gi, '').slice(0, 6).toLowerCase();
    const ts = Date.now().toString(36); // base-36 timestamp
    const rand = Math.random().toString(36).slice(2, 5); // 3 random chars
    return `${schoolSlug}_${ts}${rand}`;
  };

  const handleSetStudentStatus = (
    studentId: string,
    status: "Active" | "Transferred" | "Graduated" | "Withdrawn",
  ) => {
    const statusDate = new Date().toISOString().slice(0, 10);
    setStudents((prev) =>
      prev.map((student) => {
        if (student.id !== studentId) return student;
        return {
          ...student,
          status,
          transferDate:
            status === "Transferred" ? statusDate : student.transferDate,
          graduationDate:
            status === "Graduated" ? statusDate : student.graduationDate,
        };
      }),
    );
    const updatedStudent = students.find((student) => student.id === studentId);
    if (updatedStudent) {
      saveStudent({
        ...updatedStudent,
        status,
        transferDate:
          status === "Transferred" ? statusDate : updatedStudent.transferDate,
        graduationDate:
          status === "Graduated" ? statusDate : updatedStudent.graduationDate,
      });
    }
  };

  const handleAddDisciplineIncident = (studentId: string) => {
    const student = students.find((s) => s.id === studentId);
    if (!student) return;
    const incident = prompt(
      `Describe the discipline incident for ${student.name}.`,
    );
    if (!incident || !incident.trim()) return;
    const actionTaken =
      prompt("What action was taken or recommended?") ||
      "Teacher follow-up required.";
    const record = {
      id: "disc" + Math.random().toString(36).substr(2, 9),
      date: new Date().toISOString().slice(0, 10),
      incident: incident.trim(),
      actionTaken: actionTaken.trim(),
      reportedBy: currentUser.name,
    };
    const updatedStudent = {
      ...student,
      disciplineRecords: [...(student.disciplineRecords || []), record],
    };
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? updatedStudent : s)),
    );
    saveStudent(updatedStudent);
  };

  // Action: Add Student
  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudent.name || !newStudent.parentName || !newStudent.parentEmail) {
      alert("Please fill in Student Name, Parent Name and Parent Email.");
      return;
    }
    const studentId = generateStudentId();
    const created: Student = {
      id: studentId,
      name: newStudent.name,
      gradeLevel: newStudent.gradeLevel,
      gender: newStudent.gender,
      parentName: newStudent.parentName,
      parentEmail: newStudent.parentEmail,
      parentPhone: newStudent.parentPhone,
      status: newStudent.status,
      medicalInfo: {
        allergies: newStudent.allergies,
        conditions: newStudent.medicalConditions,
        emergencyContact: newStudent.emergencyContact,
      },
      disciplineRecords: [],
      totalFees: 0,
      paidFees: 0,
      // Tag with active school so client-side filters work immediately
      ...(activeSchoolId ? { schoolId: activeSchoolId } as any : {}),
    };
    setStudents([...students, created]);
    saveStudent(created); // Sync SQL Table students

    // Pre-populate some blank grades for target assignments so they exist
    const newGrades: Grade[] = assignments.map((asg) => {
      const g = {
        studentId,
        assignmentId: asg.id,
        score: Math.round(asg.maxPoints * 0.8), // Default to 80% baseline
      };
      saveGrade(g); // Sync SQL Table grades row by row
      return g;
    });
    setGrades((prev) => [...prev, ...newGrades]);

    // Pre-populate current date attendance as Present
    const newAtt: AttendanceRecord = {
      id: "att_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      studentId,
      date: attendanceDate,
      status: "Present",
    };
    setAttendance((prev) => [...prev, newAtt]);
    saveAttendance(newAtt); // Sync SQL Table attendance

    // Reset Form
    setNewStudent({
      name: "",
      gradeLevel: "Grade 1",
      gender: "Female",
      parentName: "",
      parentEmail: "",
      parentPhone: "",
      medicalConditions: "",
      allergies: "",
      emergencyContact: "",
      status: "Active",
    });
    setIsAddingStudent(false);
  };

  // Action: Add Assignment
  const handleAddAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAssignment.title || newAssignment.maxPoints <= 0) {
      alert("Please specify assignment title and maximum score points.");
      return;
    }
    const assignmentId = "asg_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const created: Assignment = {
      id: assignmentId,
      ...newAssignment,
    };
    setAssignments([...assignments, created]);
    saveAssignment(created); // Sync SQL Table assignments

    // Add random baseline grades for already enrolled students
    const newGrades: Grade[] = students.map((std) => {
      // Pick random rational points
      const fraction = 0.7 + Math.random() * 0.28; // 70% to 98%
      const scoreValue = Math.round(newAssignment.maxPoints * fraction);
      const g = {
        studentId: std.id,
        assignmentId,
        score: scoreValue,
      };
      saveGrade(g); // Sync SQL Table grades row by row
      return g;
    });
    setGrades((prev) => [...prev, ...newGrades]);

    setNewAssignment({
      subject: "Mathematics",
      title: "",
      dueDate: "2026-05-29",
      maxPoints: 100,
    });
    setIsAddingAssignment(false);
  };

  // Action: Update single score in table
  const handleScoreChange = (
    studentId: string,
    assignmentId: string,
    value: string,
  ) => {
    const rawVal = parseInt(value, 10);
    const numericScore = isNaN(rawVal) ? 0 : rawVal;

    // Find absolute max
    const asg = assignments.find((a) => a.id === assignmentId);
    const maxVal = asg ? asg.maxPoints : 100;
    const boundedScore = Math.max(0, Math.min(numericScore, maxVal));

    const g = { studentId, assignmentId, score: boundedScore };
    saveGrade(g); // Sync SQL Table grades row update

    setGrades((prev) => {
      const idx = prev.findIndex(
        (item) =>
          item.studentId === studentId && item.assignmentId === assignmentId,
      );
      if (idx > -1) {
        const updated = [...prev];
        updated[idx] = g;
        return updated;
      } else {
        return [...prev, g];
      }
    });
  };

  // Action: Toggle or edit student attendance date status
  const updateAttendanceStatus = (
    studentId: string,
    status: AttendanceStatus,
    notes?: string,
  ) => {
    let finalAtt: AttendanceRecord | null = null;
    setAttendance((prev) => {
      const dateRecords = prev.filter((r) => r.date === attendanceDate);
      const studentDayRecord = dateRecords.find(
        (r) => r.studentId === studentId,
      );

      if (studentDayRecord) {
        finalAtt = {
          ...studentDayRecord,
          status,
          notes: notes !== undefined ? notes : studentDayRecord.notes,
        };
        return prev.map((r) => {
          if (r.date === attendanceDate && r.studentId === studentId) {
            return finalAtt!;
          }
          return r;
        });
      } else {
        finalAtt = {
          id: "att" + Math.random().toString(36).substr(2, 9),
          studentId,
          date: attendanceDate,
          status,
          notes: notes || "",
        };
        return [...prev, finalAtt!];
      }
    });

    setTimeout(() => {
      if (finalAtt) saveAttendance(finalAtt); // Sync SQL Table attendance row update
    }, 20);
  };

  const setAllAttendanceForDay = (status: AttendanceStatus) => {
    studentsForView.forEach((s) => {
      updateAttendanceStatus(s.id, status);
    });
  };

  // Action: Trigger Gemini AI Draft Generator from server-side endpoint
  const generateAiDraftMessage = async () => {
    if (!commStudentId) {
      alert("Please select a student from the dropdown index.");
      return;
    }
    const student = students.find((s) => s.id === commStudentId);
    if (!student) return;

    setIsDrafting(true);
    setDraftError("");
    setDraftWarning("");
    setDraftedBody("");

    // Fetch details of selected student for prompt context
    const avg = calculateStudentAverage(student.id);
    const ltr = getLetterGrade(avg);
    const gradesSummary = `Current average score metric: ${avg}% (${ltr})`;

    const recentAbsences = attendance.filter(
      (r) => r.studentId === student.id && r.status !== "Present",
    );
    const attendanceSummary =
      recentAbsences.length > 0
        ? `Recent incidents includes: ${recentAbsences.map((a) => `${a.date} (${a.status}${a.notes ? ` - ${a.notes}` : ""})`).join(", ")}`
        : "Excellent Attendance, regular present score.";

    try {
      const res = await fetch("/api/communications/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          studentName: student.name,
          parentName: student.parentName,
          category: commCategory,
          tone: commTone,
          gradesSummary,
          attendanceSummary,
          teacherNotes: commTeacherNotes,
        }),
      });

      if (!res.ok) {
        // Try to get a meaningful error from the response body
        let errMsg = `Draft engine response failed with status [${res.status}]`;
        try {
          const errData = await res.json();
          if (errData.error) errMsg = errData.error;
        } catch {}
        throw new Error(errMsg);
      }

      const data = await res.json();

      // If server returned a warning (e.g. quota reached but fallback provided) show it
      if (data.warning) {
        setDraftWarning(data.warning);
      }

      // Separate components of generated message (Subject + Body)
      const text = data.text || "";
      setDraftMode(data.mode);

      const subjectMatch = text.match(/Subject:\s*(.*)/i);
      if (subjectMatch && subjectMatch[1]) {
        setDraftedSubject(subjectMatch[1].trim());
        // Clean the subject out of the body
        const cleanedBody = text.replace(/Subject:\s*(.*)/i, "").trim();
        setDraftedBody(cleanedBody);
      } else {
        setDraftedSubject(
          `${commCategory.toUpperCase()} Update: ${student.name}`,
        );
        setDraftedBody(text);
      }
    } catch (err: any) {
      console.error(err);
      setDraftError(
        err.message || "Draft failed to generate. Check developer logs.",
      );
    } finally {
      setIsDrafting(false);
    }
  };

  // Action: Finalize list message logging
  const handleSaveCommunicationLog = () => {
    if (!commStudentId) return;
    const student = students.find((s) => s.id === commStudentId);
    if (!student) return;

    if (!draftedBody) {
      alert(
        "The communication draft content is currently empty. Please type or generate a message first.",
      );
      return;
    }

    const newLog: CommunicationLog = {
      id: "com_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      studentId: student.id,
      studentName: student.name,
      recipientName: student.parentName,
      recipientEmail: student.parentEmail,
      subject: draftedSubject || `Important update regarding ${student.name}`,
      body: draftedBody,
      sentAt: new Date().toISOString(),
      category: commCategory,
      tone: commTone,
    };

    setCommunications([newLog, ...communications]);
    saveCommunication(newLog); // Sync SQL Table communications
    alert(
      `Successfully logged message report card sent to ${student.parentName}!`,
    );

    // Clear draft composition section
    setDraftedSubject("");
    setDraftedBody("");
    setCommTeacherNotes("");
    setDraftMode(null);
  };

  const handleDeleteCommunicationLog = (id: string) => {
    if (
      confirm(
        "Are you sure you want to delete this communication record? This cannot be undone.",
      )
    ) {
      setCommunications(communications.filter((c) => c.id !== id));
      fetch(`/api/communications/${id}`, { method: "DELETE" }).catch((err) =>
        console.error(err),
      );
    }
  };

  const handleDeleteStudent = (id: string) => {
    if (
      confirm(
        "Deleting this student will also permanently remove their grades and attendance records. Proceed?",
      )
    ) {
      setStudents(students.filter((s) => s.id !== id));
      deleteStudent(id); // Sync SQL Table students delete with DB cascade
      setGrades(grades.filter((g) => g.studentId !== id));
      setAttendance(attendance.filter((r) => r.studentId !== id));
      setCommunications(communications.filter((c) => c.studentId !== id));
    }
  };

  const handleLoginSuccess = (user: UserAccount) => {
    setCurrentUser(user);
    setIsLoggedIn(true);
    localStorage.setItem("sms_is_logged_in", "true");
    localStorage.setItem("sms_current_user", JSON.stringify(user));
    // Scope all API calls to this user's school.
    // Priority: explicit schoolId > centralAccountId (legacy) > School role id
    const schoolId = (user as any).schoolId
      || user.centralAccountId
      || (user.role === 'School' ? user.id : null);
    if (schoolId) setActiveSchoolId(schoolId);

    // If this is a school-level login (id starts with 'school_'), ensure the
    // user is in the accounts array so they can act as account creator
    if (user.id.startsWith('school_')) {
      setAccounts(prev => {
        const exists = prev.some(a => a.id === user.id);
        if (exists) return prev;
        const withSchool = { ...user, schoolId: (user as any).schoolId } as any;
        setTimeout(() => saveAccount(withSchool), 0);
        return [...prev, withSchool];
      });
    }
  };

  const handleRegisterSuccess = (newAcc: UserAccount) => {
    // Ensure the account is tagged with the active school before saving
    const withSchool: UserAccount = activeSchoolId && !(newAcc as any).schoolId
      ? { ...newAcc, schoolId: activeSchoolId } as any
      : newAcc;
    setAccounts((prev) => [...prev, withSchool]);
    saveAccount(withSchool);
  };

  if (isLoadingData) {
    return (
      <div
        className="min-h-screen bg-slate-50 flex flex-col items-center justify-center font-sans p-6"
        id="applet-loader"
      >
        <div
          className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"
          id="loader-spinner"
        ></div>
        <p className="text-slate-900 font-extrabold text-lg tracking-tight">
          MwanaLearn<span className="text-indigo-600 font-mono">.OS</span>
        </p>
        <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mt-1 animate-pulse">
          Establishing secure multi-profile DB linkages...
        </p>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <LoginPortal
        accounts={accounts}
        students={students}
        onLoginSuccess={handleLoginSuccess}
        onRegisterSuccess={handleRegisterSuccess}
        dbConnected={dbStatus?.connected || false}
      />
    );
  }

  const effectiveCurrentUser = buildEffectiveCurrentUser(currentUser, accounts);

  // Block expired non-admin accounts with a full-screen expired wall
  if (
    currentUser.role !== "Super Admin" &&
    isAccountExpired(effectiveCurrentUser)
  ) {
    return (
      <SubscriptionExpiredScreen
        currentUser={effectiveCurrentUser}
        onSignOut={() => {
          setIsLoggedIn(false);
          localStorage.setItem("sms_is_logged_in", "false");
        }}
      />
    );
  }

  return (
    <div
      className="min-h-screen bg-[#F1F5F9] text-slate-900 flex flex-col font-sans"
      id="applet-root"
    >
      {/* ── Header ── */}
      <header
        className="h-16 sm:h-20 bg-white border-b-2 border-slate-900 flex items-center justify-between px-3 sm:px-8 shrink-0 sticky top-0 z-40 shadow-[4px_4px_0px_#0f172a] gap-2"
        id="app-header"
      >
        {/* Hamburger — mobile only */}
        <button
          className="md:hidden flex items-center justify-center w-9 h-9 rounded-xl border-2 border-slate-900 bg-white shadow-[2px_2px_0px_#0f172a] shrink-0"
          onClick={() => setMobileSidebarOpen(true)}
          aria-label="Open menu"
        >
          <Menu className="w-4 h-4 text-slate-700" />
        </button>

        {/* Logo */}
        <div className="flex items-center gap-2 shrink-0" id="header-brand">
          <BookOpen className="w-6 h-6 sm:w-8 sm:h-8 text-indigo-600" />
          <span className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight">
            MwanaLearn
          </span>
        </div>

        {/* Active Term selector — centre, hidden on smallest screens */}
        <div className="hidden xs:flex items-center gap-1 sm:gap-1.5 mx-auto">
          {(["Term 1", "Term 2", "Term 3"] as const).map((term) => (
            <button
              key={term}
              onClick={() => {
                if (isSchoolAdminOrHigher) {
                  setActiveTerm(term);
                  localStorage.setItem("activeTerm", term);
                }
              }}
              title={
                !isSchoolAdminOrHigher
                  ? "Only administrators can change the active term"
                  : undefined
              }
              className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border-2 transition-all
                ${
                  activeTerm === term
                    ? "bg-indigo-600 text-white border-slate-900 shadow-[2px_2px_0px_#0f172a]"
                    : isSchoolAdminOrHigher
                      ? "bg-white text-slate-600 border-slate-200 hover:border-indigo-400 hover:text-indigo-600 cursor-pointer"
                      : "bg-slate-50 text-slate-400 border-slate-100 cursor-default"
                }`}
            >
              {term}
            </button>
          ))}
        </div>

        {/* User badge — far right */}
        <div className="relative ml-auto" id="user-badge-dropdown-container">
          <button
            onClick={() => setIsAccountDropdownOpen(!isAccountDropdownOpen)}
            className="flex items-center gap-2 sm:gap-3 bg-slate-50 hover:bg-slate-100 p-1.5 sm:pr-4 rounded-full border-2 border-slate-900 transition-all text-left shadow-[2px_2px_0px_#0f172a] active:translate-y-0.5 active:shadow-none cursor-pointer"
            id="user-badge-trigger"
          >
            <div
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center font-black text-sm border-2 border-slate-900 text-white shrink-0 ${currentUser.avatarColor}`}
            >
              {currentUser.initials}
            </div>
            <div className="text-left hidden sm:block pr-1">
              <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">
                {currentUser.role === "Parent"
                  ? "Parent Portal"
                  : currentUser.role === "Student"
                    ? "Student Portal"
                    : currentUser.role === "Super Admin"
                      ? "Super Administrator"
                      : currentUser.role}
              </p>
              <p className="text-xs font-black text-slate-900 leading-tight flex items-center gap-1 mt-0.5">
                {currentUser.name}
                <ChevronDown className="w-3 h-3 text-slate-500" />
              </p>
            </div>
            {/* Mobile: show chevron only */}
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 sm:hidden" />
          </button>

          {/* Switcher Dropdown Panel */}
          {isAccountDropdownOpen && (
            <div className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-2rem)] bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] z-50 overflow-hidden py-1.5">
              <div className="px-4 py-2 border-b border-slate-100 bg-slate-50/50">
                <span className="text-[8px] font-black tracking-widest text-slate-400 uppercase block">
                  ACTIVE SECURITY SESSION
                </span>
                <p className="text-[10px] text-slate-500 font-medium leading-normal mt-0.5">
                  Select a profile to switch active session.
                </p>
              </div>

              <div className="max-h-[200px] overflow-y-auto divide-y divide-slate-100">
                {accounts
                  .filter((acc) =>
                    currentUser.role === "Super Admin"
                      ? true
                      : acc.id === currentUser.id,
                  )
                  .map((acc) => (
                    <button
                      key={acc.id}
                      onClick={() => handleSwitchAccount(acc)}
                      className={`w-full text-left px-4 py-2.5 hover:bg-slate-50/80 flex items-center gap-2.5 transition-colors cursor-pointer ${currentUser.id === acc.id ? "bg-indigo-50/40" : ""}`}
                    >
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-[11px] shrink-0 border border-slate-800 ${acc.avatarColor}`}
                      >
                        {acc.initials}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-slate-900 truncate">
                            {acc.name}
                          </span>
                          {currentUser.id === acc.id && (
                            <span className="text-[8px] bg-indigo-600 text-white font-extrabold px-1.5 py-0.5 rounded uppercase font-mono shrink-0">
                              Active
                            </span>
                          )}
                        </div>
                        <span className="text-[9px] text-slate-400 font-bold block leading-none mt-0.5">
                          {acc.role}
                          {acc.subjectArea ? ` · ${acc.subjectArea}` : ""}
                          {acc.linkedStudentId ? " · Linked" : ""}
                        </span>
                      </div>
                    </button>
                  ))}
              </div>

              <div className="p-2 bg-slate-50 border-t border-slate-100 flex flex-col gap-1.5">
                {isSchoolAdminOrHigher && (
                  <button
                    onClick={() => {
                      setIsAddingNewAccount(true);
                      setIsAccountDropdownOpen(false);
                      setActiveTab("dashboard");
                    }}
                    className="w-full text-center py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-[9px] font-black uppercase tracking-widest border border-slate-950 shadow-[1px_1px_0px_#0f172a] cursor-pointer"
                  >
                    Create New Account
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setIsLoggedIn(false);
                    localStorage.setItem("sms_is_logged_in", "false");
                    setIsAccountDropdownOpen(false);
                  }}
                  className="w-full text-center py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-[9px] font-black uppercase tracking-widest border border-rose-200 cursor-pointer"
                >
                  Sign Out Session
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Subscription / demo expiry banner — shown to non-admin users approaching or past expiry */}
      <DemoExpiryBanner
        currentUser={effectiveCurrentUser}
        accounts={accounts}
      />

      {/* ── Mobile sidebar drawer overlay ── */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setMobileSidebarOpen(false)}
          />
          {/* Drawer */}
          <div className="relative z-10 w-72 max-w-[85vw] bg-white h-full overflow-y-auto shadow-[4px_0_24px_rgba(0,0,0,0.2)] flex flex-col">
            {/* Drawer header */}
            <div className="flex items-center justify-between px-4 py-4 border-b-2 border-slate-100 sticky top-0 bg-white z-10">
              <div className="flex items-center gap-2">
                <BookOpen className="w-6 h-6 text-indigo-600" />
                <span className="font-black text-slate-900 text-lg">Menu</span>
              </div>
              <button
                onClick={() => setMobileSidebarOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            {/* Reuse same sidebar nav content */}
            <div className="px-4 pt-4 pb-20 flex-1" id="mobile-sidebar-nav-inner">
              {/* We clone the sidebar nav content here by re-rendering the same nav JSX */}
              <span className="text-[10px] font-black tracking-widest text-slate-400 uppercase block mb-3">Navigation</span>
              <nav className="space-y-1">
                {[
                  { id: "dashboard", label: "Dashboard", icon: Users, show: true },
                  { id: "students", label: "Roster & Students", icon: UserPlus, show: isSchoolAdminOrHigher || currentUser.role === "Teacher" || currentUser.role === "School Admin" },
                  { id: "grades",   label: "Gradebook",         icon: GraduationCap, show: isSchoolAdminOrHigher || currentUser.role === "Teacher" || currentUser.role === "School Admin" },
                  { id: "attendance", label: "Attendance & Biometrics", icon: ClipboardList, show: isSchoolAdminOrHigher || currentUser.role === "Teacher" || currentUser.role === "School Admin" },
                  { id: "communications", label: "AI Parent Portal",   icon: MessageSquare, show: isSchoolAdminOrHigher || currentUser.role === "Teacher" || currentUser.role === "School Admin" },
                  { id: "fees",     label: "Fees & Arrears",    icon: Coins, show: isSchoolAdminOrHigher || currentUser.role === "Accountant" || currentUser.role === "School Admin" },
                  { id: "accounts", label: "School Accounts & Roles", icon: Sliders, show: isSchoolAdminOrHigher || currentUser.role === "Teacher" || currentUser.role === "School Admin" },
                  { id: "timetable", label: "Class Timetable",  icon: LayoutGrid, show: isSchoolAdminOrHigher || currentUser.role === "Teacher" || currentUser.role === "Student" || currentUser.role === "School Admin" },
                  { id: "staff-attendance", label: "Staff Attendance", icon: UserCheck, show: isSchoolAdminOrHigher || currentUser.role === "School Admin" },
                  { id: "assets",   label: "Asset Register",    icon: Archive, show: isSchoolAdminOrHigher || currentUser.role === "Teacher" || currentUser.role === "School Admin" },
                  { id: "boarding", label: "Boarding",          icon: Building2, show: isSchoolAdminOrHigher || currentUser.role === "School Admin" },
                  { id: "transport", label: "Transport",        icon: Users, show: isSchoolAdminOrHigher || currentUser.role === "Teacher" || currentUser.role === "School Admin" },
                  { id: "exams",    label: "Exam Results",      icon: FlaskConical, show: isSchoolAdminOrHigher || currentUser.role === "Teacher" || currentUser.role === "Student" || currentUser.role === "School Admin" },
                  { id: "library",  label: "Library",           icon: BookOpen, show: isSchoolAdminOrHigher || currentUser.role === "Teacher" || currentUser.role === "Librarian" || currentUser.role === "School Admin" },
                  { id: "papers",   label: "Past Papers",       icon: FileText, show: isSchoolAdminOrHigher || currentUser.role === "Teacher" || currentUser.role === "Student" || currentUser.role === "School Admin" },
                  { id: "practice", label: "Practice Questions",icon: CheckCircle, show: isSchoolAdminOrHigher || currentUser.role === "Teacher" || currentUser.role === "Student" },
                  { id: "homework", label: "Homework Library",  icon: ClipboardList, show: isSchoolAdminOrHigher || currentUser.role === "Teacher" || currentUser.role === "Student" || currentUser.role === "Parent" },
                  { id: "lessons",  label: "AI Lesson Plans",   icon: Sparkles, show: isSchoolAdminOrHigher || currentUser.role === "Teacher" || currentUser.role === "School Admin" },
                  { id: "payroll",  label: "Payroll",           icon: DollarSign, show: isSchoolAdminOrHigher || currentUser.role === "Accountant" || currentUser.role === "School Admin" },
                  { id: "notifications", label: "Fee Reminders", icon: Bell, show: isSchoolAdminOrHigher || currentUser.role === "Accountant" || currentUser.role === "School Admin" },
                  { id: "ecd",      label: "ECD Learning",      icon: Baby, show: shouldShowECDTab() },
                  { id: "tutorials", label: "Live Tutorials",   icon: Video, show: isSchoolAdminOrHigher || currentUser.role === "Teacher" || currentUser.role === "Student" },
                  { id: "notices",  label: "Notices & Calendar", icon: Bell, show: true },
                  { id: "import",   label: "Data Import",       icon: Upload, show: isSchoolAdminOrHigher || currentUser.role === "School Admin" },
                  { id: "dbviewer", label: "DB Viewer",         icon: Database, show: currentUser.role === "Super Admin" },
                  { id: "schools",  label: "Schools Registry",  icon: Building2, show: currentUser.role === "Super Admin" },
                ].filter(n => n.show).map(nav => {
                  const Icon = nav.icon;
                  return (
                    <button key={nav.id}
                      onClick={() => { setActiveTab(nav.id); setMobileSidebarOpen(false); }}
                      className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === nav.id ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}>
                      <Icon className="w-4 h-4 shrink-0" />
                      {nav.label}
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 flex flex-row min-h-0" id="main-content-area">
        {/* ── Sidebar: desktop only, sticky ── */}
        <aside
          className="hidden md:flex flex-col w-64 shrink-0 bg-white border-r-2 border-slate-900 sticky top-16 sm:top-20 h-[calc(100vh-4rem)] sm:h-[calc(100vh-5rem)] overflow-y-auto"
          id="sidebar-nav"
        >
          <div className="px-4 pt-6 pb-4">
            {/* ── Platform Admin section (Super Admin only) ── */}
            {currentUser.role === "Super Admin" && (
              <>
                <span className="text-[10px] font-black tracking-widest text-indigo-400 uppercase block mb-2">
                  Platform Admin
                </span>
                <nav className="space-y-1 mb-4 pb-4 border-b-2 border-slate-100">
                  <button
                    onClick={() => setActiveTab("schools")}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "schools" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                  >
                    <Building2 className="w-4 h-4 shrink-0" /> Schools Registry
                  </button>
                  <button
                    onClick={() => setActiveTab("dbviewer")}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "dbviewer" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                  >
                    <Database className="w-4 h-4 shrink-0" /> DB Viewer
                  </button>
                </nav>
              </>
            )}
            <span className="text-[10px] font-black tracking-widest text-slate-400 uppercase block mb-4">
              MAIN NAVIGATION
            </span>
            <nav className="space-y-1">
              {currentUser.role === "Parent" && (
                <button
                  onClick={() => setActiveTab("dashboard")}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all ${
                    activeTab === "dashboard"
                      ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  My Child's Progress
                </button>
              )}
              {currentUser.role === "Student" && (
                <button
                  onClick={() => setActiveTab("dashboard")}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all ${
                    activeTab === "dashboard"
                      ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  My Academic Progress
                </button>
              )}
              {currentUser.role === "Student" && (
                <>
                  <button
                    onClick={() => setActiveTab("grades")}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "grades" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                  >
                    <GraduationCap className="w-4 h-4 shrink-0" /> My Grades
                  </button>
                  <button
                    onClick={() => setActiveTab("attendance")}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "attendance" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                  >
                    <Calendar className="w-4 h-4 shrink-0" /> My Attendance
                  </button>
                </>
              )}
              {(isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "School Admin") && (
                <>
                  <button
                    onClick={() => setActiveTab("dashboard")}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "dashboard" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                  >
                    <Users className="w-4 h-4 shrink-0" /> Dashboard
                  </button>
                  <button
                    onClick={() => setActiveTab("students")}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "students" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                  >
                    <UserPlus className="w-4 h-4 shrink-0" /> Roster & Students
                  </button>
                  <button
                    onClick={() => setActiveTab("grades")}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "grades" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                  >
                    <GraduationCap className="w-4 h-4 shrink-0" /> Gradebook
                    Matrix
                  </button>
                  <button
                    onClick={() => setActiveTab("attendance")}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "attendance" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                  >
                    <Calendar className="w-4 h-4 shrink-0" /> Attendance & Biometrics
                  </button>
                  <button
                    onClick={() => setActiveTab("communications")}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "communications" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                  >
                    <MessageSquare className="w-4 h-4 shrink-0" /> AI Parent
                    Portal
                  </button>
                </>
              )}
              {(isSchoolAdminOrHigher ||
                currentUser.role === "Accountant" ||
                currentUser.role === "School Admin") && (
                <button
                  onClick={() => setActiveTab("fees")}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "fees" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  <Coins className="w-4 h-4 shrink-0" /> Fees & Arrears
                </button>
              )}
              {(currentUser.role === "Super Admin" ||
                currentUser.role === "Teacher" ||
                currentUser.role === "School Admin" ||
                currentUser.role === "Administrator") && (
                <button
                  onClick={() => setActiveTab("accounts")}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "accounts" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  <Sliders className="w-4 h-4 shrink-0" />{" "}
                  {currentUser.role === "Teacher"
                    ? "My Profile"
                    : "School Accounts & Roles"}
                </button>
              )}

              {/* ── New Africa-focused modules ── */}
              <div className="pt-3 pb-1">
                <span className="text-[9px] font-black tracking-widest text-slate-400 uppercase px-3 block">
                  School Operations
                </span>
              </div>
              {(isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "Student" ||
                currentUser.role === "School Admin") && (
                <button
                  onClick={() => setActiveTab("timetable")}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "timetable" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  <LayoutGrid className="w-4 h-4 shrink-0" /> Class Timetable
                </button>
              )}
              {(isSchoolAdminOrHigher ||
                currentUser.role === "School Admin") && (
                <button
                  onClick={() => setActiveTab("staff-attendance")}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "staff-attendance" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  <ClipboardCheck className="w-4 h-4 shrink-0" /> Staff
                  Attendance
                </button>
              )}
              {(isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "School Admin") && (
                <button
                  onClick={() => setActiveTab("assets")}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "assets" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  <Archive className="w-4 h-4 shrink-0" /> Asset Register
                </button>
              )}
              {(isSchoolAdminOrHigher ||
                currentUser.role === "School Admin") && (
                <button
                  onClick={() => setActiveTab("boarding")}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "boarding" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  <Building2 className="w-4 h-4 shrink-0" /> Boarding
                </button>
              )}
              {(isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "School Admin") && (
                <button
                  onClick={() => setActiveTab("transport")}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "transport" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  <Users className="w-4 h-4 shrink-0" /> Transport
                </button>
              )}
              {(isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "Student" ||
                currentUser.role === "School Admin") && (
                <button
                  onClick={() => setActiveTab("exams")}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "exams" ? "bg-indigo-600 text-white shadow-[2px_2px_0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  <FlaskConical className="w-4 h-4 shrink-0" /> Exam Results
                </button>
              )}
              {(isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "Librarian" ||
                currentUser.role === "School Admin") && (
                <button
                  onClick={() => setActiveTab("library")}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "library" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  <BookOpen className="w-4 h-4 shrink-0" /> Library
                </button>
              )}
              {(isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "Student" ||
                currentUser.role === "School Admin") && (
                <button
                  onClick={() => setActiveTab("papers")}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "papers" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  <FileText className="w-4 h-4 shrink-0" /> Past Papers
                </button>
              )}
              {(isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "Student" ||
                currentUser.role === "School Admin") && (
                <button
                  onClick={() => setActiveTab("practice")}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "practice" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  <CheckCircle className="w-4 h-4 shrink-0" /> Practice
                  Questions
                </button>
              )}
              {(isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "Student" ||
                currentUser.role === "Parent") && (
                <button
                  onClick={() => setActiveTab("homework")}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "homework" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  <ClipboardList className="w-4 h-4 shrink-0" /> Homework
                  Library
                </button>
              )}
              {(isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "School Admin") && (
                <button
                  onClick={() => setActiveTab("lessons")}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "lessons" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  <Sparkles className="w-4 h-4 shrink-0" /> AI Lesson Plans
                </button>
              )}
              {(isSchoolAdminOrHigher ||
                currentUser.role === "Accountant" ||
                currentUser.role === "School Admin") && (
                <button
                  onClick={() => setActiveTab("payroll")}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "payroll" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  <DollarSign className="w-4 h-4 shrink-0" /> Payroll
                </button>
              )}
              {(isSchoolAdminOrHigher ||
                currentUser.role === "Accountant" ||
                currentUser.role === "School Admin") && (
                <button
                  onClick={() => setActiveTab("notifications")}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "notifications" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  <Bell className="w-4 h-4 shrink-0" /> Fee Reminders
                </button>
              )}
              {shouldShowECDTab() && (
                <button
                  onClick={() => setActiveTab("ecd")}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "ecd" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  <Baby className="w-4 h-4 shrink-0" /> ECD Learning
                </button>
              )}
              {(isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "Student" ||
                currentUser.role === "School Admin") && (
                <button
                  onClick={() => setActiveTab("tutorials")}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "tutorials" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  <Video className="w-4 h-4 shrink-0" /> Live Tutorials
                </button>
              )}
              <button
                onClick={() => setActiveTab("notices")}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "notices" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
              >
                <Bell className="w-4 h-4 shrink-0" /> Notices & Calendar
              </button>
              {(isSchoolAdminOrHigher ||
                currentUser.role === "School Admin") && (
                <button
                  onClick={() => setActiveTab("import")}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "import" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  <Upload className="w-4 h-4 shrink-0" /> Data Import
                </button>
              )}
              {currentUser.role === "Super Admin" && (
                <button
                  onClick={() => setActiveTab("dbviewer")}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "dbviewer" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  <Database className="w-4 h-4 shrink-0" /> DB Viewer
                </button>
              )}
              {currentUser.role === "Super Admin" && (
                <button
                  onClick={() => setActiveTab("schools")}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2.5 ${activeTab === "schools" ? "bg-indigo-600 text-white shadow-[2px_2px_0px_#0f172a]" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  <Building2 className="w-4 h-4 shrink-0" /> Schools Registry
                </button>
              )}
            </nav>
          </div>
        </aside>

        {/* ── Content column ── */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Mobile bottom tab bar — fixed to bottom of screen */}
          <div
            className="md:hidden bg-white border-t-2 border-slate-900 grid grid-cols-5 p-1 gap-1 fixed bottom-0 left-0 right-0 z-30 shadow-[0_-2px_0_#0f172a] safe-area-pb"
            id="mobile-tab-nav"
          >
            {[
              {
                id: "dashboard",
                icon: Users,
                label:
                  currentUser.role === "Parent" ||
                  currentUser.role === "Student"
                    ? "Portal"
                    : currentUser.role === "Accountant"
                      ? "Flow"
                      : "Dash",
                show: true,
              },
              {
                id: "students",
                icon: UserPlus,
                label: "Roster",
                show:
                  isSchoolAdminOrHigher ||
                  currentUser.role === "Teacher" ||
                  currentUser.role === "School Admin",
              },
              {
                id: "grades",
                icon: GraduationCap,
                label: "Grades",
                show:
                  isSchoolAdminOrHigher ||
                  currentUser.role === "Teacher" ||
                  currentUser.role === "School Admin",
              },
              {
                id: "attendance",
                icon: Calendar,
                label: "Attend",
                show:
                  isSchoolAdminOrHigher ||
                  currentUser.role === "Teacher" ||
                  currentUser.role === "School Admin",
              },
              {
                id: "biometric",
                icon: Fingerprint,
                label: "Biometric",
                show: false,
              },
              {
                id: "fees",
                icon: Coins,
                label: "Fees",
                show:
                  isSchoolAdminOrHigher ||
                  currentUser.role === "Accountant" ||
                  currentUser.role === "School Admin",
              },
              {
                id: "communications",
                icon: MessageSquare,
                label: "AI Mail",
                show:
                  isSchoolAdminOrHigher ||
                  currentUser.role === "Teacher" ||
                  currentUser.role === "School Admin",
              },
              {
                id: "accounts",
                icon: Sliders,
                label: currentUser.role === "Teacher" ? "Profile" : "Accounts",
                show:
                  currentUser.role === "Super Admin" ||
                  currentUser.role === "Teacher" ||
                  currentUser.role === "School Admin",
              },
              {
                id: "timetable",
                icon: LayoutGrid,
                label: "Timetable",
                show:
                  isSchoolAdminOrHigher ||
                  currentUser.role === "Teacher" ||
                  currentUser.role === "Student" ||
                  currentUser.role === "School Admin",
              },
              {
                id: "exams",
                icon: FlaskConical,
                label: "Exams",
                show:
                  isSchoolAdminOrHigher ||
                  currentUser.role === "Teacher" ||
                  currentUser.role === "Student" ||
                  currentUser.role === "School Admin",
              },
              {
                id: "library",
                icon: BookOpen,
                label: "Library",
                show:
                  isSchoolAdminOrHigher ||
                  currentUser.role === "Teacher" ||
                  currentUser.role === "Librarian" ||
                  currentUser.role === "School Admin",
              },
              {
                id: "papers",
                icon: FileText,
                label: "Papers",
                show:
                  isSchoolAdminOrHigher ||
                  currentUser.role === "Teacher" ||
                  currentUser.role === "Student" ||
                  currentUser.role === "School Admin",
              },
              {
                id: "practice",
                icon: CheckCircle,
                label: "Practice",
                show:
                  isSchoolAdminOrHigher ||
                  currentUser.role === "Teacher" ||
                  currentUser.role === "Student",
              },
              {
                id: "lessons",
                icon: Sparkles,
                label: "Lessons",
                show:
                  isSchoolAdminOrHigher ||
                  currentUser.role === "Teacher" ||
                  currentUser.role === "School Admin",
              },
              {
                id: "ecd",
                icon: Baby,
                label: "ECD",
                show: shouldShowECDTab(),
              },
              {
                id: "tutorials",
                icon: Video,
                label: "Tutorials",
                show:
                  isSchoolAdminOrHigher ||
                  currentUser.role === "Teacher" ||
                  currentUser.role === "Student",
              },
              {
                id: "notices",
                icon: Bell,
                label: "Notices",
                show: true,
              },
              {
                id: "payroll",
                icon: DollarSign,
                label: "Payroll",
                show:
                  isSchoolAdminOrHigher ||
                  currentUser.role === "Accountant" ||
                  currentUser.role === "School Admin",
              },
              {
                id: "notifications",
                icon: Bell,
                label: "Reminders",
                show:
                  isSchoolAdminOrHigher ||
                  currentUser.role === "Accountant" ||
                  currentUser.role === "School Admin",
              },
              {
                id: "import",
                icon: Upload,
                label: "Import",
                show:
                  isSchoolAdminOrHigher || currentUser.role === "School Admin",
              },
              {
                id: "staff-attendance",
                icon: UserCheck,
                label: "Staff",
                show:
                  isSchoolAdminOrHigher ||
                  currentUser.role === "Teacher" ||
                  currentUser.role === "School Admin",
              },
              {
                id: "assets",
                icon: ClipboardList,
                label: "Assets",
                show:
                  isSchoolAdminOrHigher || currentUser.role === "School Admin",
              },
              {
                id: "boarding",
                icon: Building2,
                label: "Boarding",
                show:
                  isSchoolAdminOrHigher || currentUser.role === "School Admin",
              },
              {
                id: "transport",
                icon: Users,
                label: "Transport",
                show:
                  isSchoolAdminOrHigher ||
                  currentUser.role === "Teacher" ||
                  currentUser.role === "School Admin",
              },
            ]
              .filter((t) => t.show)
              .slice(0, 5)
              .map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl transition-all cursor-pointer ${
                      isActive
                        ? "bg-indigo-600 text-white font-black border-2 border-slate-950 shadow-sm"
                        : "text-slate-500 hover:bg-slate-50 font-medium"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-[10px] mt-0.5 tracking-tight font-black">
                      {tab.label}
                    </span>
                  </button>
                );
              })}
          </div>

          {/* Page content */}
          <div className="flex-1 p-3 sm:p-6 lg:p-8 space-y-6 pb-24 md:pb-8">
            {/* Parent / Student portal view — only on dashboard tab */}
            {(currentUser.role === "Parent" ||
              currentUser.role === "Student") &&
              activeTab === "dashboard" && (
                <ParentPortal
                  parentAccount={currentUser}
                  students={studentsForView}
                  assignments={assignmentsForView}
                  grades={gradesForView}
                  attendance={attendanceForView}
                  communications={communicationsForView}
                  paymentRequests={visiblePaymentRequests}
                  onAddResponseLog={handleAddResponseLog}
                  onSubmitPaymentRequest={submitPaymentRequest}
                  onUpdateStudent={(updated) => {
                    setStudents((prev) =>
                      prev.map((s) => (s.id === updated.id ? updated : s)),
                    );
                    saveStudent(updated);
                  }}
                  onPrint={(type, studentId) => {
                    setPrintDoc({ type, studentId });
                  }}
                />
              )}

            {activeTab === "dashboard" &&
              currentUser.role !== "Parent" &&
              currentUser.role !== "Student" && (
                <Dashboard
                  students={studentsForView}
                  assignments={assignmentsForView}
                  grades={gradesForView}
                  attendance={attendanceForView}
                  communications={communicationsForView}
                  overallRankings={calculateStudentRankings()}
                  subjectRankings={calculateSubjectRankings()}
                  onNavigate={setActiveTab}
                  activeTerm={activeTerm}
                />
              )}

            {/* 1. STUDENT ROSTER PANEL */}
            {activeTab === "students" &&
              (isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "School Admin") && (
                <div className="space-y-6" id="roster-view-panel">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-3xl font-black tracking-tight text-slate-900">
                        Registered Students Index
                      </h2>
                      <p className="text-slate-500 mt-1">
                        Manage secondary class enrollments, assign contact
                        endpoints, and audit performance metrics.
                      </p>
                    </div>
                    <button
                      onClick={() => setIsAddingStudent(true)}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest px-5 py-3.5 rounded-2xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] transform hover:-translate-y-0.5 transition-all"
                      id="btn-add-student-modal"
                    >
                      <Plus className="w-4 h-4" />
                      Enroll Student
                    </button>
                  </div>

                  {/* Advanced Filters & Search Toolbar */}
                  <div className="bg-white p-6 rounded-3xl border-2 border-slate-200 space-y-4">
                    {/* Search Bar */}
                    <div className="relative">
                      <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                      <input
                        type="text"
                        placeholder="Search students, emails, parent phone numbers..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-slate-50 rounded-2xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 text-sm font-semibold transition-all"
                      />
                    </div>

                    <div className="flex items-center gap-4">
                      <label className="inline-flex items-center gap-2 text-sm text-slate-600">
                        <input
                          type="checkbox"
                          checked={showOnlyMySchool}
                          onChange={(e) => setShowOnlyMySchool(e.target.checked)}
                          className="w-4 h-4"
                        />
                        <span className="font-black text-xs uppercase tracking-widest">Only my school</span>
                      </label>
                    </div>

                    {/* Filter Row */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                      {/* Grade Filter */}
                      <div>
                        <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">
                          Grade
                        </label>
                        <select
                          value={studentsGradeFilter}
                          onChange={(e) => {
                            setStudentsGradeFilter(e.target.value);
                            setStudentsCurrentPage(1);
                          }}
                          className="w-full p-2 bg-white rounded-lg border border-slate-200 text-xs font-semibold"
                        >
                          <option value="All">All Grades</option>
                          <option value="ECD">ECD</option>
                          <option value="Grade 1">Grade 1</option>
                          <option value="Grade 2">Grade 2</option>
                          <option value="Grade 3">Grade 3</option>
                          <option value="Grade 4">Grade 4</option>
                          <option value="Grade 5">Grade 5</option>
                          <option value="Grade 6">Grade 6</option>
                          <option value="Grade 7">Grade 7</option>
                          <option value="Form 1">Form 1</option>
                          <option value="Form 2">Form 2</option>
                          <option value="Form 3">Form 3</option>
                          <option value="Form 4">Form 4</option>
                          <option value="Form 5">Form 5</option>
                          <option value="Form 6">Form 6</option>
                        </select>
                      </div>

                      {/* Status Filter */}
                      <div>
                        <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">
                          Status
                        </label>
                        <select
                          value={studentsStatusFilter}
                          onChange={(e) => {
                            setStudentsStatusFilter(e.target.value);
                            setStudentsCurrentPage(1);
                          }}
                          className="w-full p-2 bg-white rounded-lg border border-slate-200 text-xs font-semibold"
                        >
                          <option value="All">All Status</option>
                          <option value="Active">Active</option>
                          <option value="Transferred">Transferred</option>
                          <option value="Graduated">Graduated</option>
                          <option value="Withdrawn">Withdrawn</option>
                        </select>
                      </div>

                      {/* Gender Filter */}
                      <div>
                        <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">
                          Gender
                        </label>
                        <select
                          value={studentsGenderFilter}
                          onChange={(e) => {
                            setStudentsGenderFilter(e.target.value);
                            setStudentsCurrentPage(1);
                          }}
                          className="w-full p-2 bg-white rounded-lg border border-slate-200 text-xs font-semibold"
                        >
                          <option value="All">All Genders</option>
                          <option value="Female">Female</option>
                          <option value="Male">Male</option>
                        </select>
                      </div>

                      {/* Sort By */}
                      <div>
                        <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">
                          Sort By
                        </label>
                        <select
                          value={studentsSortBy}
                          onChange={(e) =>
                            setStudentsSortBy(e.target.value as any)
                          }
                          className="w-full p-2 bg-white rounded-lg border border-slate-200 text-xs font-semibold"
                        >
                          <option value="name">Name</option>
                          <option value="grade">Grade Level</option>
                          <option value="average">Academic Average</option>
                          <option value="fees">Fee Payment</option>
                        </select>
                      </div>

                      {/* Sort Order */}
                      <div>
                        <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">
                          Order
                        </label>
                        <select
                          value={studentsSortOrder}
                          onChange={(e) =>
                            setStudentsSortOrder(e.target.value as any)
                          }
                          className="w-full p-2 bg-white rounded-lg border border-slate-200 text-xs font-semibold"
                        >
                          <option value="asc">Ascending</option>
                          <option value="desc">Descending</option>
                        </select>
                      </div>

                      {/* Per Page */}
                      <div>
                        <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">
                          Per Page
                        </label>
                        <select
                          value={studentsPerPage}
                          onChange={(e) => {
                            setStudentsPerPage(Number(e.target.value));
                            setStudentsCurrentPage(1);
                          }}
                          className="w-full p-2 bg-white rounded-lg border border-slate-200 text-xs font-semibold"
                        >
                          <option value={5}>5</option>
                          <option value={10}>10</option>
                          <option value={20}>20</option>
                          <option value={50}>50</option>
                        </select>
                      </div>
                    </div>

                    {/* Results Summary */}
                    <div className="flex items-center justify-between text-xs font-mono font-medium text-slate-500 pt-2 border-t border-slate-100">
                      <span>
                        Displaying{" "}
                        <b>
                          {(() => {
                            const { totalStudents } = getPaginatedStudents();
                            return totalStudents;
                          })()}
                        </b>{" "}
                        of <b>{studentsForView.length}</b> enrolled scholars
                      </span>
                      <button
                        onClick={() => {
                          setSearchQuery("");
                          setStudentsGradeFilter("All");
                          setStudentsStatusFilter("All");
                          setStudentsGenderFilter("All");
                          setStudentsSortBy("name");
                          setStudentsSortOrder("asc");
                          setStudentsCurrentPage(1);
                        }}
                        className="text-indigo-600 hover:text-indigo-800 font-semibold"
                      >
                        Clear Filters
                      </button>
                    </div>
                  </div>

                  {/* Add Student Slide-out/Card Form Modal */}
                  {isAddingStudent && (
                    <div className="bg-slate-50 p-6 rounded-3xl border-3 border-slate-900 shadow-[6px_6px_0px_#0f172a] relative animate-in fade-in zoom-in duration-200">
                      <button
                        onClick={() => setIsAddingStudent(false)}
                        className="absolute top-4 right-4 text-slate-500 hover:text-slate-900 hover:bg-slate-100 p-2 rounded-full border border-slate-200 transition-all"
                      >
                        <X className="w-5 h-5" />
                      </button>
                      <h3 className="text-xl font-black mb-1 text-slate-950 flex items-center gap-2">
                        <UserPlus className="w-5 h-5 text-indigo-600" />
                        Enroll a New Student
                      </h3>
                      <p className="text-gray-500 text-xs mb-6">
                        Create student record logs, linking contact names for
                        communication reports immediately.
                      </p>

                      <form onSubmit={handleAddStudent} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                              Student Name *
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="e.g. Liam Taylor"
                              value={newStudent.name}
                              onChange={(e) =>
                                setNewStudent({
                                  ...newStudent,
                                  name: e.target.value,
                                })
                              }
                              className="w-full p-3 bg-white rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 text-sm font-semibold"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                              Grade level
                            </label>
                            <select
                              value={newStudent.gradeLevel}
                              onChange={(e) =>
                                setNewStudent({
                                  ...newStudent,
                                  gradeLevel: e.target.value,
                                })
                              }
                              className="w-full p-3 bg-white rounded-xl border border-slate-200 text-sm font-semibold"
                            >
                              <option value="ECD">ECD</option>
                              <option value="Grade 1">Grade 1</option>
                              <option value="Grade 2">Grade 2</option>
                              <option value="Grade 3">Grade 3</option>
                              <option value="Grade 4">Grade 4</option>
                              <option value="Grade 5">Grade 5</option>
                              <option value="Grade 6">Grade 6</option>
                              <option value="Grade 7">Grade 7</option>
                              <option value="Form 1">Form 1</option>
                              <option value="Form 2">Form 2</option>
                              <option value="Form 3">Form 3</option>
                              <option value="Form 4">Form 4</option>
                              <option value="Form 5">Form 5</option>
                              <option value="Form 6">Form 6</option>
                            </select>
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                              Gender
                            </label>
                            <div className="flex gap-4 p-2 bg-white rounded-xl border border-slate-200 text-sm font-semibold">
                              {["Female", "Male"].map((g) => (
                                <label
                                  key={g}
                                  className="flex items-center gap-1 cursor-pointer"
                                >
                                  <input
                                    type="radio"
                                    name="gender"
                                    value={g}
                                    checked={newStudent.gender === g}
                                    onChange={(e) =>
                                      setNewStudent({
                                        ...newStudent,
                                        gender: e.target.value,
                                      })
                                    }
                                    className="text-indigo-600 focus:ring-indigo-500"
                                  />
                                  {g}
                                </label>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="border-t border-slate-200 my-4 pt-4">
                          <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3">
                            Parent / Guardian Key Details
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="space-y-1">
                              <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                                Parent Name *
                              </label>
                              <input
                                type="text"
                                required
                                placeholder="e.g. Jennifer Taylor"
                                value={newStudent.parentName}
                                onChange={(e) =>
                                  setNewStudent({
                                    ...newStudent,
                                    parentName: e.target.value,
                                  })
                                }
                                className="w-full p-3 bg-white rounded-xl border border-slate-200 text-sm font-semibold"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                                Parent Email *
                              </label>
                              <input
                                type="email"
                                required
                                placeholder="parent@example.com"
                                value={newStudent.parentEmail}
                                onChange={(e) =>
                                  setNewStudent({
                                    ...newStudent,
                                    parentEmail: e.target.value,
                                  })
                                }
                                className="w-full p-3 bg-white rounded-xl border border-slate-200 text-sm font-semibold"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                                Parent Phone
                              </label>
                              <input
                                type="tel"
                                placeholder="(555) 012-3456"
                                value={newStudent.parentPhone}
                                onChange={(e) =>
                                  setNewStudent({
                                    ...newStudent,
                                    parentPhone: e.target.value,
                                  })
                                }
                                className="w-full p-3 bg-white rounded-xl border border-slate-200 text-sm font-semibold"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="border-t border-slate-200 my-4 pt-4">
                          <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3">
                            Medical & Health Information
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="space-y-1">
                              <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                                Allergies / Dietary Notes
                              </label>
                              <input
                                type="text"
                                placeholder="e.g. Peanuts, dairy"
                                value={newStudent.allergies}
                                onChange={(e) =>
                                  setNewStudent({
                                    ...newStudent,
                                    allergies: e.target.value,
                                  })
                                }
                                className="w-full p-3 bg-white rounded-xl border border-slate-200 text-sm font-semibold"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                                Chronic Conditions
                              </label>
                              <input
                                type="text"
                                placeholder="e.g. Asthma, diabetes"
                                value={newStudent.medicalConditions}
                                onChange={(e) =>
                                  setNewStudent({
                                    ...newStudent,
                                    medicalConditions: e.target.value,
                                  })
                                }
                                className="w-full p-3 bg-white rounded-xl border border-slate-200 text-sm font-semibold"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                                Emergency Contact
                              </label>
                              <input
                                type="text"
                                placeholder="Name and phone"
                                value={newStudent.emergencyContact}
                                onChange={(e) =>
                                  setNewStudent({
                                    ...newStudent,
                                    emergencyContact: e.target.value,
                                  })
                                }
                                className="w-full p-3 bg-white rounded-xl border border-slate-200 text-sm font-semibold"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="flex justify-end gap-3 pt-2">
                          <button
                            type="button"
                            onClick={() => setIsAddingStudent(false)}
                            className="px-5 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-xs font-black uppercase tracking-widest transition-all"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black uppercase tracking-widest border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] transition-all"
                          >
                            Save & Enroll Account
                          </button>
                        </div>
                      </form>
                    </div>
                  )}

                  {/* Students Table Panel (Incorporating Bold Typography list details) */}
                  <div className="bg-white border-2 border-slate-200 rounded-3xl overflow-hidden shadow-xs">
                    <div className="p-6 bg-slate-50/50 border-b border-slate-100 flex justify-between items-center">
                      <h3 className="text-lg font-black tracking-tight text-slate-950">
                        Student Cohort Performance Matrix
                      </h3>
                      <span className="text-xs bg-indigo-50 text-indigo-700 font-bold px-3 py-1.5 rounded-full uppercase font-mono border border-indigo-100">
                        Grade Level: Group 10
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-slate-50 border-b border-slate-200">
                          <tr>
                            <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                              Student Information
                            </th>
                            <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                              Academic GPA
                            </th>
                            <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                              Parent / Guardian Contacts
                            </th>
                            <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                              Health / Discipline
                            </th>
                            <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">
                              Grade State
                            </th>
                            <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {(() => {
                            const { students: paginatedStudents } =
                              getPaginatedStudents();
                            return paginatedStudents.map((student) => {
                              const average = calculateStudentAverage(
                                student.id,
                              );
                              const letterGrade = getLetterGrade(average);

                              return (
                                <tr
                                  key={student.id}
                                  className="hover:bg-slate-50/70 transition-colors"
                                >
                                  <td className="px-6 py-4">
                                    <div className="flex items-center space-x-3">
                                      <p className="text-base font-black text-slate-900">
                                        {student.name}
                                      </p>
                                      {((student.medicalInfo?.allergies &&
                                        (student.medicalInfo?.allergies
                                          .toLowerCase()
                                          .includes("peanut") ||
                                          student.medicalInfo?.allergies
                                            .toLowerCase()
                                            .includes("nut") ||
                                          student.medicalInfo?.allergies
                                            .toLowerCase()
                                            .includes("shellfish"))) ||
                                        (student.medicalInfo?.conditions &&
                                          student.medicalInfo?.conditions
                                            .toLowerCase()
                                            .includes("diabetes") &&
                                          student.status === "Active")) && (
                                        <span
                                          className="text-[9px] text-indigo-600 font-mono font-bold"
                                          title="Critical Medical Information Alert"
                                        >
                                          ⚕️
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2 mt-0.5">
                                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                                        {student.gradeLevel}
                                      </span>
                                      <span className="text-[10px] text-gray-300">
                                        •
                                      </span>
                                      <span className="text-[10px] text-indigo-600 font-mono font-bold uppercase">
                                        {student.id}
                                      </span>
                                      <span
                                        className={`px-2 py-1 text-[9px] font-black uppercase tracking-wider rounded-full ${
                                          student.status === "Graduated"
                                            ? "bg-indigo-100 text-indigo-700 border border-indigo-200"
                                            : student.status === "Transferred"
                                              ? "bg-amber-100 text-amber-700 border border-amber-200"
                                              : student.status === "Withdrawn"
                                                ? "bg-rose-100 text-rose-700 border border-rose-200"
                                                : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                                        }`}
                                      >
                                        {student.status || "Active"}
                                      </span>
                                    </div>
                                    {student.status &&
                                      student.status !== "Active" && (
                                        <p className="text-[10px] text-slate-400 mt-1">
                                          {student.status === "Graduated"
                                            ? `Graduated ${student.graduationDate || ""}`
                                            : student.status === "Transferred"
                                              ? `Transferred ${student.transferDate || ""}`
                                              : ""}
                                        </p>
                                      )}
                                  </td>
                                  <td className="px-6 py-4">
                                    <div className="flex items-baseline gap-2">
                                      <span className="text-xl font-black font-mono text-slate-900">
                                        {average}%
                                      </span>
                                      <span className="text-xs font-bold text-indigo-600">
                                        ({letterGrade})
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                                      Weighted Sum
                                    </p>
                                  </td>
                                  <td className="px-6 py-4 space-y-1">
                                    <div className="flex items-center gap-1.5 text-xs text-slate-700 font-bold">
                                      <span>{student.parentName}</span>
                                    </div>
                                    <div className="flex flex-col gap-0.5 text-[11px] text-slate-500 font-mono">
                                      <div className="flex items-center gap-1">
                                        <Mail className="w-3 h-3 text-slate-400" />{" "}
                                        {student.parentEmail}
                                      </div>
                                      {student.parentPhone && (
                                        <div className="flex items-center gap-1">
                                          <Phone className="w-3 h-3 text-slate-400" />{" "}
                                          {student.parentPhone}
                                        </div>
                                      )}
                                    </div>
                                  </td>
                                  <td className="px-6 py-4 text-sm text-slate-700 space-y-2">
                                    <div>
                                      <div className="text-[10px] uppercase tracking-widest text-slate-400 font-black">
                                        Medical Conditions
                                      </div>
                                      <div
                                        className={
                                          student.medicalInfo?.conditions &&
                                          student.medicalInfo?.conditions
                                            .toLowerCase()
                                            .includes("asthma")
                                            ? "bg-indigo-50 text-indigo-600 px-1 py-0.5 rounded"
                                            : student.medicalInfo?.conditions &&
                                                student.medicalInfo?.conditions
                                                  .toLowerCase()
                                                  .includes("diabetes")
                                              ? "bg-red-50 text-red-600 px-1 py-0.5 rounded"
                                              : "text-slate-500"
                                        }
                                      >
                                        {student.medicalInfo?.conditions ||
                                          "Not recorded"}
                                      </div>
                                    </div>
                                    <div>
                                      <div className="text-[10px] uppercase tracking-widest text-slate-400 font-black">
                                        Allergies
                                      </div>
                                      <div
                                        className={
                                          student.medicalInfo?.allergies &&
                                          (student.medicalInfo?.allergies
                                            .toLowerCase()
                                            .includes("peanut") ||
                                            student.medicalInfo?.allergies
                                              .toLowerCase()
                                              .includes("nut"))
                                            ? "bg-rose-50 text-rose-600 px-1 py-0.5 rounded font-medium"
                                            : student.medicalInfo?.allergies &&
                                                student.medicalInfo?.allergies
                                                  .toLowerCase()
                                                  .includes("shellfish")
                                              ? "bg-red-50 text-red-600 px-1 py-0.5 rounded font-medium"
                                              : student.medicalInfo?.allergies
                                                ? "bg-indigo-50 text-indigo-600 px-1 py-0.5 rounded"
                                                : "bg-emerald-50 text-emerald-600 px-1 py-0.5 rounded"
                                        }
                                        title={
                                          student.medicalInfo?.allergies &&
                                          student.medicalInfo?.allergies.trim() !==
                                            "" &&
                                          student.medicalInfo?.allergies
                                            .trim()
                                            .toLowerCase() !== "none"
                                            ? `Medical Alert: ${student.medicalInfo?.allergies}`
                                            : undefined
                                        }
                                      >
                                        {student.medicalInfo?.allergies ||
                                          "None"}
                                      </div>
                                    </div>
                                    <div>
                                      <div className="text-[10px] uppercase tracking-widest text-slate-400 font-black">
                                        Behavior
                                      </div>
                                      <div
                                        className={
                                          student.disciplineRecords?.length &&
                                          student.disciplineRecords?.length > 2
                                            ? "text-rose-600 font-medium cursor-pointer"
                                            : student.disciplineRecords
                                                  ?.length &&
                                                student.disciplineRecords
                                                  ?.length > 0
                                              ? "text-amber-600 cursor-pointer"
                                              : "text-emerald-600"
                                        }
                                        onClick={() => {
                                          if (
                                            student.disciplineRecords &&
                                            student.disciplineRecords.length > 0
                                          ) {
                                            const records =
                                              student.disciplineRecords
                                                .map(
                                                  (r, index) =>
                                                    `${index + 1}. ${r.date}: ${r.incident} - Action: ${r.actionTaken}${r.notes ? ` (Notes: ${r.notes})` : ""}`,
                                                )
                                                .join("\n");
                                            alert(
                                              `Discipline Records for ${student.name}:\n\n${records}`,
                                            );
                                          } else {
                                            alert(
                                              `No discipline records found for ${student.name}`,
                                            );
                                          }
                                        }}
                                        title={
                                          student.disciplineRecords &&
                                          student.disciplineRecords.length > 0
                                            ? `Click to view discipline details`
                                            : undefined
                                        }
                                      >
                                        {student.disciplineRecords?.length || 0}{" "}
                                        incident(s)
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-6 py-4 text-center align-middle">
                                    <div className="flex justify-center">
                                      <span
                                        className={`inline-flex items-center justify-center min-w-[140px] px-3 py-2 text-[10px] font-black uppercase tracking-wider rounded-full ${
                                          average >= 85
                                            ? "bg-emerald-150 text-emerald-800 border border-emerald-200"
                                            : average >= 70
                                              ? "bg-indigo-50 text-indigo-700 border border-indigo-100"
                                              : "bg-rose-50 text-rose-700 border border-rose-150"
                                        }`}
                                      >
                                        {average >= 85
                                          ? "Consistent"
                                          : average >= 70
                                            ? "Satisfactory"
                                            : "Needs Support"}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="px-6 py-4 text-right space-y-1.5 sm:space-y-0 sm:space-x-1.5">
                                    <button
                                      onClick={() =>
                                        startCommunicationForStudent(
                                          student.id,
                                          "performance",
                                        )
                                      }
                                      className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 hover:text-indigo-900 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all border border-indigo-100 cursor-pointer"
                                    >
                                      Draft Report
                                    </button>
                                    <button
                                      onClick={() =>
                                        setPrintDoc({
                                          type: "results",
                                          studentId: student.id,
                                        })
                                      }
                                      className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 hover:text-emerald-950 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all border border-emerald-200 cursor-pointer"
                                    >
                                      🖨️ Results
                                    </button>
                                    <button
                                      onClick={() =>
                                        handleAddDisciplineIncident(student.id)
                                      }
                                      className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 hover:text-amber-950 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all border border-amber-200 cursor-pointer"
                                    >
                                      Discipline
                                    </button>
                                    {student.status === "Active" && (
                                      <button
                                        onClick={() =>
                                          handleSetStudentStatus(
                                            student.id,
                                            "Transferred",
                                          )
                                        }
                                        className="px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-slate-900 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all border border-slate-200 cursor-pointer"
                                      >
                                        Transfer
                                      </button>
                                    )}
                                    {student.status === "Active" && (
                                      <button
                                        onClick={() =>
                                          handleSetStudentStatus(
                                            student.id,
                                            "Graduated",
                                          )
                                        }
                                        className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 hover:text-indigo-950 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all border border-indigo-200 cursor-pointer"
                                      >
                                        Graduate
                                      </button>
                                    )}
                                    <button
                                      onClick={() =>
                                        setPrintDoc({
                                          type: "invoice",
                                          studentId: student.id,
                                        })
                                      }
                                      className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 hover:text-amber-950 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all border border-amber-200 cursor-pointer"
                                    >
                                      💵 Invoice
                                    </button>
                                    <button
                                      onClick={() =>
                                        handleDeleteStudent(student.id)
                                      }
                                      className="p-2 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-all cursor-pointer inline-flex items-center align-middle"
                                      title="Remove student"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </td>
                                </tr>
                              );
                            });
                          })()}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Pagination Controls */}
                  <div className="bg-white border-2 border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="text-sm text-slate-600 font-semibold">
                      {(() => {
                        const {
                          students: paginatedStudents,
                          totalStudents,
                          totalPages,
                        } = getPaginatedStudents();
                        const startIndex =
                          (studentsCurrentPage - 1) * studentsPerPage + 1;
                        const endIndex = Math.min(
                          startIndex + paginatedStudents.length - 1,
                          totalStudents,
                        );
                        return `Showing ${startIndex}-${endIndex} of ${totalStudents} students`;
                      })()}
                    </div>

                    <div className="flex items-center gap-2">
                      {(() => {
                        const { totalPages } = getPaginatedStudents();
                        return (
                          <>
                            <button
                              onClick={() =>
                                setStudentsCurrentPage(
                                  Math.max(1, studentsCurrentPage - 1),
                                )
                              }
                              disabled={studentsCurrentPage === 1}
                              className="px-3 py-2 text-sm font-black border-2 border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-1"
                            >
                              <ChevronLeft className="w-4 h-4" />
                              Previous
                            </button>

                            <div className="flex items-center gap-1">
                              {Array.from(
                                { length: Math.min(5, totalPages) },
                                (_, i) => {
                                  let pageNum;
                                  if (totalPages <= 5) {
                                    pageNum = i + 1;
                                  } else if (studentsCurrentPage <= 3) {
                                    pageNum = i + 1;
                                  } else if (
                                    studentsCurrentPage >=
                                    totalPages - 2
                                  ) {
                                    pageNum = totalPages - 4 + i;
                                  } else {
                                    pageNum = studentsCurrentPage - 2 + i;
                                  }

                                  return (
                                    <button
                                      key={pageNum}
                                      onClick={() =>
                                        setStudentsCurrentPage(pageNum)
                                      }
                                      className={`w-10 h-10 text-sm font-black rounded-lg border-2 transition-all ${
                                        studentsCurrentPage === pageNum
                                          ? "bg-indigo-600 text-white border-slate-900 shadow-[2px_2px_0px_#0f172a]"
                                          : "border-slate-200 hover:bg-slate-50"
                                      }`}
                                    >
                                      {pageNum}
                                    </button>
                                  );
                                },
                              )}
                            </div>

                            <button
                              onClick={() =>
                                setStudentsCurrentPage(
                                  Math.min(totalPages, studentsCurrentPage + 1),
                                )
                              }
                              disabled={studentsCurrentPage === totalPages}
                              className="px-3 py-2 text-sm font-black border-2 border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-1"
                            >
                              Next
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              )}

            {/* 2. GRADES MATRIX GRID PANEL */}
            {activeTab === "grades" &&
              (isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "Student" ||
                currentUser.role === "School Admin") && (
                <div className="space-y-6" id="grades-view-panel">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-3xl font-black tracking-tight text-slate-900">
                        {currentUser.role === "Student"
                          ? "My Grades"
                          : "Academic Gradebook Matrix"}
                      </h2>
                      <p className="text-slate-500 mt-1">
                        {currentUser.role === "Student"
                          ? "Your personal academic scores and subject averages."
                          : currentUser.role === "Teacher" && mySubject
                            ? `Showing assignments for your subject: ${mySubject}`
                            : "Record homework scores, monitor averages, and customize curriculum components."}
                      </p>
                    </div>
                    {isSchoolAdminOrHigher && (
                      <div className="flex flex-wrap gap-2.5">
                        <button
                          onClick={() => setPrintDoc({ type: "class-report" })}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-widest px-5 py-3.5 rounded-2xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] transform hover:-translate-y-0.5 transition-all text-center cursor-pointer"
                        >
                          🖨️ Class Results PDF
                        </button>
                        <button
                          onClick={() => setIsAddingAssignment(true)}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest px-5 py-3.5 rounded-2xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] transform hover:-translate-y-0.5 transition-all"
                        >
                          <Plus className="w-4 h-4" /> Add Assignment
                        </button>
                      </div>
                    )}
                    {currentUser.role === "Student" && myStudentId && (
                      <button
                        onClick={() =>
                          setPrintDoc({
                            type: "results",
                            studentId: myStudentId,
                          })
                        }
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-widest px-5 py-3 rounded-2xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all"
                      >
                        🖨️ My Report Card PDF
                      </button>
                    )}
                  </div>

                  {/* Subject Filters — admin only */}
                  {isSchoolAdminOrHigher && (
                    <div
                      className="bg-white p-4 rounded-3xl border-2 border-slate-200 flex flex-wrap gap-2 items-center"
                      id="subject-filters-bar"
                    >
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mr-2">
                        Curriculum Filter:
                      </span>
                      {[
                        "All",
                        "Mathematics",
                        "Science",
                        "English Literature",
                        "History",
                        "Art & Design",
                      ].map((subj) => (
                        <button
                          key={subj}
                          onClick={() => setSelectedSubjectFilter(subj)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all border ${
                            selectedSubjectFilter === subj
                              ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                              : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          {subj}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Add Assignment Form Modal — admin only */}
                  {isAddingAssignment && isSchoolAdminOrHigher && (
                    <div className="bg-slate-50 p-6 rounded-3xl border-3 border-slate-900 shadow-[6px_6px_0px_#0f172a] relative animate-in fade-in zoom-in duration-200">
                      <button
                        onClick={() => setIsAddingAssignment(false)}
                        className="absolute top-4 right-4 text-slate-500 hover:text-slate-900 hover:bg-slate-100 p-2 rounded-full border border-slate-200 transition-all"
                      >
                        <X className="w-5 h-5" />
                      </button>
                      <h3 className="text-xl font-black mb-1 text-slate-950 flex items-center gap-2">
                        <BookOpen className="w-5 h-5 text-indigo-600" />
                        Define New Assignment Group
                      </h3>
                      <p className="text-gray-500 text-xs mb-6 font-medium">
                        This will initialize the task columns in the gradesheet
                        matching class averages.
                      </p>

                      <form
                        onSubmit={handleAddAssignment}
                        className="space-y-4"
                      >
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                              Subject Category
                            </label>
                            <select
                              value={newAssignment.subject}
                              onChange={(e) =>
                                setNewAssignment({
                                  ...newAssignment,
                                  subject: e.target.value as Subject,
                                })
                              }
                              className="w-full p-3 bg-white rounded-xl border border-slate-200 text-sm font-semibold text-slate-800"
                            >
                              <option value="Mathematics">Mathematics</option>
                              <option value="Science">Science</option>
                              <option value="English Literature">
                                English Literature
                              </option>
                              <option value="History">History</option>
                              <option value="Art & Design">Art & Design</option>
                            </select>
                          </div>
                          <div className="space-y-1 md:col-span-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                              Assignment Title *
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="e.g. Unit 4 Quadratic Equations"
                              value={newAssignment.title}
                              onChange={(e) =>
                                setNewAssignment({
                                  ...newAssignment,
                                  title: e.target.value,
                                })
                              }
                              className="w-full p-3 bg-white rounded-xl border border-slate-200 text-sm font-semibold"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                              Max Score Points *
                            </label>
                            <input
                              type="number"
                              required
                              min="1"
                              max="1000"
                              value={newAssignment.maxPoints}
                              onChange={(e) =>
                                setNewAssignment({
                                  ...newAssignment,
                                  maxPoints:
                                    parseInt(e.target.value, 10) || 100,
                                })
                              }
                              className="w-full p-3 bg-white rounded-xl border border-slate-200 text-sm font-semibold"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                              Scheduled Due Date
                            </label>
                            <input
                              type="date"
                              value={newAssignment.dueDate}
                              onChange={(e) =>
                                setNewAssignment({
                                  ...newAssignment,
                                  dueDate: e.target.value,
                                })
                              }
                              className="w-full p-3 bg-white rounded-xl border border-slate-200 text-sm font-mono font-semibold"
                            />
                          </div>
                        </div>

                        <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                          <button
                            type="button"
                            onClick={() => setIsAddingAssignment(false)}
                            className="px-5 py-2 text-slate-800 bg-slate-200 hover:bg-slate-300 rounded-xl text-xs font-black uppercase tracking-widest transition-all"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black uppercase tracking-widest border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] transition-all"
                          >
                            Initialize Assignment
                          </button>
                        </div>
                      </form>
                    </div>
                  )}

                  {/* ── Student: personal read-only grades view ── */}
                  {currentUser.role === "Student" &&
                    (() => {
                      const sid = myStudentId;
                      if (!sid)
                        return (
                          <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-6 text-center text-amber-800 font-bold text-sm">
                            Your account is not linked to a student record.
                            Contact the administrator.
                          </div>
                        );
                      const myGrades = grades.filter(
                        (g) => g.studentId === sid,
                      );
                      const subjectGroups = Array.from(
                        new Set(assignments.map((a) => a.subject)),
                      );
                      return (
                        <div className="space-y-4">
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                            {subjectGroups.map((subj) => {
                              const subjAsgs = assignments.filter(
                                (a) => a.subject === subj,
                              );
                              let earned = 0,
                                total = 0;
                              subjAsgs.forEach((a) => {
                                const g = myGrades.find(
                                  (gr) => gr.assignmentId === a.id,
                                );
                                if (g) {
                                  earned += g.score;
                                  total += a.maxPoints;
                                }
                              });
                              const pct =
                                total > 0
                                  ? Math.round((earned / total) * 100)
                                  : 0;
                              return (
                                <div
                                  key={subj}
                                  className="bg-white border-2 border-slate-200 rounded-2xl p-4"
                                >
                                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 truncate">
                                    {subj}
                                  </p>
                                  <p
                                    className={`text-2xl font-black mt-1 ${pct >= 70 ? "text-emerald-600" : "text-rose-600"}`}
                                  >
                                    {pct}%
                                  </p>
                                  <p className="text-[10px] text-slate-400 font-mono">
                                    {earned}/{total} pts
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                          <div className="bg-white border-2 border-slate-200 rounded-3xl overflow-hidden">
                            <table className="w-full text-left border-collapse">
                              <thead className="bg-slate-900 text-white">
                                <tr>
                                  <th className="px-5 py-3 text-[10px] font-black uppercase tracking-widest">
                                    Assignment
                                  </th>
                                  <th className="px-5 py-3 text-[10px] font-black uppercase tracking-widest">
                                    Subject
                                  </th>
                                  <th className="px-5 py-3 text-[10px] font-black uppercase tracking-widest text-center">
                                    Score
                                  </th>
                                  <th className="px-5 py-3 text-[10px] font-black uppercase tracking-widest text-center">
                                    Grade
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {assignments.length === 0 ? (
                                  <tr>
                                    <td
                                      colSpan={4}
                                      className="px-5 py-10 text-center text-slate-400 text-sm"
                                    >
                                      No assignments yet.
                                    </td>
                                  </tr>
                                ) : (
                                  assignments.map((asg) => {
                                    const g = myGrades.find(
                                      (gr) => gr.assignmentId === asg.id,
                                    );
                                    const score = g ? g.score : null;
                                    const pct =
                                      score !== null
                                        ? Math.round(
                                            (score / asg.maxPoints) * 100,
                                          )
                                        : null;
                                    return (
                                      <tr
                                        key={asg.id}
                                        className="hover:bg-slate-50 transition-colors"
                                      >
                                        <td className="px-5 py-3 font-bold text-slate-900 text-sm">
                                          {asg.title}
                                        </td>
                                        <td className="px-5 py-3 text-xs text-indigo-600 font-bold">
                                          {asg.subject}
                                        </td>
                                        <td className="px-5 py-3 text-center font-mono font-bold text-slate-700 text-sm">
                                          {score !== null ? (
                                            `${score} / ${asg.maxPoints}`
                                          ) : (
                                            <span className="text-slate-300 text-xs">
                                              Not graded
                                            </span>
                                          )}
                                        </td>
                                        <td className="px-5 py-3 text-center">
                                          {pct !== null ? (
                                            <span
                                              className={`px-2 py-1 rounded-lg text-xs font-black ${pct >= 70 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}
                                            >
                                              {getLetterGrade(pct)} ({pct}%)
                                            </span>
                                          ) : (
                                            <span className="text-slate-300 text-xs">
                                              —
                                            </span>
                                          )}
                                        </td>
                                      </tr>
                                    );
                                  })
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      );
                    })()}

                  {/* ── Teacher / Admin: editable gradebook matrix ── */}
                  {[
                    "Super Admin",
                    "Administrator",
                    "Teacher",
                    "School Admin",
                  ].includes(currentUser.role) && (
                    <div className="bg-white border-2 border-slate-200 rounded-3xl overflow-hidden shadow-xs">
                      <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div>
                          <h3 className="text-lg font-black tracking-tight text-slate-900">
                            Score Entry Spreadsheet
                          </h3>
                          <p className="text-xs text-slate-400">
                            {currentUser.role === "Teacher"
                              ? `Showing ${mySubject || "all"} assignments. You can edit scores for your subject only.`
                              : "Values update instantly and bounded below maximum specified points."}
                          </p>
                        </div>
                        <div className="flex gap-2 text-[10px] font-mono shrink-0">
                          <span className="bg-indigo-50 text-indigo-700 px-2 py-1 rounded-sm border border-indigo-100 font-bold">
                            Press Enter after typing
                          </span>
                          <span className="bg-emerald-50 text-emerald-700 px-2 py-1 rounded-sm border border-emerald-100 font-bold">
                            Max points verified
                          </span>
                        </div>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[800px]">
                          <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                            <tr>
                              <th className="px-6 py-4 sticky left-0 bg-slate-50 z-10 w-[240px]">
                                Student Index Name
                              </th>
                              <th className="px-6 py-4 text-center w-[120px]">
                                Overall GPA
                              </th>
                              {assignments
                                .filter((asg) => {
                                  if (currentUser.role === "Teacher")
                                    return mySubject
                                      ? asg.subject === mySubject
                                      : true;
                                  return (
                                    selectedSubjectFilter === "All" ||
                                    asg.subject === selectedSubjectFilter
                                  );
                                })
                                .map((asg) => (
                                  <th
                                    key={asg.id}
                                    className="px-4 py-4 text-center hover:bg-slate-100 transition-all border-l border-slate-100 min-w-[140px]"
                                  >
                                    <div
                                      className="text-[10px] font-black text-slate-800 tracking-tight line-clamp-1 truncate"
                                      title={asg.title}
                                    >
                                      {asg.title}
                                    </div>
                                    <div className="text-[9px] text-slate-500 font-normal normal-case pt-0.5 font-mono">
                                      Max:{" "}
                                      <span className="font-bold">
                                        {asg.maxPoints} pts
                                      </span>
                                    </div>
                                    <span className="text-[8px] tracking-widest text-indigo-600 uppercase block leading-none pt-0.5">
                                      {asg.subject}
                                    </span>
                                  </th>
                                ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {(() => {
                              const { students: paginatedStudents } =
                                getPaginatedStudents();
                              return paginatedStudents.map((student) => {
                                const overallAvg = calculateStudentAverage(
                                  student.id,
                                );
                                const letterGrade = getLetterGrade(overallAvg);
                                return (
                                  <tr
                                    key={student.id}
                                    className="hover:bg-slate-50/60 transition-colors"
                                  >
                                    <td className="px-6 py-4 font-black text-slate-900 sticky left-0 bg-white hover:bg-slate-50/60 z-10 border-r border-slate-100 shadow-[2px_0_5px_rgba(0,0,0,0.01)]">
                                      <div className="flex items-center justify-between gap-2">
                                        <span>{student.name}</span>
                                        {isSchoolAdminOrHigher && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setPrintDoc({
                                                type: "results",
                                                studentId: student.id,
                                              })
                                            }
                                            className="inline-flex items-center gap-1 text-[9px] font-mono text-indigo-600 hover:text-indigo-800 font-bold bg-indigo-100/60 hover:bg-indigo-100 border border-indigo-200 px-1.5 py-0.5 rounded cursor-pointer transition-all shrink-0"
                                          >
                                            🖨️ PDF
                                          </button>
                                        )}
                                      </div>
                                      <span className="block text-[9px] text-slate-400 font-bold font-mono uppercase tracking-wider mt-0.5">
                                        ID: {student.id}
                                      </span>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                      <span
                                        className={`px-2 py-1.5 rounded-lg text-xs font-black font-mono block ${overallAvg >= 85 ? "text-emerald-700 bg-emerald-50" : overallAvg >= 70 ? "text-indigo-700 bg-indigo-50" : "text-rose-700 bg-rose-50"}`}
                                      >
                                        {overallAvg}% ({letterGrade})
                                      </span>
                                    </td>
                                    {assignments
                                      .filter((asg) => {
                                        if (currentUser.role === "Teacher")
                                          return mySubject
                                            ? asg.subject === mySubject
                                            : true;
                                        return (
                                          selectedSubjectFilter === "All" ||
                                          asg.subject === selectedSubjectFilter
                                        );
                                      })
                                      .map((asg) => {
                                        const gradeObj = grades.find(
                                          (g) =>
                                            g.studentId === student.id &&
                                            g.assignmentId === asg.id,
                                        );
                                        const currentScore = gradeObj
                                          ? gradeObj.score
                                          : 0;
                                        const canEdit =
                                          isSchoolAdminOrHigher ||
                                          (currentUser.role === "Teacher" &&
                                            asg.subject === mySubject);
                                        return (
                                          <td
                                            key={asg.id}
                                            className="px-3 py-3 text-center border-l border-slate-100"
                                          >
                                            <div className="flex items-center justify-center gap-1.5">
                                              {canEdit ? (
                                                <input
                                                  type="number"
                                                  min="0"
                                                  max={asg.maxPoints}
                                                  value={currentScore}
                                                  onChange={(e) =>
                                                    handleScoreChange(
                                                      student.id,
                                                      asg.id,
                                                      e.target.value,
                                                    )
                                                  }
                                                  className="w-16 p-1 bg-slate-50 rounded-lg text-center border border-slate-200 text-xs font-mono font-bold hover:bg-slate-100 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden transition-all"
                                                />
                                              ) : (
                                                <span className="w-16 text-center text-xs font-mono font-bold text-slate-600">
                                                  {currentScore}
                                                </span>
                                              )}
                                              <span className="text-[10px] text-slate-400 font-mono font-medium">
                                                /&nbsp;{asg.maxPoints}
                                              </span>
                                            </div>
                                          </td>
                                        );
                                      })}
                                  </tr>
                                );
                              });
                            })()}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

            {/* 3. UNIFIED ATTENDANCE TRACKER - BIOMETRIC + STAFF + TIMETABLE */}
            {activeTab === "attendance" &&
              (isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "School Admin") && (
                <div className="p-4 sm:p-6" data-attendance-section>
                  <UnifiedAttendanceModule
                    students={studentsForView}
                    accounts={visibleAccounts}
                    currentUserRole={currentUser.role}
                    currentUserCentralAccountId={currentUser.centralAccountId}
                    attendanceRecords={attendance}
                    setAttendanceRecords={setAttendance}
                    staffAttendance={staffAttendanceForView}
                    setStaffAttendance={setStaffAttendance}
                    periods={periods}
                    setPeriods={setPeriods}
                  />
                </div>
              )}

            {/* 3. STUDENT ATTENDANCE HISTORY */}
            {activeTab === "attendance" &&
              ["Student"].includes(currentUser.role) && (
                <div className="space-y-6" id="attendance-view-panel">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-3xl font-black tracking-tight text-slate-900">
                        {currentUser.role === "Student"
                          ? "My Attendance Record"
                          : "Weekly Attendance Tracker"}
                      </h2>
                      <p className="text-slate-500 mt-1">
                        {currentUser.role === "Student"
                          ? "Your personal attendance history across all dates."
                          : "Select date calendars, batch execute present statuses, and capture unexcused remarks."}
                      </p>
                    </div>
                    {/* Batch buttons — admin/teacher only */}
                    {(isSchoolAdminOrHigher ||
                      currentUser.role === "Teacher") && (
                      <div className="flex flex-wrap gap-2 shrink-0">
                        <button
                          onClick={() => setAllAttendanceForDay("Present")}
                          className="px-4 py-2 bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 rounded-xl text-xs font-bold uppercase tracking-wider transition-all"
                        >
                          Mark All Present
                        </button>
                        <button
                          onClick={() => setAllAttendanceForDay("Absent")}
                          className="px-4 py-2 bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 rounded-xl text-xs font-bold uppercase tracking-wider transition-all"
                        >
                          Mark All Absent
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Date picker + stats — teacher/admin only */}
                  {(isSchoolAdminOrHigher ||
                    currentUser.role === "Teacher") && (
                    <div className="bg-white p-5 rounded-3xl border-2 border-slate-200 flex flex-col sm:flex-row gap-4 justify-between items-center shadow-xs">
                      <div className="flex items-center gap-3 w-full sm:w-auto">
                        <Calendar className="w-5 h-5 text-indigo-600 shrink-0" />
                        <span className="text-xs font-black uppercase tracking-widest text-slate-500 shrink-0">
                          Selected date:
                        </span>
                        <input
                          type="date"
                          value={attendanceDate}
                          onChange={(e) => setAttendanceDate(e.target.value)}
                          className="p-2.5 bg-slate-50 hover:bg-slate-100 cursor-pointer rounded-xl border border-slate-200 text-sm font-mono font-semibold text-slate-800 transition-all focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:bg-white"
                        />
                      </div>
                      <div className="flex gap-4 text-xs font-mono">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                          <span className="text-slate-500">
                            Present:{" "}
                            <b>
                              {
                                visibleAttendance.filter(
                                  (r) =>
                                    r.date === attendanceDate &&
                                    r.status === "Present",
                                ).length
                              }
                            </b>
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                          <span className="text-slate-500">
                            Late/Excused:{" "}
                            <b>
                              {
                                visibleAttendance.filter(
                                  (r) =>
                                    r.date === attendanceDate &&
                                    (r.status === "Late" ||
                                      r.status === "Excused"),
                                ).length
                              }
                            </b>
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                          <span className="text-slate-500">
                            Absent:{" "}
                            <b className="text-rose-600">
                              {
                                visibleAttendance.filter(
                                  (r) =>
                                    r.date === attendanceDate &&
                                    r.status === "Absent",
                                ).length
                              }
                            </b>
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── Student: personal read-only attendance history ── */}
                  {currentUser.role === "Student" &&
                    (() => {
                      const sid = myStudentId;
                      if (!sid)
                        return (
                          <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-6 text-center text-amber-800 font-bold text-sm">
                            Your account is not linked to a student record.
                            Contact the administrator.
                          </div>
                        );
                      const myRecords = visibleAttendance
                        .slice()
                        .sort((a, b) => b.date.localeCompare(a.date));
                      const presentCount = myRecords.filter(
                        (r) => r.status === "Present",
                      ).length;
                      const absentCount = myRecords.filter(
                        (r) => r.status === "Absent",
                      ).length;
                      const lateCount = myRecords.filter(
                        (r) => r.status === "Late",
                      ).length;
                      const rate =
                        myRecords.length > 0
                          ? Math.round(
                              ((presentCount + lateCount) / myRecords.length) *
                                100,
                            )
                          : 100;
                      return (
                        <div className="space-y-4">
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                            {[
                              {
                                label: "Attendance Rate",
                                value: `${rate}%`,
                                cls:
                                  rate >= 80
                                    ? "text-emerald-600"
                                    : "text-rose-600",
                              },
                              {
                                label: "Present",
                                value: presentCount,
                                cls: "text-emerald-600",
                              },
                              {
                                label: "Absent",
                                value: absentCount,
                                cls: "text-rose-600",
                              },
                              {
                                label: "Late",
                                value: lateCount,
                                cls: "text-amber-600",
                              },
                            ].map((c) => (
                              <div
                                key={c.label}
                                className="bg-white border-2 border-slate-200 rounded-2xl p-4"
                              >
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                                  {c.label}
                                </p>
                                <p
                                  className={`text-2xl font-black mt-1 ${c.cls}`}
                                >
                                  {c.value}
                                </p>
                              </div>
                            ))}
                          </div>
                          <div className="bg-white border-2 border-slate-200 rounded-3xl overflow-hidden">
                            <table className="w-full text-left border-collapse">
                              <thead className="bg-slate-900 text-white">
                                <tr>
                                  <th className="px-5 py-3 text-[10px] font-black uppercase tracking-widest">
                                    Date
                                  </th>
                                  <th className="px-5 py-3 text-[10px] font-black uppercase tracking-widest text-center">
                                    Status
                                  </th>
                                  <th className="px-5 py-3 text-[10px] font-black uppercase tracking-widest">
                                    Notes
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {myRecords.length === 0 ? (
                                  <tr>
                                    <td
                                      colSpan={3}
                                      className="px-5 py-10 text-center text-slate-400 text-sm"
                                    >
                                      No attendance records yet.
                                    </td>
                                  </tr>
                                ) : (
                                  myRecords.map((r) => {
                                    const badge =
                                      r.status === "Present"
                                        ? "bg-emerald-100 text-emerald-700"
                                        : r.status === "Absent"
                                          ? "bg-rose-100 text-rose-700"
                                          : r.status === "Late"
                                            ? "bg-amber-100 text-amber-700"
                                            : "bg-indigo-100 text-indigo-700";
                                    return (
                                      <tr
                                        key={r.id}
                                        className="hover:bg-slate-50 transition-colors"
                                      >
                                        <td className="px-5 py-3 font-mono font-bold text-slate-700 text-sm">
                                          {r.date}
                                        </td>
                                        <td className="px-5 py-3 text-center">
                                          <span
                                            className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${badge}`}
                                          >
                                            {r.status}
                                          </span>
                                        </td>
                                        <td className="px-5 py-3 text-xs text-slate-500">
                                          {r.notes || "—"}
                                        </td>
                                      </tr>
                                    );
                                  })
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      );
                    })()}

                  {/* ── Teacher / Admin: editable attendance register ── */}
                  {(isSchoolAdminOrHigher ||
                    currentUser.role === "Teacher") && (
                    <div className="bg-white border-2 border-slate-200 rounded-3xl overflow-hidden shadow-xs">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                          <tr>
                            <th className="px-6 py-4">Student</th>
                            <th className="px-6 py-4 text-center">
                              Status for {attendanceDate}
                            </th>
                            <th className="px-6 py-4 w-[240px]">
                              Remarks / Excusal
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {studentsForView.map((student) => {
                            const record = visibleAttendance
                              .filter((r) => r.date === attendanceDate)
                              .find((r) => r.studentId === student.id);
                            const statusVal = record
                              ? record.status
                              : "Present";
                            const noteVal = record ? record.notes || "" : "";
                            return (
                              <tr
                                key={student.id}
                                className="hover:bg-slate-50/60 transition-colors"
                              >
                                <td className="px-6 py-4">
                                  <p className="font-black text-slate-900 text-base">
                                    {student.name}
                                  </p>
                                  <p className="text-[10px] text-indigo-600 font-mono font-bold mt-0.5 uppercase tracking-wider">
                                    ID: {student.id} • {student.gradeLevel}
                                  </p>
                                </td>
                                <td className="px-6 py-4">
                                  <div className="flex justify-center items-center gap-2">
                                    {(
                                      [
                                        "Present",
                                        "Late",
                                        "Absent",
                                        "Excused",
                                      ] as AttendanceStatus[]
                                    ).map((status) => {
                                      let style = "";
                                      if (status === "Present")
                                        style =
                                          statusVal === "Present"
                                            ? "bg-emerald-500 text-white border-emerald-600"
                                            : "bg-slate-55 border-slate-200 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700";
                                      if (status === "Late")
                                        style =
                                          statusVal === "Late"
                                            ? "bg-amber-500 text-white border-amber-600"
                                            : "bg-slate-55 border-slate-200 text-slate-500 hover:bg-amber-50 hover:text-amber-700";
                                      if (status === "Absent")
                                        style =
                                          statusVal === "Absent"
                                            ? "bg-rose-500 text-white border-rose-600"
                                            : "bg-slate-55 border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-700";
                                      if (status === "Excused")
                                        style =
                                          statusVal === "Excused"
                                            ? "bg-indigo-600 text-white border-indigo-700"
                                            : "bg-slate-55 border-slate-200 text-slate-500 hover:bg-indigo-50 hover:text-indigo-700";
                                      return (
                                        <button
                                          key={status}
                                          onClick={() =>
                                            updateAttendanceStatus(
                                              student.id,
                                              status,
                                            )
                                          }
                                          className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-all ${style}`}
                                        >
                                          {status}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </td>
                                <td className="px-6 py-4">
                                  <input
                                    type="text"
                                    placeholder="e.g. Doctor note..."
                                    value={noteVal}
                                    onChange={(e) =>
                                      updateAttendanceStatus(
                                        student.id,
                                        statusVal,
                                        e.target.value,
                                      )
                                    }
                                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-hidden focus:ring-1 focus:ring-indigo-500 transition-all focus:bg-white"
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

            {/* 3B. BIOMETRIC ATTENDANCE REGISTER (Now Part of Unified Module) */}
            {activeTab === "biometric" &&
              (isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "School Admin") && (
                <div className="p-4 sm:p-6" data-biometric-section>
                  <UnifiedAttendanceModule
                    students={studentsForView}
                    accounts={visibleAccounts}
                    currentUserRole={currentUser.role}
                    currentUserCentralAccountId={currentUser.centralAccountId}
                    attendanceRecords={attendance}
                    setAttendanceRecords={setAttendance}
                    staffAttendance={staffAttendanceForView}
                    setStaffAttendance={setStaffAttendance}
                    periods={periods}
                    setPeriods={setPeriods}
                  />
                </div>
              )}

            {/* 4. PARENT COMMUNICATION HUB (AI GENERATOR) */}
            {activeTab === "communications" &&
              (isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "School Admin") && (
                <div className="space-y-6" id="communications-view-panel">
                  <div>
                    <h2 className="text-3xl font-black tracking-tight text-slate-900">
                      AI-Powered Parent Messenger Hub
                    </h2>
                    <p className="text-slate-500 mt-1">
                      Compose tailored email announcements integrated with
                      academic statistics and draft logs dynamically.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Left Column: Email Composer */}
                    <div className="lg:col-span-7 bg-white p-6 border-2 border-slate-900 rounded-3xl shadow-[4px_4px_0px_#0f172a] space-y-5 flex-shrink-0">
                      <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                        <h3 className="text-lg font-black text-slate-950 flex items-center gap-2">
                          <Sparkles className="w-5 h-5 text-indigo-600" />
                          Interactive AI draft Composer
                        </h3>
                        <span className="text-[9px] bg-slate-100 border border-slate-200 font-black uppercase tracking-widest text-slate-500 px-2 py-1 rounded">
                          Vite proxy active
                        </span>
                      </div>

                      <div className="space-y-4">
                        {/* Student dropdown */}
                        <div className="space-y-1">
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                            1. Target Student Index
                          </label>
                          <select
                            value={commStudentId}
                            onChange={(e) => setCommStudentId(e.target.value)}
                            className="w-full p-3 bg-slate-50 rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-sm font-semibold text-slate-800 transition-all"
                          >
                            <option value="">
                              -- Choose Roster Student --
                            </option>
                            {studentsForView.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.name} ({s.gradeLevel})
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Context Cards when selected */}
                        {activeCommStudent && (
                          <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                            <div>
                              <p className="text-[9px] font-black uppercase text-indigo-400">
                                Recipient Parent Name
                              </p>
                              <p className="font-bold text-slate-900 text-sm">
                                {activeCommStudent.parentName}
                              </p>
                              <p className="text-slate-500 font-mono text-[11px] mt-0.5">
                                {activeCommStudent.parentEmail}
                              </p>
                            </div>
                            <div>
                              <p className="text-[9px] font-black uppercase text-indigo-400">
                                Current Academic Grades average
                              </p>
                              <p className="font-bold text-slate-950 text-sm">
                                {calculateStudentAverage(activeCommStudent.id)}%
                                (
                                {getLetterGrade(
                                  calculateStudentAverage(activeCommStudent.id),
                                )}
                                )
                              </p>
                              <p className="text-slate-400 font-mono text-[10px] mt-0.5">
                                Calculated over{" "}
                                {
                                  grades.filter(
                                    (g) => g.studentId === activeCommStudent.id,
                                  ).length
                                }{" "}
                                assignments
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Tone and Category */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                              2. Message Theme Category
                            </label>
                            <select
                              value={commCategory}
                              onChange={(e) =>
                                setCommCategory(e.target.value as any)
                              }
                              className="w-full p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold"
                            >
                              <option value="performance">
                                Academic Performance
                              </option>
                              <option value="attendance">
                                Classroom Attendance
                              </option>
                              <option value="behavior">
                                Student behavior profile
                              </option>
                              <option value="announcement">
                                Parent announcements general
                              </option>
                            </select>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                              3. Narrative Writing Tone
                            </label>
                            <select
                              value={commTone}
                              onChange={(e) =>
                                setCommTone(e.target.value as any)
                              }
                              className="w-full p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold"
                            >
                              <option value="encouraging">
                                Encouraging & supportive
                              </option>
                              <option value="firm">
                                Firm & corrective intervention
                              </option>
                              <option value="informative">
                                Informative & factual reports
                              </option>
                              <option value="celebratory">
                                Celebratory & outstanding honors
                              </option>
                            </select>
                          </div>
                        </div>

                        {/* Teacher notes */}
                        <div className="space-y-1">
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                            4. Additional Teacher Notes & Incident Remarks
                          </label>
                          <textarea
                            placeholder="e.g. Emma led the debate session. Jackson missed the unit test rewrite or did great presenting the history timeline."
                            value={commTeacherNotes}
                            onChange={(e) =>
                              setCommTeacherNotes(e.target.value)
                            }
                            rows={3}
                            className="w-full p-3 bg-slate-50 rounded-2xl border border-slate-200 focus:outline-hidden text-xs font-semibold"
                          />
                        </div>

                        {/* Generate Button */}
                        <div className="pt-2">
                          <button
                            type="button"
                            disabled={isDrafting || !commStudentId}
                            onClick={generateAiDraftMessage}
                            className={`w-full py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest transition-all ${
                              !commStudentId
                                ? "bg-slate-100 text-slate-400 cursor-not-allowed border-slate-200 border"
                                : "bg-indigo-600 hover:bg-indigo-700 text-white border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] transform hover:-translate-y-0.5 duration-200"
                            }`}
                          >
                            {isDrafting
                              ? "Calling Gemini API proxy..."
                              : "Generate AI Mail draft"}
                          </button>
                        </div>

                        {/* Draft Results Preview Box Card */}
                        {(draftedBody || draftError) && (
                          <div className="bg-slate-50 rounded-2xl border p-4 space-y-3 mt-4">
                            {draftError ? (
                              <div className="text-xs text-rose-600 font-bold bg-rose-50 p-2.5 rounded-lg">
                                ⚠️ Error: {draftError}
                              </div>
                            ) : (
                              <>
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded font-mono">
                                    {draftMode === "ai"
                                      ? "✨ GEMINI AI DRAFTED"
                                      : "📝 TEMPLATE DRAFT"}
                                  </span>
                                  <span className="text-[9px] text-slate-400">
                                    Review & Edit text below
                                  </span>
                                </div>

                                {/* Quota / fallback warning */}
                                {draftWarning && (
                                  <div className="text-xs text-amber-700 font-semibold bg-amber-50 border border-amber-200 p-2.5 rounded-lg leading-relaxed">
                                    ⚠️ {draftWarning}
                                  </div>
                                )}

                                <div className="space-y-2">
                                  <input
                                    type="text"
                                    value={draftedSubject}
                                    onChange={(e) =>
                                      setDraftedSubject(e.target.value)
                                    }
                                    placeholder="Email subject heading"
                                    className="w-full p-2 bg-white rounded-lg border border-slate-250 font-bold text-slate-900 text-xs"
                                  />
                                  <textarea
                                    value={draftedBody}
                                    onChange={(e) =>
                                      setDraftedBody(e.target.value)
                                    }
                                    placeholder="Deliverable content body..."
                                    rows={10}
                                    className="w-full p-3 bg-white rounded-xl border border-slate-250 text-xs leading-relaxed font-semibold font-mono"
                                  />
                                </div>

                                <div className="flex justify-end gap-2 pt-2">
                                  <button
                                    type="button"
                                    onClick={handleSaveCommunicationLog}
                                    className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-1 shadow-2xs border border-emerald-600"
                                  >
                                    <Check className="w-4 h-4" />
                                    Log & Send Mail
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right Column: Historical logs */}
                    <div className="lg:col-span-5 bg-white p-6 border-slate-200 border rounded-3xl space-y-4">
                      <div>
                        <h3 className="text-md font-black text-slate-900">
                          Historical parent logs feed
                        </h3>
                        <p className="text-xs text-slate-400">
                          List of archived and dispatched updates
                        </p>
                      </div>

                      {communications.length > 0 ? (
                        <div className="space-y-4 max-h-[640px] overflow-y-auto pr-1">
                          {communications.map((log) => (
                            <div
                              key={log.id}
                              className="p-4 bg-slate-50 hover:bg-slate-100/80 rounded-2xl border border-slate-200 transition-all space-y-2 relative group"
                            >
                              <button
                                onClick={() =>
                                  handleDeleteCommunicationLog(log.id)
                                }
                                className="absolute top-3 right-3 text-slate-400 hover:text-rose-600 p-1 rounded-sm opacity-0 group-hover:opacity-100 transition-opacity"
                                title="Delete message record"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>

                              <div className="flex items-start justify-between">
                                <div>
                                  <span
                                    className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full inline-block mb-1.5 ${
                                      log.category === "performance"
                                        ? "bg-indigo-50 text-indigo-700"
                                        : log.category === "attendance"
                                          ? "bg-amber-50 text-amber-700"
                                          : "bg-slate-200 text-slate-700"
                                    }`}
                                  >
                                    {log.category}
                                  </span>
                                  <h4 className="font-bold text-slate-900 text-sm leading-tight">
                                    {log.recipientName}
                                  </h4>
                                  <p className="text-[10px] text-indigo-600 font-mono font-bold uppercase">
                                    {log.studentName}'s parent
                                  </p>
                                </div>

                                <div className="text-right text-[10px] text-slate-400 font-mono pr-4">
                                  {new Date(log.sentAt).toLocaleDateString()}
                                </div>
                              </div>

                              <div className="border-t border-slate-200/50 pt-2 space-y-1">
                                <p className="text-[11px] font-bold text-slate-900">
                                  {log.subject}
                                </p>
                                <p className="text-[11px] text-slate-600 leading-normal font-mono white-space-pre-line line-clamp-4 bg-white p-2.5 rounded-lg border border-slate-100">
                                  {log.body}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="py-12 border-2 border-dashed border-slate-200 rounded-3xl text-center text-slate-400 text-sm flex flex-col items-center justify-center gap-2">
                          <MessageSquare className="w-8 h-8 text-slate-300" />
                          <span>No notifications dispatched this term.</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

            {/* 5. SCHOOL ACCOUNTS & ROLES (ACCOUNTS MANAGER & switcher) */}
            {/* 5. SCHOOL ACCOUNTS & ROLES (ACCOUNTS MANAGER & switcher) */}
            {activeTab === "accounts" && currentUser.role === "Teacher" && (
              <div className="space-y-6" id="teacher-profile-management">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-3xl font-black tracking-tight text-slate-900">
                      My Teacher Profile
                    </h2>
                    <p className="text-slate-500 mt-1">
                      Manage your leave requests, schedule, and performance
                      reviews
                    </p>
                  </div>
                </div>

                {/* Teacher's Own Profile Card */}
                <div className="bg-white p-6 border-2 border-slate-900 rounded-3xl shadow-[4px_4px_0px_#0f172a]">
                  <div className="flex items-center gap-4 mb-6">
                    <div
                      className={`w-16 h-16 rounded-full flex items-center justify-center font-black border-2 border-slate-900 text-white ${currentUser.avatarColor}`}
                    >
                      {currentUser.initials}
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-slate-900">
                        {currentUser.name}
                      </h3>
                      <p className="text-slate-500">{currentUser.email}</p>
                      <p className="text-sm text-emerald-600 font-semibold">
                        {currentUser.subjectArea} Teacher
                      </p>
                    </div>
                  </div>

                  {currentUser.employeeProfile && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                        <div className="text-center">
                          <p className="text-xs font-black uppercase tracking-widest text-slate-400">
                            Employee #
                          </p>
                          <p className="text-lg font-black text-slate-900">
                            {currentUser.employeeProfile.employeeNumber}
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs font-black uppercase tracking-widest text-slate-400">
                            Leave Balance
                          </p>
                          <p className="text-lg font-black text-emerald-600">
                            {calculateLeaveBalance(
                              currentUser.employeeProfile.hireDate,
                            ).toFixed(1)}{" "}
                            days
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs font-black uppercase tracking-widest text-slate-400">
                            Performance
                          </p>
                          <p className="text-lg font-black text-indigo-600">
                            {currentUser.employeeProfile.performanceRating}/5
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs font-black uppercase tracking-widest text-slate-400">
                            Pay Frequency
                          </p>
                          <p className="text-lg font-black text-slate-900">
                            {currentUser.employeeProfile.payFrequency}
                          </p>
                        </div>
                      </div>

                      {/* Teacher Self-Management Actions */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            askLeaveRequestForStaff(currentUser.id)
                          }
                          className="px-4 py-3 bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-black uppercase rounded-xl border border-amber-200 transition-all"
                        >
                          Request Leave
                        </button>
                        <button
                          type="button"
                          onClick={() => allocateTimetableSlot(currentUser.id)}
                          className="px-4 py-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-black uppercase rounded-xl border border-indigo-200 transition-all"
                        >
                          Add Schedule
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            submitPerformanceReview(currentUser.id)
                          }
                          className="px-4 py-3 bg-violet-50 hover:bg-violet-100 text-violet-700 text-xs font-black uppercase rounded-xl border border-violet-200 transition-all"
                        >
                          Self Review
                        </button>
                      </div>

                      {/* Teacher: personal leave history */}
                      {(() => {
                        const myLeave =
                          currentUser.employeeProfile.leaveRequests || [];
                        return myLeave.length > 0 ? (
                          <div className="mt-2">
                            <p className="text-xs font-black uppercase tracking-widest text-slate-500 mb-2">
                              My Leave Requests
                            </p>
                            <div className="space-y-2">
                              {[...myLeave].reverse().map((lr) => (
                                <div
                                  key={lr.id}
                                  className="flex items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5"
                                >
                                  <div>
                                    <p className="text-xs font-black text-slate-900">
                                      {lr.type} · {lr.startDate} → {lr.endDate}
                                    </p>
                                    <p className="text-[10px] text-slate-400 mt-0.5">
                                      {lr.reason}
                                    </p>
                                  </div>
                                  <span
                                    className={`text-[10px] font-black px-2 py-1 rounded-full border shrink-0 ${
                                      lr.status === "Approved"
                                        ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                                        : lr.status === "Declined"
                                          ? "bg-rose-50 text-rose-700 border-rose-300"
                                          : "bg-amber-50 text-amber-700 border-amber-300"
                                    }`}
                                  >
                                    {lr.status}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : null;
                      })()}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "accounts" &&
              currentUser.role !== "Super Admin" &&
              currentUser.role !== "Teacher" &&
              currentUser.role !== "School Admin" &&
              currentUser.role !== "Administrator" && (
                <div
                  className="bg-white border-3 border-slate-900 rounded-3xl p-8 max-w-xl mx-auto text-center shadow-[6px_6px_0px_#0f172a] space-y-4 my-12"
                  id="accounts-access-denied"
                >
                  <div className="w-16 h-16 bg-rose-50 border-2 border-rose-900 rounded-full flex items-center justify-center mx-auto text-rose-700">
                    <Shield className="w-8 h-8 font-black" />
                  </div>
                  <h3 className="text-2xl font-black text-slate-950 uppercase tracking-tight">
                    Access Denied
                  </h3>
                  <p className="text-sm text-slate-500 font-semibold leading-relaxed">
                    You do not possess the required administrator security
                    clearance/roles to view or manage school personnel database
                    registers.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("dashboard")}
                    className="mt-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest py-3 px-6 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] cursor-pointer"
                  >
                    Return to Dashboard
                  </button>
                </div>
              )}

            {/* 5. SCHOOL ACCOUNTS & ROLES (ACCOUNTS MANAGER & switcher) */}
            {activeTab === "accounts" && canManageSubscriptions && (
                <div className="space-y-6" id="accounts-management-hub">
                  <div>
                    <h2 className="text-3xl font-black tracking-tight text-slate-900">
                      School Accounts & Roles Manager
                    </h2>
                    <p className="text-slate-500 mt-1">
                      Create user accounts, manage role permissions, and
                      instantly switch active simulation sessions.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 mb-4">
                    <button
                      type="button"
                      onClick={() => setAccountsPageTab("accounts")}
                      className={`px-4 py-2 rounded-2xl text-xs font-black uppercase tracking-widest transition-all ${accountsPageTab === "accounts" ? "bg-indigo-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
                    >
                      Accounts
                    </button>
                    <button
                      type="button"
                      onClick={() => setAccountsPageTab("leave-requests")}
                      className={`px-4 py-2 rounded-2xl text-xs font-black uppercase tracking-widest transition-all ${accountsPageTab === "leave-requests" ? "bg-indigo-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
                    >
                      Leave Requests
                    </button>
                  </div>
                  {accountsPageTab === "accounts" && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      <form
                        onSubmit={handleCreateAccount}
                        className="lg:col-span-5 space-y-6"
                      >
                        <div className="border-b border-slate-150 pb-2.5">
                          <h3 className="text-lg font-black text-slate-950 flex items-center gap-1.5">
                            <UserPlus className="text-indigo-600 w-5 h-5 animate-pulse" />
                            Create Different User Account
                          </h3>
                          <p className="text-xs text-slate-400">
                            Add custom parent, teacher, or authority profile
                            entries to the MwanaLearn system.
                          </p>
                        </div>

                        <div className="space-y-3">
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                              Display Name
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="e.g. Richard Hendricks"
                              value={newAccountForm.name}
                              onChange={(e) =>
                                setNewAccountForm({
                                  ...newAccountForm,
                                  name: e.target.value,
                                })
                              }
                              className="w-full px-4 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-hidden text-slate-800"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                              Primary Email Address
                            </label>
                            <input
                              type="email"
                              required
                              placeholder="e.g. richard@piedpiper.com"
                              value={newAccountForm.email}
                              onChange={(e) =>
                                setNewAccountForm({
                                  ...newAccountForm,
                                  email: e.target.value,
                                })
                              }
                              className="w-full px-4 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-hidden text-slate-800"
                            />
                          </div>

                          <div className="space-y-1 bg-rose-50/40 p-3 rounded-xl border border-rose-200/60">
                            <label className="text-[10px] font-black uppercase tracking-widest text-rose-800 flex items-center gap-1">
                              <Shield className="w-3.5 h-3.5" />
                              Account Password (Required)
                            </label>
                            <input
                              type="password"
                              required
                              placeholder="Create a secure password"
                              value={newAccountForm.password}
                              onChange={(e) =>
                                setNewAccountForm({
                                  ...newAccountForm,
                                  password: e.target.value,
                                })
                              }
                              className="w-full px-4 py-3 bg-white rounded-xl border border-rose-200 text-sm font-semibold focus:outline-hidden text-slate-800"
                              minLength={6}
                            />
                            <p className="text-[9px] text-rose-600 font-semibold">
                              All accounts require a password to sign in.
                              Minimum 6 characters.
                            </p>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                              Database Role Profile
                            </label>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                              {(
                                availableRoleOptions as readonly (typeof availableRoleOptions)[number][]
                              ).map((roleOpt) => (
                                <button
                                  key={roleOpt}
                                  type="button"
                                  onClick={() =>
                                    setNewAccountForm({
                                      ...newAccountForm,
                                      role: roleOpt,
                                      centralAccountId:
                                        currentUser.role === "School Admin"
                                          ? currentUser.centralAccountId || ""
                                          : "",
                                      linkedStudentId: "",
                                    })
                                  }
                                  className={`py-2 px-1 rounded-xl text-center text-[10px] font-black uppercase border transition-all cursor-pointer ${
                                    newAccountForm.role === roleOpt
                                      ? "bg-indigo-600 text-white border-indigo-700 font-extrabold shadow-2xs"
                                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 font-bold"
                                  }`}
                                >
                                  {roleOpt}
                                </button>
                              ))}
                            </div>
                          </div>

                          {!["School", "Super Admin"].includes(
                            newAccountForm.role,
                          ) && (
                            <div className="space-y-3 bg-amber-50/40 p-4 rounded-xl border border-amber-200/60 animate-in fade-in slide-in-from-top-1 duration-100">
                              <div className="space-y-1">
                                <label className="text-[10px] font-black uppercase tracking-wide text-amber-805 flex items-center gap-1">
                                  <Users className="w-3.5 h-3.5" />
                                  Central School Account
                                </label>
                                {/* School-level users (Administrator, School Admin, Teacher, etc.)
                                    are always scoped to their own school — no selector needed */}
                                {currentUser.role !== "Super Admin" ? (
                                  <div className="rounded-xl bg-emerald-50 p-3 border border-emerald-200 text-emerald-800 text-[10px] font-semibold flex items-center gap-2">
                                    <span className="w-2 h-2 bg-emerald-500 rounded-full shrink-0" />
                                    <span>
                                      This account will be automatically linked to{" "}
                                      <strong>
                                        {registeredSchools.find(s => s.id === ((currentUser as any).schoolId || currentUser.centralAccountId))?.name
                                          || currentUser.name
                                          || "your school"}
                                      </strong>
                                    </span>
                                  </div>
                                ) : (
                                  <>
                                    <select
                                      value={newAccountForm.centralAccountId}
                                      onChange={(e) =>
                                        setNewAccountForm({
                                          ...newAccountForm,
                                          centralAccountId: e.target.value,
                                        })
                                      }
                                      className="w-full p-2.5 bg-white border border-slate-200 rounded-lg text-xs font-bold"
                                    >
                                      <option value="">
                                        -- Select school --
                                      </option>
                                      {registeredSchools.map((school) => (
                                        <option key={school.id} value={school.id}>
                                          {school.name} [{school.plan}]
                                        </option>
                                      ))}
                                    </select>
                                    {registeredSchools.length === 0 && (
                                      <p className="text-[9px] text-amber-600 font-semibold mt-2">
                                        No schools registered yet. Register a school first via the Schools Registry tab.
                                      </p>
                                    )}
                                  </>
                                )}
                              </div>

                              {(newAccountForm.role === "Parent" ||
                                newAccountForm.role === "Student") && (
                                <div className="space-y-1">
                                  <label className="text-[10px] font-black uppercase tracking-wide text-amber-805 flex items-center gap-1">
                                    <Users className="w-3.5 h-3.5" />
                                    {newAccountForm.role === "Student"
                                      ? "Link Student Academic Record"
                                      : "Link Parent to Registered Student"}
                                  </label>
                                  <select
                                    required
                                    value={newAccountForm.linkedStudentId}
                                    onChange={(e) =>
                                      setNewAccountForm({
                                        ...newAccountForm,
                                        linkedStudentId: e.target.value,
                                      })
                                    }
                                    className="w-full p-2.5 bg-white border border-slate-200 rounded-lg text-xs font-bold"
                                  >
                                    <option value="">
                                      -- Select student record --
                                    </option>
                                    {studentsForView.map((s) => (
                                      <option key={s.id} value={s.id}>
                                        {s.name} ({s.gradeLevel} — ID: {s.id})
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              )}

                              <span className="text-[9px] text-slate-400 font-mono block mt-1">
                                {newAccountForm.role === "Accountant"
                                  ? "This accountant account will be owned by the selected school entity."
                                  : newAccountForm.role === "Student"
                                    ? "Student accounts are nested under the chosen school and tied to a student record."
                                    : "Parent accounts are tied to both the school and a linked student record."}
                              </span>
                            </div>
                          )}

                          {newAccountForm.role === "Teacher" && (
                            <div className="space-y-1 bg-emerald-50/40 p-3 rounded-xl border border-emerald-200/60 animate-in fade-in slide-in-from-top-1 duration-100">
                              <label className="text-[10px] font-black uppercase tracking-wide text-emerald-800 flex items-center gap-1">
                                <BookOpen className="w-3.5 h-3.5" />
                                Subject Area Specialty
                              </label>
                              <select
                                required
                                value={newAccountForm.subjectArea}
                                onChange={(e) =>
                                  setNewAccountForm({
                                    ...newAccountForm,
                                    subjectArea: e.target.value,
                                  })
                                }
                                className="w-full p-2.5 bg-white border border-slate-200 rounded-lg text-xs font-bold"
                              >
                                <optgroup label="Core Subjects">
                                  <option value="Mathematics">
                                    Mathematics
                                  </option>
                                  <option value="English Language">
                                    English Language
                                  </option>
                                  <option value="English Literature">
                                    English Literature
                                  </option>
                                  <option value="Shona">Shona</option>
                                  <option value="Ndebele">Ndebele</option>
                                </optgroup>
                                <optgroup label="Sciences">
                                  <option value="Science">
                                    Combined Science
                                  </option>
                                  <option value="Biology">Biology</option>
                                  <option value="Chemistry">Chemistry</option>
                                  <option value="Physics">Physics</option>
                                  <option value="Physical Science">
                                    Physical Science
                                  </option>
                                </optgroup>
                                <optgroup label="Humanities & Social Sciences">
                                  <option value="History">History</option>
                                  <option value="Geography">Geography</option>
                                  <option value="Religious & Moral Education">
                                    Religious & Moral Education (RME)
                                  </option>
                                  <option value="Divinity">Divinity</option>
                                  <option value="Bible Knowledge">
                                    Bible Knowledge
                                  </option>
                                </optgroup>
                                <optgroup label="Commerce & Business">
                                  <option value="Accounts">Accounts</option>
                                  <option value="Commerce">Commerce</option>
                                  <option value="Business Studies">
                                    Business Studies
                                  </option>
                                  <option value="Economics">Economics</option>
                                </optgroup>
                                <optgroup label="Technical & Vocational">
                                  <option value="Agriculture">
                                    Agriculture
                                  </option>
                                  <option value="Fashion & Fabrics">
                                    Fashion & Fabrics
                                  </option>
                                  <option value="Food & Nutrition">
                                    Food & Nutrition
                                  </option>
                                  <option value="Building Studies">
                                    Building Studies
                                  </option>
                                  <option value="Technical Graphics">
                                    Technical Graphics
                                  </option>
                                  <option value="Woodwork">Woodwork</option>
                                  <option value="Metalwork">Metalwork</option>
                                </optgroup>
                                <optgroup label="Arts & Languages">
                                  <option value="Art & Design">
                                    Art & Design
                                  </option>
                                  <option value="Music">Music</option>
                                  <option value="French">French</option>
                                  <option value="Portuguese">Portuguese</option>
                                </optgroup>
                                <optgroup label="Technology & Computing">
                                  <option value="Computer Science">
                                    Computer Science
                                  </option>
                                  <option value="Information Technology">
                                    Information Technology
                                  </option>
                                </optgroup>
                                <optgroup label="Physical Education">
                                  <option value="Physical Education">
                                    Physical Education (PE)
                                  </option>
                                  <option value="Sports">Sports & Games</option>
                                </optgroup>
                                <optgroup label="Primary School Subjects">
                                  <option value="General Primary">
                                    General Primary Education
                                  </option>
                                  <option value="ECD">
                                    Early Childhood Development (ECD)
                                  </option>
                                  <option value="Environmental Science">
                                    Environmental Science
                                  </option>
                                  <option value="Mass Displays">
                                    Mass Displays
                                  </option>
                                </optgroup>
                              </select>
                            </div>
                          )}

                          {(newAccountForm.role === "Teacher" ||
                            newAccountForm.role === "Accountant" ||
                            newAccountForm.role === "Administrator" ||
                            newAccountForm.role === "Super Admin") && (
                            <div className="space-y-4 bg-slate-50/80 p-4 rounded-3xl border border-slate-200">
                              <div className="text-xs uppercase tracking-widest font-black text-slate-400">
                                Employee Profile Data
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-1">
                                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                                    Position
                                  </label>
                                  <input
                                    type="text"
                                    value={newAccountForm.position}
                                    onChange={(e) =>
                                      setNewAccountForm({
                                        ...newAccountForm,
                                        position: e.target.value,
                                      })
                                    }
                                    placeholder={
                                      newAccountForm.role === "Teacher"
                                        ? "Classroom Teacher"
                                        : "School Accountant"
                                    }
                                    className="w-full p-3 bg-white rounded-xl border border-slate-200 text-sm font-semibold"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                                    Department
                                  </label>
                                  <input
                                    type="text"
                                    value={newAccountForm.department}
                                    onChange={(e) =>
                                      setNewAccountForm({
                                        ...newAccountForm,
                                        department: e.target.value,
                                      })
                                    }
                                    placeholder={
                                      newAccountForm.role === "Teacher"
                                        ? "Academic Affairs"
                                        : "Administration"
                                    }
                                    className="w-full p-3 bg-white rounded-xl border border-slate-200 text-sm font-semibold"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                                    Hire Date
                                  </label>
                                  <input
                                    type="date"
                                    value={newAccountForm.hireDate}
                                    onChange={(e) =>
                                      setNewAccountForm({
                                        ...newAccountForm,
                                        hireDate: e.target.value,
                                      })
                                    }
                                    className="w-full p-3 bg-white rounded-xl border border-slate-200 text-sm font-semibold"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                                    Salary
                                  </label>
                                  <input
                                    type="number"
                                    min="0"
                                    value={newAccountForm.salary}
                                    onChange={(e) =>
                                      setNewAccountForm({
                                        ...newAccountForm,
                                        salary:
                                          parseInt(e.target.value, 10) || 0,
                                      })
                                    }
                                    className="w-full p-3 bg-white rounded-xl border border-slate-200 text-sm font-semibold"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                                    Pay Frequency
                                  </label>
                                  <select
                                    value={newAccountForm.payFrequency}
                                    onChange={(e) =>
                                      setNewAccountForm({
                                        ...newAccountForm,
                                        payFrequency: e.target
                                          .value as PayFrequency,
                                      })
                                    }
                                    className="w-full p-3 bg-white rounded-xl border border-slate-200 text-sm font-semibold"
                                  >
                                    <option value="Monthly">Monthly</option>
                                    <option value="Bi-Weekly">Bi-Weekly</option>
                                    <option value="Weekly">Weekly</option>
                                  </select>
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                                    Leave Balance
                                  </label>
                                  <input
                                    type="number"
                                    min="0"
                                    value={newAccountForm.leaveBalance}
                                    onChange={(e) =>
                                      setNewAccountForm({
                                        ...newAccountForm,
                                        leaveBalance:
                                          parseInt(e.target.value, 10) || 0,
                                      })
                                    }
                                    className="w-full p-3 bg-white rounded-xl border border-slate-200 text-sm font-semibold"
                                  />
                                </div>
                                <div className="space-y-1 md:col-span-2">
                                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                                    Performance Notes
                                  </label>
                                  <textarea
                                    rows={2}
                                    value={newAccountForm.performanceNotes}
                                    onChange={(e) =>
                                      setNewAccountForm({
                                        ...newAccountForm,
                                        performanceNotes: e.target.value,
                                      })
                                    }
                                    className="w-full p-3 bg-white rounded-xl border border-slate-200 text-sm font-semibold"
                                  />
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="pt-2">
                          <button
                            type="submit"
                            className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-black uppercase tracking-widest py-3.5 rounded-2xl border-2 border-slate-950 shadow-[2px_2px_0px_#000] cursor-pointer"
                          >
                            Register Account File
                          </button>
                        </div>
                      </form>

                      {/* Accounts List Column */}
                      <div className="lg:col-span-7 space-y-4">
                        <div className="bg-white p-4 border border-slate-200 rounded-3xl flex flex-col gap-4 bg-slate-50/20">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <h3 className="text-base font-black text-slate-950">
                                Active Registries ({accounts.length})
                              </h3>
                              <p className="text-xs text-slate-500">
                                Simulation sessions registered inside browser
                                local storage.
                              </p>
                            </div>
                            <span className="text-xs font-mono bg-indigo-50 border border-indigo-100 px-3 py-1 rounded-full text-indigo-700 font-bold block">
                              Dynamic Swapping Enabled
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="rounded-3xl bg-white p-4 border border-slate-200">
                              <p className="text-[10px] uppercase tracking-widest text-slate-400 font-black mb-2">
                                School accounts
                              </p>
                              <p className="text-3xl font-black text-slate-950">
                                {visibleSchoolAccountsCount}
                              </p>
                              <p className="text-[10px] text-slate-500 mt-1">
                                School entities that can own subaccounts.
                              </p>
                            </div>
                            <div className="rounded-3xl bg-white p-4 border border-slate-200">
                              <p className="text-[10px] uppercase tracking-widest text-slate-400 font-black mb-2">
                                Owned subaccounts
                              </p>
                              <p className="text-3xl font-black text-slate-950">
                                {visibleSubaccountCount}
                              </p>
                              <p className="text-[10px] text-slate-500 mt-1">
                                Students, parents, and accountants linked to
                                school owners.
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {visibleAccounts.map((acc) => {
                            const isCurrent = currentUser.id === acc.id;
                            return (
                              <div
                                key={acc.id}
                                className={`bg-white p-5 border-2 rounded-2xl relative transition-all flex flex-col justify-between ${
                                  isCurrent
                                    ? "border-indigo-600 shadow-[4px_4px_0px_#4f46e5]"
                                    : "border-slate-200 hover:border-slate-350 shadow-xs"
                                }`}
                              >
                                {/* Delete account - Super Admin or School Admin can delete subaccounts in their own school */}
                                {!isCurrent &&
                                  (currentUser.role === "Super Admin" ||
                                    (currentUser.role === "School Admin" &&
                                      acc.centralAccountId ===
                                        currentUser.centralAccountId &&
                                      acc.role !== "School" &&
                                      acc.role !== "Super Admin")) && (
                                    <button
                                      onClick={() =>
                                        handleDeleteAccount(acc.id)
                                      }
                                      className="absolute top-4 right-4 text-slate-300 hover:text-rose-600 p-1.5 transition-colors cursor-pointer"
                                      title="Purge account entry"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  )}

                                <div className="space-y-4">
                                  <div className="flex items-center gap-3">
                                    <div
                                      className={`w-11 h-11 rounded-full flex items-center justify-center font-black border-2 border-slate-900 shrink-0 text-white ${acc.avatarColor}`}
                                    >
                                      {acc.initials}
                                    </div>
                                    <div className="min-w-0">
                                      <h4 className="font-black text-slate-900 text-sm leading-tight truncate">
                                        {acc.name}
                                      </h4>
                                      <p className="text-[10px] text-slate-400 font-semibold font-mono truncate">
                                        {acc.email}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="space-y-2 border-t pt-3 border-slate-50">
                                    <div className="flex items-center justify-between text-xs">
                                      <span className="text-slate-400 font-mono text-[9px] uppercase tracking-wider">
                                        Permitted Role
                                      </span>
                                      <span
                                        className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border ${
                                          acc.role === "Administrator"
                                            ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                                            : acc.role === "Teacher"
                                              ? "bg-emerald-50 text-emerald-700 border-emerald-250"
                                              : "bg-amber-50 text-amber-700 border-amber-250"
                                        }`}
                                      >
                                        {acc.role}
                                      </span>
                                    </div>

                                    {/* Details meta */}
                                    {acc.role === "Parent" &&
                                      acc.linkedStudentId && (
                                        <div className="flex items-center justify-between text-xs font-semibold">
                                          <span className="text-slate-400 font-mono text-[9px] uppercase tracking-wider">
                                            Linked Child
                                          </span>
                                          <span className="text-indigo-600 block truncate max-w-[130px]">
                                            {studentsForView.find(
                                              (s) =>
                                                s.id === acc.linkedStudentId,
                                            )?.name || "Unknown student"}
                                          </span>
                                        </div>
                                      )}

                                    {acc.role === "Teacher" &&
                                      acc.subjectArea && (
                                        <div className="flex items-center justify-between text-xs font-semibold">
                                          <span className="text-slate-400 font-mono text-[9px] uppercase tracking-wider">
                                            Department
                                          </span>
                                          <span className="text-emerald-700 block truncate">
                                            {acc.subjectArea}
                                          </span>
                                        </div>
                                      )}

                                    {/* Show subaccounts for accounts that are school admins/owners */}
                                    {(acc.role === "School" || (registeredSchools.some(s => s.id === (acc as any).schoolId) && acc.role === "Administrator")) && (
                                      <div className="space-y-2 rounded-3xl bg-slate-50 p-3 border border-slate-200">
                                        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
                                          <span>School Subaccounts</span>
                                          <span>
                                            {schoolSubaccountMap[acc.id]
                                              ?.length || 0}
                                          </span>
                                        </div>
                                        {schoolSubaccountMap[acc.id]
                                          ?.slice(0, 3)
                                          .map((child) => (
                                            <div
                                              key={child.id}
                                              className="flex items-center justify-between text-[10px] text-slate-700"
                                            >
                                              <span className="truncate">
                                                {child.name}
                                              </span>
                                              <span className="font-black uppercase text-emerald-700">
                                                {child.role}
                                              </span>
                                            </div>
                                          ))}
                                        {schoolSubaccountMap[acc.id] &&
                                          schoolSubaccountMap[acc.id].length >
                                            3 && (
                                            <div className="text-[9px] text-slate-400 font-mono">
                                              +
                                              {schoolSubaccountMap[acc.id]
                                                .length - 3}{" "}
                                              more subaccounts
                                            </div>
                                          )}
                                      </div>
                                    )}

                                    {(acc.centralAccountId || (acc as any).schoolId) && (
                                      <div className="flex items-center justify-between text-xs font-semibold">
                                        <span className="text-slate-400 font-mono text-[9px] uppercase tracking-wider">
                                          School
                                        </span>
                                        <span className="text-indigo-600 block truncate max-w-[130px]">
                                          {registeredSchools.find(s => s.id === ((acc as any).schoolId || acc.centralAccountId))?.name
                                            || accounts.find(s => s.id === acc.centralAccountId)?.name
                                            || (acc as any).schoolId
                                            || acc.centralAccountId
                                            || "—"}
                                        </span>
                                      </div>
                                    )}

                                    {acc.role === "Parent" &&
                                      acc.linkedStudentId &&
                                      acc.employeeProfile && (
                                        <div className="rounded-3xl bg-slate-50 p-3 border border-slate-200 space-y-3">
                                          <div className="grid grid-cols-2 gap-3 text-[10px] uppercase tracking-widest font-black text-slate-500">
                                            <div>Employee #</div>
                                            <div className="text-right text-slate-900 font-semibold">
                                              {
                                                acc.employeeProfile
                                                  .employeeNumber
                                              }
                                            </div>
                                            <div>Position</div>
                                            <div className="text-right text-slate-900 font-semibold">
                                              {acc.employeeProfile.position}
                                            </div>
                                            <div>Pay Period</div>
                                            <div className="text-right text-slate-900 font-semibold">
                                              {acc.employeeProfile.payFrequency}
                                            </div>
                                            <div>Leave Balance</div>
                                            <div className="text-right text-slate-900 font-semibold">
                                              {calculateLeaveBalance(
                                                acc.employeeProfile.hireDate,
                                              ).toFixed(1)}{" "}
                                              days
                                            </div>
                                            <div>Performance</div>
                                            <div className="text-right text-slate-900 font-semibold">
                                              {
                                                acc.employeeProfile
                                                  .performanceRating
                                              }
                                              /5
                                            </div>
                                          </div>

                                          <div className="grid grid-cols-2 gap-2">
                                            {isSchoolAdminOrHigher && (
                                              <>
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    addStaffAttendanceRecord(
                                                      acc.id,
                                                      "Present",
                                                    )
                                                  }
                                                  className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-black uppercase rounded-xl border border-emerald-200"
                                                >
                                                  Mark Present
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    addStaffAttendanceRecord(
                                                      acc.id,
                                                      "On Leave",
                                                    )
                                                  }
                                                  className="px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-700 text-[10px] font-black uppercase rounded-xl border border-amber-200"
                                                >
                                                  Take Leave
                                                </button>
                                              </>
                                            )}
                                            <button
                                              type="button"
                                              onClick={() =>
                                                askLeaveRequestForStaff(acc.id)
                                              }
                                              className="px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[10px] font-black uppercase rounded-xl border border-slate-200"
                                            >
                                              Request Leave
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                allocateTimetableSlot(acc.id)
                                              }
                                              className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-black uppercase rounded-xl border border-indigo-200"
                                            >
                                              Add Schedule
                                            </button>
                                          </div>
                                          <div className="grid grid-cols-2 gap-2">
                                            <button
                                              type="button"
                                              onClick={() =>
                                                submitPerformanceReview(acc.id)
                                              }
                                              className="px-3 py-2 bg-violet-50 hover:bg-violet-100 text-violet-700 text-[10px] font-black uppercase rounded-xl border border-violet-200"
                                            >
                                              Review Performance
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                alert(
                                                  `Next payroll due: ${getPayrollAmount(acc.employeeProfile)} ${acc.employeeProfile?.payFrequency.toLowerCase()}`,
                                                )
                                              }
                                              className="px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[10px] font-black uppercase rounded-xl border border-slate-200"
                                            >
                                              Generate Payroll
                                            </button>
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setActiveTab("biometric");
                                              // Scroll to biometric attendance after a brief delay
                                              setTimeout(() => {
                                                const biometricSection =
                                                  document.querySelector(
                                                    "[data-biometric-section]",
                                                  );
                                                if (biometricSection) {
                                                  biometricSection.scrollIntoView(
                                                    {
                                                      behavior: "smooth",
                                                      block: "start",
                                                    },
                                                  );
                                                }
                                              }, 100);
                                            }}
                                            className="w-full px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] hover:-translate-y-0.5 transition-all flex items-center justify-center gap-1.5"
                                          >
                                            <Fingerprint className="w-3.5 h-3.5" />
                                            Enroll Biometric
                                          </button>
                                        </div>
                                      )}

                                    {/* Biometric enrollment button for students */}
                                    {acc.role === "Student" &&
                                      acc.linkedStudentId && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setActiveTab("biometric");
                                            // Scroll to biometric attendance after a brief delay
                                            setTimeout(() => {
                                              const biometricSection =
                                                document.querySelector(
                                                  "[data-biometric-section]",
                                                );
                                              if (biometricSection) {
                                                biometricSection.scrollIntoView(
                                                  {
                                                    behavior: "smooth",
                                                    block: "start",
                                                  },
                                                );
                                              }
                                            }, 100);
                                          }}
                                          className="w-full px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] hover:-translate-y-0.5 transition-all flex items-center justify-center gap-1.5 mt-3"
                                        >
                                          <Fingerprint className="w-3.5 h-3.5" />
                                          Enroll Biometric
                                        </button>
                                      )}

                                    {/* Biometric enrollment button for parents */}
                                    {acc.role === "Parent" &&
                                      acc.linkedStudentId && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setActiveTab("biometric");
                                            // Scroll to biometric attendance after a brief delay
                                            setTimeout(() => {
                                              const biometricSection =
                                                document.querySelector(
                                                  "[data-biometric-section]",
                                                );
                                              if (biometricSection) {
                                                biometricSection.scrollIntoView(
                                                  {
                                                    behavior: "smooth",
                                                    block: "start",
                                                  },
                                                );
                                              }
                                            }, 100);
                                          }}
                                          className="w-full px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-black uppercase rounded-xl border border-indigo-200 hover:border-indigo-300 transition-all flex items-center justify-center gap-1.5 mt-3"
                                        >
                                          <Fingerprint className="w-3.5 h-3.5" />
                                          View Biometric
                                        </button>
                                      )}
                                  </div>
                                </div>

                                {/* Leave history on employee card */}
                                {acc.employeeProfile &&
                                  (acc.employeeProfile.leaveRequests || [])
                                    .length > 0 && (
                                    <div className="mt-3 border-t border-slate-100 pt-3">
                                      <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-2">
                                        Leave Requests
                                      </p>
                                      <div className="space-y-1.5">
                                        {[
                                          ...(acc.employeeProfile
                                            .leaveRequests || []),
                                        ]
                                          .reverse()
                                          .slice(0, 3)
                                          .map((lr) => (
                                            <div
                                              key={lr.id}
                                              className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5"
                                            >
                                              <div className="min-w-0">
                                                <p className="text-[10px] font-black text-slate-800 truncate">
                                                  {lr.type}
                                                </p>
                                                <p className="text-[9px] font-mono text-slate-400">
                                                  {lr.startDate} → {lr.endDate}
                                                </p>
                                              </div>
                                              <span
                                                className={`text-[9px] font-black px-2 py-0.5 rounded-full border shrink-0 ${
                                                  lr.status === "Approved"
                                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                                    : lr.status === "Declined"
                                                      ? "bg-rose-50 text-rose-700 border-rose-200"
                                                      : "bg-amber-50 text-amber-700 border-amber-200"
                                                }`}
                                              >
                                                {lr.status}
                                              </span>
                                            </div>
                                          ))}
                                        {(
                                          acc.employeeProfile.leaveRequests ||
                                          []
                                        ).length > 3 && (
                                          <p className="text-[9px] text-slate-400 font-mono text-center">
                                            +
                                            {(
                                              acc.employeeProfile
                                                .leaveRequests || []
                                            ).length - 3}{" "}
                                            more in Leave Review panel
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  )}

                                <div className="pt-4 mt-auto">
                                  {isCurrent ? (
                                    <div className="bg-indigo-50 border border-indigo-200 text-indigo-800 py-2 rounded-xl text-center text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-1 select-none">
                                      <UserCheck className="w-3.5 h-3.5" />
                                      Active Simulation
                                    </div>
                                  ) : currentUser.role === "Super Admin" ? (
                                    <button
                                      type="button"
                                      onClick={() => handleSwitchAccount(acc)}
                                      className="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 hover:text-slate-950 text-[10px] font-black uppercase tracking-widest py-2 rounded-xl border border-slate-350 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                                    >
                                      <RefreshCw className="w-3 h-3" />
                                      Swap to Session
                                    </button>
                                  ) : (
                                    <div className="bg-slate-50 border border-slate-200 text-slate-400 py-2 rounded-xl text-center text-[10px] font-bold uppercase select-none">
                                      Locked Node
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {canManageSubscriptions && (
                        <div className="col-span-full lg:col-span-12 bg-white border-2 border-slate-900 rounded-3xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
                          <div className="px-6 py-4 bg-slate-900 text-white flex items-center gap-3">
                            <Crown className="w-5 h-5 text-amber-400" />
                            <div>
                              <h3 className="font-black tracking-tight text-base">
                                Subscriptions & Demo Access
                              </h3>
                              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                                Manage account plans, extend access, or create
                                1-day demo accounts.
                              </p>
                            </div>
                          </div>
                          <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* ── Create demo account ── */}
                            <div className="space-y-4">
                              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                                <Zap className="w-4 h-4 text-slate-500" />
                                <h4 className="font-black text-slate-900 text-sm">
                                  Create Demo Account
                                </h4>
                                <span className="ml-auto text-[10px] font-black bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full border border-slate-200">
                                  24 hrs
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 leading-relaxed">
                                Generates a temporary account that auto-expires
                                after 1 day. Useful for school tours, open days,
                                or prospective parents.
                              </p>
                              <form
                                onSubmit={async (e) => {
                                  e.preventDefault();
                                  const form = e.currentTarget;
                                  const nameEl = form.elements.namedItem(
                                    "demoName",
                                  ) as HTMLInputElement;
                                  const emailEl = form.elements.namedItem(
                                    "demoEmail",
                                  ) as HTMLInputElement;
                                  const roleEl = form.elements.namedItem(
                                    "demoRole",
                                  ) as HTMLSelectElement;
                                  const passEl = form.elements.namedItem(
                                    "demoPass",
                                  ) as HTMLInputElement;
                                  if (
                                    !nameEl.value.trim() ||
                                    !emailEl.value.trim() ||
                                    !passEl.value.trim()
                                  )
                                    return;
                                  try {
                                    const res = await fetch(
                                      "/api/create-demo",
                                      {
                                        method: "POST",
                                        headers: {
                                          "Content-Type": "application/json",
                                        },
                                        body: JSON.stringify({
                                          name: nameEl.value.trim(),
                                          email: emailEl.value
                                            .trim()
                                            .toLowerCase(),
                                          role: roleEl.value,
                                        }),
                                      },
                                    );
                                    const data = await res.json();
                                    if (!data.success) {
                                      alert("Error: " + data.error);
                                      return;
                                    }
                                    localStorage.setItem(
                                      "sms_password_" + data.account.email,
                                      passEl.value,
                                    );
                                    setAccounts((prev) => [
                                      ...prev,
                                      data.account,
                                    ]);
                                    alert(
                                      `✅ Demo account created for ${data.account.name}\nEmail: ${data.account.email}\nExpires: ${data.account.subscriptionExpiry}`,
                                    );
                                    form.reset();
                                  } catch {
                                    alert(
                                      "Server error — make sure the backend is running.",
                                    );
                                  }
                                }}
                                className="space-y-3"
                              >
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">
                                      Full Name
                                    </label>
                                    <input
                                      name="demoName"
                                      type="text"
                                      required
                                      placeholder="e.g. John Visitor"
                                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400"
                                    />
                                  </div>
                                  <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">
                                      Email
                                    </label>
                                    <input
                                      name="demoEmail"
                                      type="email"
                                      required
                                      placeholder="demo@school.edu"
                                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400"
                                    />
                                  </div>
                                  <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">
                                      Role
                                    </label>
                                    <select
                                      name="demoRole"
                                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400"
                                    >
                                      <option value="Teacher">Teacher</option>
                                      <option value="Parent">Parent</option>
                                      <option value="Student">Student</option>
                                      <option value="Administrator">
                                        Administrator
                                      </option>
                                    </select>
                                  </div>
                                  <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">
                                      Password
                                    </label>
                                    <input
                                      name="demoPass"
                                      type="password"
                                      required
                                      minLength={6}
                                      placeholder="Min 6 chars"
                                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400"
                                    />
                                  </div>
                                </div>
                                <button
                                  type="submit"
                                  className="w-full bg-slate-800 hover:bg-slate-700 text-white text-xs font-black uppercase tracking-widest py-2.5 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] transition-all flex items-center justify-center gap-2"
                                >
                                  <Zap className="w-3.5 h-3.5" /> Generate Demo
                                  Account
                                </button>
                              </form>
                            </div>

                            {/* ── Activate / extend subscription ── */}
                            <div className="space-y-4">
                              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                                <Crown className="w-4 h-4 text-amber-500" />
                                <h4 className="font-black text-slate-900 text-sm">
                                  Activate / Extend Subscription
                                </h4>
                              </div>
                              <p className="text-xs text-slate-500 leading-relaxed">
                                Select an account and choose a plan to activate
                                or extend their access period.
                              </p>

                              <div className="grid grid-cols-4 gap-1.5">
                                {[
                                  {
                                    plan: "demo",
                                    days: 1,
                                    label: "Demo",
                                    cls: "bg-slate-100 border-slate-300 text-slate-700",
                                  },
                                  {
                                    plan: "basic",
                                    days: 30,
                                    label: "Basic",
                                    cls: "bg-blue-50 border-blue-300 text-blue-700",
                                  },
                                  {
                                    plan: "standard",
                                    days: 90,
                                    label: "Standard",
                                    cls: "bg-indigo-50 border-indigo-300 text-indigo-700",
                                  },
                                  {
                                    plan: "premium",
                                    days: 365,
                                    label: "Premium",
                                    cls: "bg-amber-50 border-amber-300 text-amber-700",
                                  },
                                ].map((p) => (
                                  <div
                                    key={p.plan}
                                    className={`border-2 ${p.cls} rounded-xl p-2 text-center`}
                                  >
                                    <p className="text-[10px] font-black uppercase tracking-wider">
                                      {p.label}
                                    </p>
                                    <p className="text-lg font-black mt-0.5">
                                      {p.days}
                                    </p>
                                    <p className="text-[9px] font-semibold opacity-70">
                                      days
                                    </p>
                                  </div>
                                ))}
                              </div>

                              <form
                                onSubmit={async (e) => {
                                  e.preventDefault();
                                  const form = e.currentTarget;
                                  const accEl = form.elements.namedItem(
                                    "subAccount",
                                  ) as HTMLSelectElement;
                                  const planEl = form.elements.namedItem(
                                    "subPlan",
                                  ) as HTMLSelectElement;
                                  const daysEl = form.elements.namedItem(
                                    "subDays",
                                  ) as HTMLInputElement;
                                  const accountId = accEl.value;
                                  const plan = planEl.value;
                                  const days = daysEl.value
                                    ? parseInt(daysEl.value)
                                    : undefined;
                                  if (!accountId || !plan) return;
                                  try {
                                    const res = await fetch(
                                      "/api/subscription/activate",
                                      {
                                        method: "POST",
                                        headers: {
                                          "Content-Type": "application/json",
                                        },
                                        body: JSON.stringify({
                                          accountId,
                                          plan,
                                          days,
                                        }),
                                      },
                                    );
                                    const data = await res.json();
                                    if (!data.success) {
                                      alert("Error: " + data.error);
                                      return;
                                    }
                                    setAccounts((prev) =>
                                      prev.map((a) =>
                                        a.id === accountId
                                          ? {
                                              ...a,
                                              subscriptionPlan: plan as any,
                                              subscriptionExpiry:
                                                data.subscriptionExpiry,
                                            }
                                          : a,
                                      ),
                                    );
                                    const target = accounts.find(
                                      (a) => a.id === accountId,
                                    );
                                    alert(
                                      `✅ ${plan.charAt(0).toUpperCase() + plan.slice(1)} plan activated for ${target?.name ?? accountId}\nExpires: ${data.subscriptionExpiry}`,
                                    );
                                    form.reset();
                                  } catch {
                                    alert(
                                      "Server error — make sure the backend is running.",
                                    );
                                  }
                                }}
                                className="space-y-3"
                              >
                                <div>
                                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">
                                    Account
                                  </label>
                                  <select
                                    name="subAccount"
                                    required
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400"
                                  >
                                    <option value="">— Select account —</option>
                                    {accounts
                                      .filter((a) => a.role !== "Super Admin")
                                      .map((a) => {
                                        const effectiveAcc =
                                          getAccountWithEffectiveSubscription(
                                            a,
                                            accounts,
                                          );
                                        return (
                                          <option key={a.id} value={a.id}>
                                            {a.name} ({a.role})
                                            {effectiveAcc.subscriptionExpiry
                                              ? ` · expires ${effectiveAcc.subscriptionExpiry}`
                                              : ""}
                                          </option>
                                        );
                                      })}
                                  </select>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">
                                      Plan
                                    </label>
                                    <select
                                      name="subPlan"
                                      required
                                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400"
                                    >
                                      <option value="">— Select plan —</option>
                                      <option value="demo">Demo (1 day)</option>
                                      <option value="basic">
                                        Basic (30 days)
                                      </option>
                                      <option value="standard">
                                        Standard (90 days)
                                      </option>
                                      <option value="premium">
                                        Premium (365 days)
                                      </option>
                                    </select>
                                  </div>
                                  <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">
                                      Custom Days (optional)
                                    </label>
                                    <input
                                      name="subDays"
                                      type="number"
                                      min="1"
                                      max="3650"
                                      placeholder="Leave blank for default"
                                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400"
                                    />
                                  </div>
                                </div>
                                <button
                                  type="submit"
                                  className="w-full bg-amber-500 hover:bg-amber-600 text-white text-xs font-black uppercase tracking-widest py-2.5 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] transition-all flex items-center justify-center gap-2"
                                >
                                  <Crown className="w-3.5 h-3.5" /> Activate
                                  Plan
                                </button>
                              </form>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ── Leave Requests Review ─────────────────────────────────── */}
                  {accountsPageTab === "leave-requests" &&
                    (() => {
                      const allRequests: Array<{
                        acc: (typeof accounts)[0];
                        req: LeaveRequest;
                      }> = [];
                      accounts.forEach((acc) => {
                        (acc.employeeProfile?.leaveRequests || []).forEach(
                          (req) => {
                            allRequests.push({ acc, req });
                          },
                        );
                      });
                      const pending = allRequests.filter(
                        (x) => x.req.status === "Pending",
                      );
                      const processed = allRequests.filter(
                        (x) => x.req.status !== "Pending",
                      );
                      if (allRequests.length === 0) {
                        return (
                          <div className="bg-white border-2 border-slate-900 rounded-3xl shadow-[4px_4px_0px_#0f172a] overflow-hidden p-8 text-center">
                            <p className="text-slate-500 text-sm font-semibold">
                              No staff leave requests have been submitted yet.
                            </p>
                            <p className="text-xs text-slate-400 mt-2">
                              Switch back to Accounts to view staff registry or
                              wait for leave requests from employees.
                            </p>
                          </div>
                        );
                      }
                      return (
                        <div className="bg-white border-2 border-slate-900 rounded-3xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
                          <div className="px-6 py-4 bg-slate-900 text-white flex items-center gap-3">
                            <Calendar className="w-5 h-5 text-amber-400" />
                            <div>
                              <h3 className="font-black tracking-tight text-base">
                                Leave Requests
                              </h3>
                              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                                {pending.length} pending · {processed.length}{" "}
                                processed
                              </p>
                            </div>
                          </div>
                          <div className="p-6 space-y-6">
                            {/* Pending */}
                            {pending.length > 0 && (
                              <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-3">
                                  Awaiting Decision
                                </p>
                                <div className="space-y-3">
                                  {pending.map(({ acc, req }) => (
                                    <div
                                      key={req.id}
                                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-2 border-amber-200 bg-amber-50 rounded-2xl px-4 py-3"
                                    >
                                      <div className="flex items-start gap-3">
                                        <div
                                          className={`w-9 h-9 rounded-full flex items-center justify-center font-black text-xs shrink-0 ${acc.avatarColor}`}
                                        >
                                          {acc.initials}
                                        </div>
                                        <div>
                                          <p className="font-black text-slate-900 text-sm">
                                            {acc.name}
                                            <span className="ml-2 text-[10px] font-bold text-slate-400 uppercase">
                                              {acc.role}
                                            </span>
                                          </p>
                                          <p className="text-xs text-amber-800 font-semibold mt-0.5">
                                            {req.type} · {req.startDate} →{" "}
                                            {req.endDate}
                                            <span className="ml-2 text-slate-500">
                                              (
                                              {Math.ceil(
                                                (new Date(
                                                  req.endDate,
                                                ).getTime() -
                                                  new Date(
                                                    req.startDate,
                                                  ).getTime()) /
                                                  86400000,
                                              ) + 1}{" "}
                                              day(s))
                                            </span>
                                          </p>
                                          <p className="text-[11px] text-slate-500 mt-0.5 italic">
                                            "{req.reason}"
                                          </p>
                                          <p className="text-[9px] text-slate-400 font-mono mt-0.5">
                                            Submitted{" "}
                                            {new Date(
                                              req.submittedAt,
                                            ).toLocaleDateString()}
                                          </p>
                                        </div>
                                      </div>
                                      <div className="flex gap-2 shrink-0">
                                        <button
                                          onClick={() =>
                                            handleLeaveDecision(
                                              acc.id,
                                              req.id,
                                              "Approved",
                                            )
                                          }
                                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black uppercase rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] transition-all flex items-center gap-1.5"
                                        >
                                          <Check className="w-3 h-3" /> Approve
                                        </button>
                                        <button
                                          onClick={() =>
                                            handleLeaveDecision(
                                              acc.id,
                                              req.id,
                                              "Declined",
                                            )
                                          }
                                          className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-black uppercase rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] transition-all flex items-center gap-1.5"
                                        >
                                          <X className="w-3 h-3" /> Decline
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* History */}
                            {processed.length > 0 && (
                              <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-3">
                                  History
                                </p>
                                <div className="space-y-2">
                                  {[...processed]
                                    .reverse()
                                    .map(({ acc, req }) => (
                                      <div
                                        key={req.id}
                                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border border-slate-200 bg-slate-50 rounded-xl px-4 py-2.5"
                                      >
                                        <div>
                                          <p className="text-xs font-black text-slate-900">
                                            {acc.name}
                                            <span className="ml-2 text-[10px] font-semibold text-slate-400">
                                              {req.type}
                                            </span>
                                          </p>
                                          <p className="text-[10px] text-slate-400 font-mono">
                                            {req.startDate} → {req.endDate} · "
                                            {req.reason}"
                                          </p>
                                        </div>
                                        <span
                                          className={`text-[10px] font-black px-3 py-1 rounded-full border shrink-0 ${
                                            req.status === "Approved"
                                              ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                                              : "bg-rose-50 text-rose-700 border-rose-300"
                                          }`}
                                        >
                                          {req.status}
                                        </span>
                                      </div>
                                    ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                </div>
              )}

            {/* 6. FEES & ARREARS LEDGER */}
            {activeTab === "fees" &&
              (isSchoolAdminOrHigher ||
                currentUser.role === "Accountant" ||
                currentUser.role === "School Admin") && (
                <div className="space-y-6" id="fees-ledger-pane">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                      <h2 className="text-3xl font-black tracking-tight text-slate-900 flex items-center gap-2">
                        <Coins className="text-indigo-600 w-8 h-8 animate-in spin-in duration-500" />
                        Term Tuition & Arrears Ledger
                      </h2>
                      <p className="text-slate-500 mt-1">
                        Audit school invoices, track registered student fee
                        payments, and view outstanding term arrears.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => setActiveTab("notifications")}
                        className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-black uppercase tracking-wider px-4 py-2.5 rounded-2xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] hover:-translate-y-0.5 transition-all text-center cursor-pointer flex items-center gap-2"
                      >
                        <Bell className="w-4 h-4" />
                        Send Fee Reminders
                      </button>
                      <button
                        type="button"
                        onClick={() => setPrintDoc({ type: "billing-ledger" })}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider px-4 py-2.5 rounded-2xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] hover:-translate-y-0.5 transition-all text-center cursor-pointer"
                      >
                        🖨️ Print Billing Ledger PDF
                      </button>
                    </div>
                  </div>

                  {/* PAYMENT REQUEST APPROVALS — Accountant + Administrator View */}
                  <div className="mt-8 bg-white border-2 border-slate-200 rounded-3xl overflow-hidden shadow-xs">
                    <div className="px-6 py-4 bg-slate-100 border-b border-slate-200 flex items-center gap-2">
                      <CheckCircle2 className="text-emerald-600 w-5 h-5" />
                      <div>
                        <h4 className="font-black text-sm uppercase tracking-widest text-slate-900">
                          Payment Request Approvals
                        </h4>
                        <p className="text-xs text-slate-500">
                          Review submitted payment receipts and view uploaded
                          proof of payment.
                        </p>
                      </div>
                    </div>
                    <div className="p-6 space-y-6">
                      {(() => {
                        const pendingRequests = visiblePaymentRequests.filter(
                          (r) => r.status === "Pending",
                        );
                        const approvedRequests = visiblePaymentRequests.filter(
                          (r) => r.status === "Approved",
                        );
                        const declinedRequests = visiblePaymentRequests.filter(
                          (r) => r.status === "Declined",
                        );

                        if (visiblePaymentRequests.length === 0) {
                          return (
                            <div className="text-center text-slate-400 py-12">
                              <p className="text-sm font-semibold">
                                No payment requests have been submitted yet.
                              </p>
                            </div>
                          );
                        }

                        return (
                          <div className="space-y-6">
                            <div className="bg-amber-50 border border-amber-200 rounded-3xl overflow-hidden shadow-xs">
                              <div className="px-6 py-4 bg-amber-100 border-b border-amber-200 flex items-center gap-2">
                                <Clock className="w-5 h-5 text-amber-600" />
                                <h4 className="font-black text-sm uppercase tracking-widest text-amber-900">
                                  Pending Approvals ({pendingRequests.length})
                                </h4>
                              </div>
                              {pendingRequests.length === 0 ? (
                                <div className="p-8 text-center text-slate-400">
                                  <p className="text-sm font-semibold">
                                    No pending payment requests.
                                  </p>
                                </div>
                              ) : (
                                <div className="divide-y divide-slate-100">
                                  {pendingRequests.map((req) => {
                                    const student = students.find(
                                      (s) => s.id === req.studentId,
                                    );
                                    return (
                                      <div
                                        key={req.id}
                                        className="p-6 hover:bg-slate-50 transition-colors"
                                      >
                                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                                          <div className="flex-1">
                                            <p className="font-bold text-slate-900">
                                              {req.submittedByName}
                                            </p>
                                            <p className="text-sm text-slate-500">
                                              {student?.name
                                                ? `(Student: ${student.name})`
                                                : ""}
                                            </p>
                                            <p className="text-xs text-slate-400 font-mono mt-1">
                                              Submitted:{" "}
                                              {new Date(
                                                req.submittedAt,
                                              ).toLocaleString()}
                                            </p>
                                          </div>
                                          <div className="flex flex-col items-end gap-2 sm:text-right">
                                            <p className="text-2xl font-black text-emerald-600">
                                              ${req.amount.toLocaleString()}
                                            </p>
                                            {req.receiptFileName && (
                                              <p className="text-xs text-slate-500 font-mono">
                                                {req.receiptFileName}
                                              </p>
                                            )}
                                          </div>
                                        </div>

                                        {req.note && (
                                          <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                                              Parent Note
                                            </p>
                                            <p className="text-xs text-slate-700">
                                              {req.note}
                                            </p>
                                          </div>
                                        )}

                                        {renderReceiptPreview(req)}

                                        <div className="mt-4 flex flex-col gap-3">
                                          <input
                                            type="text"
                                            placeholder="Add review notes (optional)..."
                                            id={`review_note_${req.id}`}
                                            className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg font-semibold focus:outline-none focus:border-slate-400"
                                          />
                                          <div className="flex gap-2">
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const reviewNoteEl =
                                                  document.getElementById(
                                                    `review_note_${req.id}`,
                                                  ) as HTMLInputElement;
                                                const reviewNote =
                                                  reviewNoteEl?.value || "";
                                                handlePaymentRequestDecision(
                                                  req.id,
                                                  "Approved",
                                                  currentUser.id,
                                                  currentUser.name,
                                                  reviewNote,
                                                );
                                                alert(
                                                  `Payment request approved! Student fee account updated.`,
                                                );
                                              }}
                                              className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase tracking-widest rounded-lg transition-all cursor-pointer"
                                            >
                                              ✓ Approve
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const reviewNoteEl =
                                                  document.getElementById(
                                                    `review_note_${req.id}`,
                                                  ) as HTMLInputElement;
                                                const reviewNote =
                                                  reviewNoteEl?.value || "";
                                                handlePaymentRequestDecision(
                                                  req.id,
                                                  "Declined",
                                                  currentUser.id,
                                                  currentUser.name,
                                                  reviewNote,
                                                );
                                                alert(
                                                  `Payment request declined.`,
                                                );
                                              }}
                                              className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-black uppercase tracking-widest rounded-lg transition-all cursor-pointer"
                                            >
                                              ✕ Decline
                                            </button>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>

                            {approvedRequests.length > 0 && (
                              <div className="bg-white border-2 border-slate-200 rounded-3xl overflow-hidden shadow-xs">
                                <div className="px-6 py-4 bg-emerald-50 border-b border-emerald-200 flex items-center gap-2">
                                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                                  <h4 className="font-black text-sm uppercase tracking-widest text-emerald-900">
                                    Approved ({approvedRequests.length})
                                  </h4>
                                </div>
                                <div className="divide-y divide-slate-100">
                                  {approvedRequests.map((req) => {
                                    const student = students.find(
                                      (s) => s.id === req.studentId,
                                    );
                                    return (
                                      <div
                                        key={req.id}
                                        className="p-4 space-y-3"
                                      >
                                        <div className="flex items-start justify-between gap-4">
                                          <div className="flex-1">
                                            <p className="font-bold text-sm text-slate-900">
                                              {req.submittedByName}
                                            </p>
                                            <p className="text-xs text-slate-500 mt-1">
                                              Approved by: {req.reviewedBy}
                                            </p>
                                            <p className="text-xs text-slate-400 font-mono mt-1">
                                              {new Date(
                                                req.reviewedAt || "",
                                              ).toLocaleString()}
                                            </p>
                                          </div>
                                          <p className="text-lg font-black text-emerald-600">
                                            ${req.amount.toLocaleString()}
                                          </p>
                                        </div>
                                        {student?.name && (
                                          <p className="text-xs text-slate-500">
                                            Student: {student.name}
                                          </p>
                                        )}
                                        {req.receiptFileName && (
                                          <p className="text-xs text-slate-500 font-mono">
                                            {req.receiptFileName}
                                          </p>
                                        )}
                                        {renderReceiptPreview(req)}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            {declinedRequests.length > 0 && (
                              <div className="bg-white border-2 border-slate-200 rounded-3xl overflow-hidden shadow-xs">
                                <div className="px-6 py-4 bg-rose-50 border-b border-rose-200 flex items-center gap-2">
                                  <XCircle className="w-5 h-5 text-rose-600" />
                                  <h4 className="font-black text-sm uppercase tracking-widest text-rose-900">
                                    Declined ({declinedRequests.length})
                                  </h4>
                                </div>
                                <div className="divide-y divide-slate-100">
                                  {declinedRequests.map((req) => {
                                    const student = students.find(
                                      (s) => s.id === req.studentId,
                                    );
                                    return (
                                      <div
                                        key={req.id}
                                        className="p-4 space-y-3"
                                      >
                                        <div className="flex items-start justify-between gap-4">
                                          <div className="flex-1">
                                            <p className="font-bold text-sm text-slate-900">
                                              {req.submittedByName}
                                            </p>
                                            <p className="text-xs text-slate-500 mt-1">
                                              Declined by: {req.reviewedBy}
                                            </p>
                                            <p className="text-xs text-slate-400 font-mono mt-1">
                                              {new Date(
                                                req.reviewedAt || "",
                                              ).toLocaleString()}
                                            </p>
                                          </div>
                                          <p className="text-lg font-black text-rose-600">
                                            ${req.amount.toLocaleString()}
                                          </p>
                                        </div>
                                        {student?.name && (
                                          <p className="text-xs text-slate-500">
                                            Student: {student.name}
                                          </p>
                                        )}
                                        {req.receiptFileName && (
                                          <p className="text-xs text-slate-500 font-mono">
                                            {req.receiptFileName}
                                          </p>
                                        )}
                                        {renderReceiptPreview(req)}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  <div className="bg-white border-2 border-slate-200 rounded-3xl overflow-hidden shadow-xs">
                    <div className="px-6 py-4 bg-slate-100 border-b border-slate-200 flex items-center gap-2">
                      <FileText className="w-5 h-5 text-slate-900" />
                      <div>
                        <h4 className="font-black text-sm uppercase tracking-widest text-slate-900">
                          All Submitted Payment Records
                        </h4>
                        <p className="text-xs text-slate-500">
                          A consolidated list of payments submitted by parents,
                          students, and guardians.
                        </p>
                      </div>
                    </div>
                    <div className="overflow-x-auto p-4">
                      {visiblePaymentRequests.length === 0 ? (
                        <div className="text-center text-slate-400 py-12 text-sm">
                          No payment records have been submitted yet.
                        </div>
                      ) : (
                        <table className="w-full text-left border-collapse font-sans text-[11px]">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-widest">
                            <tr>
                              <th className="px-4 py-3">Student</th>
                              <th className="px-4 py-3">Submitted By</th>
                              <th className="px-4 py-3 text-right">Amount</th>
                              <th className="px-4 py-3">Status</th>
                              <th className="px-4 py-3">Receipt</th>
                              <th className="px-4 py-3">Submitted</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {visiblePaymentRequests.map((req) => {
                              const student = students.find(
                                (s) => s.id === req.studentId,
                              );
                              return (
                                <tr
                                  key={req.id}
                                  className="hover:bg-slate-50 transition-colors"
                                >
                                  <td className="px-4 py-3 align-top">
                                    <p className="font-bold text-slate-900">
                                      {student?.name || "Unknown Student"}
                                    </p>
                                    <p className="text-[10px] text-slate-500 font-mono">
                                      {student?.gradeLevel || "N/A"}
                                    </p>
                                  </td>
                                  <td className="px-4 py-3 align-top">
                                    <p className="font-bold text-slate-900">
                                      {req.submittedByName}
                                    </p>
                                    <p className="text-[10px] text-slate-500 font-mono">
                                      {req.submittedBy}
                                    </p>
                                  </td>
                                  <td className="px-4 py-3 text-right font-black text-slate-900">
                                    ${req.amount.toLocaleString()}
                                  </td>
                                  <td className="px-4 py-3">
                                    <span
                                      className={`inline-flex px-2 py-1 rounded-full text-[10px] font-black uppercase ${req.status === "Pending" ? "bg-amber-100 text-amber-800" : req.status === "Approved" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}
                                    >
                                      {req.status}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 text-slate-500 font-mono">
                                    {req.receiptFileName || "—"}
                                  </td>
                                  <td className="px-4 py-3 text-[10px] text-slate-500 font-mono">
                                    {new Date(req.submittedAt).toLocaleString()}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </div>

                  {/* Financial Summary KPI Cards */}
                  {(() => {
                    const billedTotal = studentsForView.reduce(
                      (sum, s) => sum + (s.totalFees ?? 0),
                      0,
                    );
                    const collectedTotal = studentsForView.reduce(
                      (sum, s) => sum + (s.paidFees ?? 0),
                      0,
                    );
                    const arrearsTotal = Math.max(
                      0,
                      billedTotal - collectedTotal,
                    );
                    const collectedRate =
                      billedTotal > 0
                        ? Math.round((collectedTotal / billedTotal) * 100)
                        : 100;

                    return (
                      <div
                        className="grid grid-cols-1 md:grid-cols-4 gap-4"
                        id="fees-stats-grid"
                      >
                        <div className="bg-white p-5 rounded-3xl border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] space-y-2">
                          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                            Total Tuition Billed
                          </span>
                          <p className="text-3xl font-black text-slate-900">
                            ${billedTotal.toLocaleString()}
                          </p>
                          <span className="text-[9px] font-mono font-black text-indigo-600 uppercase">
                            Gross Accounts Receivable
                          </span>
                        </div>

                        <div className="bg-emerald-50 p-5 rounded-3xl border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] space-y-2">
                          <span className="text-[10px] font-black uppercase tracking-widest text-emerald-800">
                            Payments Posted
                          </span>
                          <p className="text-3xl font-black text-emerald-950">
                            ${collectedTotal.toLocaleString()}
                          </p>
                          <span className="text-[9px] font-mono font-black text-emerald-700 uppercase">
                            Net Realized Cash Flows
                          </span>
                        </div>

                        <div className="bg-rose-50 p-5 rounded-3xl border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] space-y-2">
                          <span className="text-[10px] font-black uppercase tracking-widest text-rose-800">
                            Outstanding Arrears
                          </span>
                          <p className="text-3xl font-black text-rose-950">
                            ${arrearsTotal.toLocaleString()}
                          </p>
                          <span className="text-[9px] font-mono font-black text-rose-700 uppercase">
                            Outstanding Balances Due
                          </span>
                        </div>

                        <div className="bg-indigo-50 p-5 rounded-3xl border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] flex flex-col justify-between space-y-2">
                          <div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-indigo-800">
                              Realization Index
                            </span>
                            <p className="text-3xl font-black text-indigo-950">
                              {collectedRate}%
                            </p>
                          </div>
                          {/* Progress Bar styled neat and high-contrast */}
                          <div className="w-full bg-indigo-200 h-2.5 rounded-full border border-indigo-950 overflow-hidden">
                            <div
                              className="bg-indigo-600 h-full rounded-full"
                              style={{ width: `${collectedRate}%` }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => setFeesFilter("all")}
                      className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                        feesFilter === "all"
                          ? "bg-indigo-600 text-white border-2 border-slate-950 shadow-2xs"
                          : "bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      All Invoices
                    </button>
                    <button
                      type="button"
                      onClick={() => setFeesFilter("paid")}
                      className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                        feesFilter === "paid"
                          ? "bg-emerald-600 text-white border-2 border-slate-950 shadow-2xs"
                          : "bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      Paid in Full
                    </button>
                    <button
                      type="button"
                      onClick={() => setFeesFilter("arrears")}
                      className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                        feesFilter === "arrears"
                          ? "bg-rose-600 text-white border-2 border-slate-950 shadow-2xs"
                          : "bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      Has Arrears
                    </button>
                  </div>

                  {/* Invoices Search Query input */}
                  <div className="relative w-full sm:w-64">
                    <span className="absolute left-3 top-2.5 text-slate-400">
                      <Search className="w-4 h-4" />
                    </span>
                    <input
                      type="text"
                      placeholder="Search students..."
                      value={feesSearchQuery}
                      onChange={(e) => setFeesSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 font-semibold text-xs focus:outline-hidden"
                    />
                  </div>

                  {/* Invoices Roster Data Grid Table */}
                  <div className="bg-white border-2 border-slate-200 rounded-3xl overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse font-sans">
                        <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                          <tr>
                            <th className="px-6 py-4">Student</th>
                            <th className="px-6 py-4">Grade</th>
                            <th className="px-6 py-4 text-right">
                              Invoiced Amt
                            </th>
                            <th className="px-6 py-4 text-right">
                              Payments Posted
                            </th>
                            <th className="px-6 py-4 text-right">
                              Unpaid Arrears
                            </th>
                            <th className="px-6 py-4 text-center">
                              Settlement Status
                            </th>
                            <th className="px-6 py-4 text-right">
                              Ledger Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {(() => {
                            const filteredStudents = studentsForView.filter(
                              (st) => {
                                const total = st.totalFees ?? 0;
                                const paid = st.paidFees ?? 0;
                                const arrears = Math.max(0, total - paid);

                                const matchesStatus =
                                  feesFilter === "all"
                                    ? true
                                    : feesFilter === "paid"
                                      ? arrears <= 0
                                      : feesFilter === "arrears"
                                        ? arrears > 0
                                        : true;

                                const matchesSearch = st.name
                                  .toLowerCase()
                                  .includes(feesSearchQuery.toLowerCase());
                                return matchesStatus && matchesSearch;
                              },
                            );

                            if (filteredStudents.length === 0) {
                              return (
                                <tr>
                                  <td
                                    colSpan={7}
                                    className="px-6 py-12 text-center text-slate-400 text-xs italic"
                                  >
                                    No student invoice records match current
                                    indices.
                                  </td>
                                </tr>
                              );
                            }

                            return filteredStudents.map((st) => {
                              const total = st.totalFees ?? 0;
                              const paid = st.paidFees ?? 0;
                              const arrears = Math.max(0, total - paid);

                              return (
                                <tr
                                  key={st.id}
                                  className="hover:bg-slate-50/50 transition-colors"
                                >
                                  <td className="px-6 py-4">
                                    <p className="font-bold text-slate-900 text-sm">
                                      {st.name}
                                    </p>
                                    <span className="text-[10px] text-zinc-400 font-mono">
                                      ID: {st.id} ({st.gender})
                                    </span>
                                  </td>
                                  <td className="px-6 py-4 text-slate-600 text-xs font-bold uppercase tracking-wider">
                                    {st.gradeLevel}
                                  </td>
                                  <td className="px-6 py-4 text-right font-mono font-bold text-slate-800 text-xs">
                                    ${total.toLocaleString()}
                                  </td>
                                  <td className="px-6 py-4 text-right font-mono font-bold text-emerald-600 text-xs">
                                    ${paid.toLocaleString()}
                                  </td>
                                  <td className="px-6 py-4 text-right font-mono font-black text-rose-600 text-xs">
                                    ${arrears.toLocaleString()}
                                  </td>
                                  <td className="px-6 py-4 text-center">
                                    {arrears <= 0 ? (
                                      <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 text-[9px] font-black uppercase tracking-wider rounded-md font-mono">
                                        Paid in Full
                                      </span>
                                    ) : (
                                      <span className="px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200 text-[9px] font-black uppercase tracking-wider rounded-md font-mono">
                                        Arrears Case
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-6 py-4 text-right">
                                    <div className="flex justify-end gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPrintDoc({
                                            type: "invoice",
                                            studentId: st.id,
                                          })
                                        }
                                        className="px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer inline-flex items-center gap-1"
                                      >
                                        🖨️ Invoice
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSelectedFeesStudentId(st.id);
                                          setBillingAmountInput(String(total));
                                          setPayAmountInput("500");
                                        }}
                                        className="px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
                                      >
                                        Manage Ledger
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            });
                          })()}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Quick Interactive Ledger Management Popup Drawer Modal Dialog */}
                  {selectedFeesStudentId &&
                    (() => {
                      const selectedStudent = studentsForView.find(
                        (s) => s.id === selectedFeesStudentId,
                      );
                      if (!selectedStudent) return null;
                      const totalFees = selectedStudent.totalFees ?? 0;
                      const paidFees = selectedStudent.paidFees ?? 0;

                      return (
                        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
                          <div className="bg-white border-3 border-slate-900 rounded-3xl w-full max-w-md shadow-[6px_6px_0px_#000] overflow-hidden animate-in zoom-in-95 duration-100 text-left">
                            <div className="bg-slate-950 text-white p-4 flex items-center justify-between border-b-2 border-slate-900">
                              <div className="flex items-center gap-2">
                                <span>💰</span>
                                <h4 className="font-extrabold uppercase text-[11px] tracking-widest text-slate-100">
                                  Configure Ledger Record
                                </h4>
                              </div>
                              <button
                                type="button"
                                onClick={() => setSelectedFeesStudentId(null)}
                                className="text-slate-400 hover:text-white font-extrabold text-sm w-6 h-6 flex items-center justify-center cursor-pointer"
                              >
                                ✕
                              </button>
                            </div>

                            <div className="p-6 space-y-4">
                              {/* Stud details summary */}
                              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                                <p className="text-xs font-black text-slate-800">
                                  {selectedStudent.name}
                                </p>
                                <p className="text-[10px] text-slate-400 font-mono">
                                  Grade: {selectedStudent.gradeLevel} | ID:{" "}
                                  {selectedStudent.id}
                                </p>
                              </div>

                              {/* Adjust Invoiced Billing Form */}
                              <div className="space-y-1.5 font-sans">
                                <label className="text-[10px] uppercase tracking-widest font-black text-slate-400">
                                  Total Term Invoice (USD)
                                </label>
                                <input
                                  type="number"
                                  value={billingAmountInput}
                                  onChange={(e) =>
                                    setBillingAmountInput(e.target.value)
                                  }
                                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:outline-hidden"
                                />
                              </div>

                              {/* Log payments form */}
                              <div className="space-y-2 pt-2 border-t border-slate-100 font-sans">
                                <label className="text-[10px] uppercase tracking-widest font-black text-slate-400">
                                  Record a New Payment (USD)
                                </label>
                                <div className="flex gap-2">
                                  <input
                                    type="number"
                                    placeholder="Amount..."
                                    value={payAmountInput}
                                    onChange={(e) =>
                                      setPayAmountInput(e.target.value)
                                    }
                                    className="flex-1 p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:outline-hidden"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const amt = Number(payAmountInput);
                                      if (isNaN(amt) || amt <= 0) {
                                        alert(
                                          "Please enter a valid amount to post.",
                                        );
                                        return;
                                      }
                                      const updatedPaid = Math.min(
                                        Number(billingAmountInput),
                                        paidFees + amt,
                                      );
                                      const updatedStudent = {
                                        ...selectedStudent,
                                        totalFees: Number(billingAmountInput),
                                        paidFees: updatedPaid,
                                      };
                                      setStudents((prev) =>
                                        prev.map((s) =>
                                          s.id === selectedFeesStudentId
                                            ? updatedStudent
                                            : s,
                                        ),
                                      );
                                      saveStudent(updatedStudent);
                                      alert(
                                        `Payment transaction of $${amt.toLocaleString()} posted successfully!`,
                                      );
                                      setSelectedFeesStudentId(null);
                                    }}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase tracking-widest px-4 py-2 border-2 border-slate-950 shadow-xs rounded-xl cursor-pointer"
                                  >
                                    Post Payment
                                  </button>
                                </div>
                              </div>

                              {/* Direct update complete figures */}
                              <div className="pt-4 border-t border-slate-100 flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const updated = {
                                      ...selectedStudent,
                                      totalFees: Number(billingAmountInput),
                                      paidFees: Number(billingAmountInput), // Set paid = total
                                    };
                                    setStudents((prev) =>
                                      prev.map((s) =>
                                        s.id === selectedFeesStudentId
                                          ? updated
                                          : s,
                                      ),
                                    );
                                    saveStudent(updated);
                                    alert(
                                      "Student invoiced fees successfully marked as Fully Paid!",
                                    );
                                    setSelectedFeesStudentId(null);
                                  }}
                                  className="flex-1 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all cursor-pointer text-center"
                                >
                                  Mark Fully Paid
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const updated = {
                                      ...selectedStudent,
                                      totalFees: Number(billingAmountInput),
                                      paidFees: paidFees, // keep as is
                                    };
                                    setStudents((prev) =>
                                      prev.map((s) =>
                                        s.id === selectedFeesStudentId
                                          ? updated
                                          : s,
                                      ),
                                    );
                                    saveStudent(updated);
                                    alert(
                                      "Invoice changes persisted successfully.",
                                    );
                                    setSelectedFeesStudentId(null);
                                  }}
                                  className="flex-1 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-[10px] font-bold uppercase transition-all cursor-pointer text-center"
                                >
                                  Save Changes
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                </div>
              )}

            {activeTab === "staff-attendance" &&
              (isSchoolAdminOrHigher ||
                currentUser.role === "School Admin") && (
                <UnifiedAttendanceModule
                  students={studentsForView}
                  accounts={visibleAccounts}
                  currentUserRole={currentUser.role}
                  currentUserCentralAccountId={currentUser.centralAccountId}
                  attendanceRecords={attendance}
                  setAttendanceRecords={setAttendance}
                  staffAttendance={staffAttendanceForView}
                  setStaffAttendance={setStaffAttendance}
                  periods={periods}
                  setPeriods={setPeriods}
                />
              )}

            {/* 7. ASSET REGISTER */}
            {activeTab === "assets" &&
              (isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "School Admin") && (
                <AssetRegister
                  assets={visibleAssets}
                  setAssets={setAssets}
                  saveAsset={saveAsset}
                  currentUserRole={currentUser.role}
                />
              )}

            {/* 8. CLASS TIMETABLE WITH ATTENDANCE */}
            {activeTab === "timetable" &&
              (isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "Student" ||
                currentUser.role === "School Admin") && (
                <TimetableModule
                  currentUserRole={currentUser.role}
                  currentUserCentralAccountId={currentUser.centralAccountId}
                  students={studentsForView}
                  attendanceRecords={attendance}
                />
              )}

            {/* 8. EXAM RESULTS & REPORT CARDS */}
            {activeTab === "exams" &&
              (isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "Student" ||
                currentUser.role === "School Admin") && (
                <ExamResultsModule
                  students={studentsForView}
                  currentUserRole={currentUser.role}
                  activeTerm={activeTerm}
                />
              )}

            {/* 9. LIBRARY MANAGEMENT */}
            {activeTab === "library" &&
              (isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "Librarian" ||
                currentUser.role === "School Admin") && (
                <LibraryModule
                  students={studentsForView}
                  currentUserRole={currentUser.role}
                  currentUserName={currentUser.name}
                  currentUserCentralAccountId={currentUser.centralAccountId}
                />
              )}

            {/* 10. PAST PAPERS & PRACTICE QUESTIONS */}
            {activeTab === "papers" &&
              (isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "Student" ||
                currentUser.role === "School Admin") && (
                <PastPapersModule
                  currentUserRole={currentUser.role}
                  currentUserName={currentUser.name}
                />
              )}

            {/* 10B. PRACTICE QUESTIONS */}
            {activeTab === "practice" &&
              (isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "Student" ||
                currentUser.role === "School Admin") && (
                <PracticeQuestionsModule
                  currentUserRole={currentUser.role}
                  currentUserName={currentUser.name}
                />
              )}

            {/* 11. AI LESSON PLANS */}
            {activeTab === "lessons" &&
              (isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "School Admin") && (
                <LessonPlanModule
                  currentUserRole={currentUser.role}
                  currentUserName={currentUser.name}
                />
              )}

            {/* 10C. HOMEWORK LIBRARY */}
            {activeTab === "homework" &&
              (isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "Student" ||
                currentUser.role === "Parent") &&
              (() => {
                // For students, find their linked grade level
                const linkedStudent = currentUser.linkedStudentId
                  ? students.find((s) => s.id === currentUser.linkedStudentId)
                  : undefined;
                const linkedGrade = linkedStudent?.gradeLevel;
                return (
                  <HomeworkLibrary
                    homework={homeworkForView}
                    setHomework={setHomework}
                    currentUserId={currentUser.id}
                    currentUserName={currentUser.name}
                    currentUserRole={currentUser.role}
                    currentUserCentralAccountId={currentUser.centralAccountId}
                    linkedGradeLevel={linkedGrade}
                    teacherSubject={currentUser.subjectArea}
                  />
                );
              })()}

            {/* 12. ECD LEARNING CENTER */}
            {activeTab === "ecd" && shouldShowECDTab() && (
              <ECDModule currentUserRole={currentUser.role} />
            )}

            {/* 13. LIVE TUTORIALS */}
            {activeTab === "tutorials" &&
              (isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "Student" ||
                currentUser.role === "School Admin") && (
                <LiveTutorialModule
                  currentUserRole={currentUser.role}
                  currentUserName={currentUser.name}
                />
              )}

            {/* 14. NOTICES & SCHOOL CALENDAR */}
            {activeTab === "notices" && (
              <NoticesModule
                currentUserRole={currentUser.role}
                currentUserName={currentUser.name}
              />
            )}

            {/* 15. PAYROLL MANAGEMENT */}
            {activeTab === "payroll" &&
              (isSchoolAdminOrHigher ||
                currentUser.role === "Accountant" ||
                currentUser.role === "School Admin") && (
                <PayrollModule
                  accounts={visibleAccounts}
                  currentUserRole={currentUser.role}
                />
              )}

            {/* 16. NOTIFICATION SYSTEM */}
            {activeTab === "notifications" &&
              (isSchoolAdminOrHigher ||
                currentUser.role === "Accountant" ||
                currentUser.role === "School Admin") && (
                <NotificationSystem
                  students={studentsForView}
                  currentUserRole={currentUser.role}
                  currentUserName={currentUser.name}
                  onNavigateToFees={() => setActiveTab("fees")}
                />
              )}

            {/* 17. DATA IMPORT */}
            {activeTab === "import" &&
              (isSchoolAdminOrHigher ||
                currentUser.role === "School Admin") && (
                <ImportModule
                  currentUserRole={currentUser.role}
                  currentUserCentralAccountId={currentUser.centralAccountId}
                  currentUserName={currentUser.name}
                  currentUserSchoolName={
                    currentUser.centralAccountId
                      ? accounts.find(
                          (a) => a.id === currentUser.centralAccountId,
                        )?.name
                      : undefined
                  }
                  onImportComplete={(type, count) => {
                    // Reload data after successful import
                    fetch("/api/load-all")
                      .then((r) => r.json())
                      .then((data) => {
                        if (data.students) setStudents(data.students);
                        if (data.assignments) setAssignments(data.assignments);
                        if (data.grades) setGrades(data.grades);
                        if (data.attendance) setAttendance(data.attendance);
                        if (data.accounts)
                          setAccounts(normalizeCapturedAccounts(data.accounts));
                      })
                      .catch(() => {});
                  }}
                />
              )}

            {/* 18. DATABASE VIEWER */}
            {activeTab === "dbviewer" && currentUser.role === "Super Admin" && (
              <DatabaseViewer />
            )}

            {/* 19. SCHOOLS REGISTRY */}
            {activeTab === "schools" && currentUser.role === "Super Admin" && (
              <SchoolManager />
            )}

            {/* 20. BOARDING MODULE */}
            {activeTab === "boarding" &&
              (isSchoolAdminOrHigher || currentUser.role === "School Admin") && (
                <BoardingModule
                  students={studentsForView}
                  currentUserRole={currentUser.role}
                  currentUserName={currentUser.name}
                />
              )}

            {/* 21. TRANSPORT MODULE */}
            {activeTab === "transport" &&
              (isSchoolAdminOrHigher ||
                currentUser.role === "Teacher" ||
                currentUser.role === "School Admin") && (
                <TransportModule
                  students={studentsForView}
                  currentUserRole={currentUser.role}
                  currentUserName={currentUser.name}
                />
              )}
          </div>
          {/* end page content */}
        </div>
        {/* end content column */}
      </main>

      {/* Database Connection Config & Troubleshooting Modal */}
      {isDbModalOpen && (
        <div
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-55 overflow-y-auto"
          id="db-config-modal-overlay"
        >
          <div
            className="bg-white border-4 border-slate-900 rounded-3xl w-full max-w-xl shadow-[8px_8px_0px_#000] overflow-hidden flex flex-col my-8 animate-in fade-in zoom-in-95 duration-100"
            id="db-config-modal-body"
          >
            {/* Modal Header */}
            <div className="bg-slate-950 text-white p-4 sm:p-5 flex items-center justify-between border-b-2 border-slate-900">
              <div className="flex items-center gap-3">
                <span className="text-xl">🗄️</span>
                <div className="text-left">
                  <h3 className="font-extrabold text-xs sm:text-xs uppercase tracking-widest text-[#E2E8F0]">
                    XAMPP Database Link tool
                  </h3>
                  <p className="text-[10px] text-slate-400 font-bold leading-none mt-1">
                    Connect this remote dev environment with your local database
                    server
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDbModalOpen(false)}
                className="text-slate-400 hover:text-white font-extrabold text-xs border-2 border-slate-800 hover:border-slate-600 rounded-lg w-7 h-7 flex items-center justify-center cursor-pointer transition-colors"
                id="close-db-config-modal"
              >
                ✕
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-5 overflow-y-auto max-h-[70vh] text-left">
              {/* Concept Explainer */}
              <div className="bg-indigo-50 border-2 border-slate-900 rounded-2xl p-4 text-xs space-y-2">
                <span className="font-black text-indigo-950 uppercase tracking-widest text-[9px] block">
                  ⚠️ NETWORK INFRASTRUCTURE CLARIFICATION
                </span>
                <p className="text-slate-700 leading-relaxed font-semibold">
                  This School OS dashboard is currently hosted on{" "}
                  <strong>Cloud Run</strong>, while your XAMPP MySQL database
                  lives on your <strong>local laptop workspace</strong>. Because
                  this online server is outside your home router, it cannot
                  query{" "}
                  <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200 font-mono text-xs font-black">
                    localhost:3306
                  </code>
                  .
                </p>
              </div>

              {/* Troubleshooting Solutions */}
              <div className="space-y-3">
                <span className="font-black text-slate-900 uppercase tracking-widest text-[9px] block">
                  TWO DIRECT ACTIONABLE SOLUTIONS:
                </span>

                {/* Method A: Run Locally */}
                <div className="border border-slate-300 rounded-xl p-3.5 bg-slate-50 text-xs">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-sm">💻</span>
                    <h5 className="font-black text-slate-850 uppercase tracking-wider">
                      Method A: Run Entire App Locally (Easiest & Highly
                      Recommended)
                    </h5>
                  </div>
                  <p className="text-slate-600 font-semibold leading-relaxed mb-3">
                    If you run this application code on your local computer, it
                    automatically connects to localhost/XAMPP with zero setup.
                  </p>
                  <ol className="list-decimal pl-4 space-y-1.5 text-slate-700 font-medium tracking-tight">
                    <li>
                      Click the <strong>Settings menu</strong> in the top corner
                      of MwanaLearn, and export or download this workspace as a{" "}
                      <strong>ZIP archive</strong>.
                    </li>
                    <li>
                      Extract the ZIP, open your console terminal in that
                      repository, and run{" "}
                      <code className="bg-white border rounded px-1 text-indigo-600 font-mono font-bold">
                        npm install
                      </code>
                      .
                    </li>
                    <li>
                      Ensure XAMPP MySQL server is started in your control
                      panel.
                    </li>
                    <li>
                      Execute{" "}
                      <code className="bg-white border rounded px-1 text-indigo-600 font-mono font-bold">
                        npm run dev
                      </code>
                      . The server will run natively and edit your database
                      tables on the fly!
                    </li>
                  </ol>
                </div>

                {/* Method B: Reverse Proxy Tunneling */}
                <div className="border border-slate-300 rounded-xl p-3.5 bg-slate-50 text-xs">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-sm">🌐</span>
                    <h5 className="font-black text-slate-850 uppercase tracking-wider">
                      Method B: Expose local XAMPP to this online preview via
                      Tunneling
                    </h5>
                  </div>
                  <p className="text-slate-600 font-semibold leading-relaxed mb-2">
                    To connect this active browser preview with your laptop's
                    XAMPP MySQL, open your local terminal and start a TCP
                    forward:
                  </p>
                  <div className="bg-slate-900 border border-slate-950 p-2 text-[10px] rounded-lg text-emerald-400 font-mono mb-2 select-all cursor-pointer">
                    ngrok tcp 3306
                  </div>
                  <p className="text-slate-700 font-semibold leading-relaxed">
                    Once started, copy the forwarding URL (e.g.{" "}
                    <code className="bg-white border rounded px-1 font-bold text-slate-900">
                      0.tcp.ngrok.io
                    </code>
                    ) and TCP Port and configure below!
                  </p>
                </div>
              </div>

              {/* Credentials Fields */}
              <div className="border-2 border-slate-900 p-4 sm:p-5 rounded-2xl bg-white space-y-4">
                <span className="font-black text-slate-950 uppercase tracking-widest text-[9px] block">
                  LIVE LINKING SETTINGS
                </span>

                {dbErrorMsg && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-lg text-xs font-bold leading-normal">
                    ❌ Setup error: {dbErrorMsg}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 text-xs font-bold text-slate-800">
                  <div className="col-span-2 sm:col-span-1 space-y-1">
                    <label className="block text-[8px] font-black uppercase tracking-wider font-mono text-slate-400">
                      Database Host IP / URL
                    </label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 border-2 border-slate-200 focus:border-slate-900 rounded-xl outline-hidden text-xs font-bold"
                      value={dbConfigForm.host}
                      onChange={(e) =>
                        setDbConfigForm({
                          ...dbConfigForm,
                          host: e.target.value,
                        })
                      }
                      placeholder="e.g. 0.tcp.ngrok.io or your IP"
                    />
                  </div>

                  <div className="col-span-2 sm:col-span-1 space-y-1">
                    <label className="block text-[8px] font-black uppercase tracking-wider font-mono text-slate-400">
                      Database Port
                    </label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 border-2 border-slate-200 focus:border-slate-900 rounded-xl outline-hidden text-xs font-bold"
                      value={dbConfigForm.port}
                      onChange={(e) =>
                        setDbConfigForm({
                          ...dbConfigForm,
                          port: e.target.value,
                        })
                      }
                      placeholder="e.g. 19280"
                    />
                  </div>

                  <div className="col-span-2 sm:col-span-1 space-y-1">
                    <label className="block text-[8px] font-black uppercase tracking-wider font-mono text-slate-400">
                      MySQL User Name
                    </label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 border-2 border-slate-200 focus:border-slate-900 rounded-xl outline-hidden text-xs font-bold"
                      value={dbConfigForm.user}
                      onChange={(e) =>
                        setDbConfigForm({
                          ...dbConfigForm,
                          user: e.target.value,
                        })
                      }
                      placeholder="e.g. root"
                    />
                  </div>

                  <div className="col-span-2 sm:col-span-1 space-y-1">
                    <label className="block text-[8px] font-black uppercase tracking-wider font-mono text-slate-400">
                      MySQL Password (usually blank)
                    </label>
                    <input
                      type="password"
                      className="w-full px-3 py-2 border-2 border-slate-200 focus:border-slate-900 rounded-xl outline-hidden text-xs font-bold"
                      value={dbConfigForm.password}
                      onChange={(e) =>
                        setDbConfigForm({
                          ...dbConfigForm,
                          password: e.target.value,
                        })
                      }
                      placeholder="leave empty if blank"
                    />
                  </div>

                  <div className="col-span-2 space-y-1">
                    <label className="block text-[8px] font-black uppercase tracking-wider font-mono text-slate-400">
                      Database Name (Schema)
                    </label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 border-2 border-slate-200 focus:border-slate-900 rounded-xl outline-hidden text-xs font-bold"
                      value={dbConfigForm.database}
                      onChange={(e) =>
                        setDbConfigForm({
                          ...dbConfigForm,
                          database: e.target.value,
                        })
                      }
                      placeholder="e.g. mwanalearn"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleTestAndSaveDb}
                    disabled={isTestingDb}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-900 shadow-[3px_3px_0px_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    {isTestingDb ? (
                      <>
                        <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Connecting To Database...
                      </>
                    ) : (
                      "Apply Server-Side Connection Settings"
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Aesthetic Footer Branding Area */}
      <footer className="bg-slate-900 text-slate-400 py-10 mt-12 border-t-4 border-slate-950 px-8 flex flex-col md:flex-row md:items-center justify-between gap-4 font-sans">
        <div className="flex items-center gap-3">
          <BookOpen className="w-8 h-8 text-slate-400" />
          <div>
            <span className="text-lg font-black text-slate-300">
              MwanaLearn
            </span>
            <p className="text-xs max-w-xs">
              Secure Class Registry, Attendance Indicators, and parent report
              mail streams.
            </p>
          </div>
        </div>
        <div className="text-xs text-slate-500 font-mono">
          <span>Active Session ID: 9028-LV</span>
          <span className="block mt-1">
            Authorized User: {currentUser.name}
          </span>
        </div>
      </footer>

      {/* 4. PRINT PREVIEW AND PRINT SHEET CONTROLLER */}
      {printDoc && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/80 overflow-y-auto p-4 sm:p-8 flex flex-col items-center justify-start backdrop-blur-xs print:relative print:p-0 print:bg-transparent"
          id="printable-modal-backdrop"
        >
          {/* Top toolbar (hides automatically during printing) */}
          <div className="w-full max-w-4xl bg-white border-2 border-slate-900 rounded-2xl p-4 mb-6 flex items-center justify-between gap-4 shadow-[4px_4px_0px_#000] print:hidden">
            <div className="flex items-center gap-2">
              <span className="p-2 bg-indigo-50 text-indigo-700 rounded-xl">
                <Sliders className="w-5 h-5" />
              </span>
              <div>
                <h4 className="font-black text-slate-950 uppercase text-[10px] tracking-widest leading-none">
                  PDF Print & Export Terminal
                </h4>
                <p className="text-xs text-slate-400 mt-1 font-semibold leading-none">
                  Verify page margins and layout orientations prior to
                  triggering local printing.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black uppercase tracking-widest px-4 py-2.5 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#000] cursor-pointer inline-flex items-center gap-1.5 transition-all text-center"
              >
                🖨️ Print / Save PDF
              </button>
              <button
                type="button"
                onClick={() => setPrintDoc(null)}
                className="bg-slate-200 hover:bg-slate-300 text-slate-800 text-[11px] font-black uppercase tracking-widest px-4 py-2.5 rounded-xl border border-slate-300 transition-all cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>

          {/* Centered printable visual page matching precise sizes */}
          <div
            id="printable-document-container"
            className="w-full max-w-4xl bg-white border-3 border-slate-950 p-8 sm:p-12 shadow-[8px_8px_0px_#000] text-slate-900 font-sans print:border-0 print:shadow-none print:p-0 print:m-0"
          >
            {/* 4A. INDIVIDUAL REPORT CARD (RESULTS) */}
            {printDoc.type === "results" &&
              (() => {
                const student = studentsForView.find(
                  (s) => s.id === printDoc.studentId,
                );
                if (!student)
                  return (
                    <div className="p-12 text-center text-slate-400">
                      Student context not found.
                    </div>
                  );

                const subjectAverages = getSubjectAverages(student.id);
                const overallAvg = calculateStudentAverage(student.id);
                const letterGrade = getLetterGrade(overallAvg);

                return (
                  <div className="space-y-8">
                    {/* Decorative Letterhead */}
                    <div className="flex justify-between items-start border-b-4 border-slate-900 pb-6">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="w-10 h-10 rounded-lg bg-indigo-600 border-2 border-slate-900 flex items-center justify-center font-black text-white text-xl">
                            L
                          </span>
                          <h2 className="text-2xl font-black tracking-tighter text-slate-900">
                            MwanaLearn INTERNATIONAL ACADEMY
                          </h2>
                        </div>
                        <p className="text-xs text-slate-400 font-bold font-mono uppercase tracking-wider">
                          Office of Academic Registrars & Records
                        </p>
                        <p className="text-[10px] text-slate-400 leading-normal">
                          100 Academy Circle Way, Suite 400 • Boston, MA 02108
                          <br />
                          registries@MwanaLearn.edu • (555) 512-0050
                        </p>
                      </div>
                      <div className="text-right space-y-1 shrink-0">
                        <span className="bg-slate-100 text-slate-900 text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-md border border-slate-300 block">
                          Official Transcription
                        </span>
                        <p className="text-[10px] text-slate-400 font-mono tracking-tight mt-1">
                          Generated: {new Date().toLocaleDateString()}
                        </p>
                        <p className="text-[10px] text-indigo-600 font-bold font-mono">
                          Reference ID: LYC-2026-{student.id.toUpperCase()}
                        </p>
                      </div>
                    </div>

                    {/* Student Metadata Card */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-50 border-2 border-slate-900 p-5 rounded-2xl">
                      <div className="space-y-1">
                        <span className="text-[8px] font-black uppercase tracking-wider text-slate-400 font-mono">
                          Student Name
                        </span>
                        <p className="text-sm font-black text-slate-900">
                          {student.name}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[8px] font-black uppercase tracking-wider text-slate-400 font-mono">
                          Student ID Number
                        </span>
                        <p className="text-sm font-bold text-indigo-600 font-mono">
                          {student.id.toUpperCase()}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[8px] font-black uppercase tracking-wider text-slate-400 font-mono">
                          Academic Cohort
                        </span>
                        <p className="text-sm font-black text-slate-800">
                          {student.gradeLevel || "Grade 1"}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[8px] font-black uppercase tracking-wider text-slate-400 font-mono">
                          Overall Average GPA
                        </span>
                        <p className="text-sm font-black text-emerald-600 font-mono">
                          {overallAvg}% ({letterGrade})
                        </p>
                      </div>
                    </div>

                    {/* Core Content Tables */}
                    <div className="space-y-6">
                      <h3 className="text-sm font-black uppercase tracking-widest text-slate-950 border-b-2 border-slate-200 pb-2 flex items-center gap-1">
                        📚 Academic Portfolio Summary
                      </h3>

                      <div className="border-2 border-slate-900 rounded-2xl overflow-hidden bg-white">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead className="bg-slate-100 border-b-2 border-slate-900 text-[9px] font-black text-slate-500 uppercase tracking-widest">
                            <tr>
                              <th className="px-4 py-3 w-[260px]">
                                Subject / Discipline
                              </th>
                              <th className="px-4 py-3 text-center">
                                Score Percentage
                              </th>
                              <th className="px-4 py-3 text-center">
                                Assigned Grade
                              </th>
                              <th className="px-4 py-3 text-right">
                                Progress Status
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 font-semibold font-mono">
                            {subjectAverages.length > 0 ? (
                              subjectAverages.map((avg) => (
                                <tr
                                  key={avg.subject}
                                  className="hover:bg-slate-50/50"
                                >
                                  <td className="px-4 py-3 font-bold text-slate-900 text-xs tracking-tight normal-case">
                                    {avg.subject}
                                  </td>
                                  <td className="px-4 py-3 text-center font-bold">
                                    {avg.percent}%
                                  </td>
                                  <td className="px-4 py-3 text-center font-black">
                                    {avg.letter}
                                  </td>
                                  <td className="px-4 py-3 text-right">
                                    <span
                                      className={
                                        avg.percent >= 85
                                          ? "text-emerald-600"
                                          : avg.percent >= 70
                                            ? "text-indigo-600"
                                            : "text-rose-600"
                                      }
                                    >
                                      {avg.percent >= 85
                                        ? "EXCELLENT"
                                        : avg.percent >= 70
                                          ? "SATISFACTORY"
                                          : "NEEDS TUTOR"}
                                    </span>
                                  </td>
                                </tr>
                              ))
                            ) : (
                              <tr>
                                <td
                                  colSpan={4}
                                  className="px-4 py-6 text-center text-slate-400 font-medium italic"
                                >
                                  No subject performance entries logged at
                                  present.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Individual Assignment Breakdown list (Detailed list) */}
                    <div className="space-y-4">
                      <h3 className="text-sm font-black uppercase tracking-widest text-slate-950 border-b-2 border-slate-200 pb-2">
                        📝 Term Assignment Deliveries
                      </h3>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {assignments.map((asg) => {
                          const gradeObj = grades.find(
                            (g) =>
                              g.studentId === student.id &&
                              g.assignmentId === asg.id,
                          );
                          if (!gradeObj) return null;
                          const scorePct = Math.round(
                            (gradeObj.score / asg.maxPoints) * 100,
                          );
                          const scoreLtr = getLetterGrade(scorePct);

                          return (
                            <div
                              key={asg.id}
                              className="border border-slate-250 rounded-xl p-3.5 space-y-1 flex items-center justify-between"
                            >
                              <div>
                                <p className="text-xs font-bold text-slate-950 truncate max-w-[200px]">
                                  {asg.title}
                                </p>
                                <span className="text-[9px] text-slate-400 font-mono tracking-tight block">
                                  {asg.subject} • Due {asg.dueDate}
                                </span>
                              </div>
                              <div className="text-right shrink-0 font-mono">
                                <span className="text-xs font-black block text-slate-900">
                                  {gradeObj.score}/{asg.maxPoints} pts
                                </span>
                                <span className="text-[10px] font-black text-indigo-600">
                                  ({scorePct}% - {scoreLtr})
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Bottom Declaration Statement & Seal */}
                    <div className="pt-8 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center sm:items-end gap-6">
                      <div className="space-y-1 text-center sm:text-left">
                        <span className="text-[8px] font-black uppercase tracking-wider text-slate-400 font-mono">
                          Certification of Authenticity
                        </span>
                        <p className="text-[10px] text-slate-500 max-w-sm leading-relaxed font-semibold">
                          This transcription report has been vetted and
                          processed automatically from the MwanaLearn Secure
                          Database. Any alterations void this document.
                        </p>
                      </div>

                      <div className="flex gap-8 items-center shrink-0">
                        <div className="w-16 h-16 rounded-full border-4 border-dashed border-indigo-600/30 flex items-center justify-center text-center font-black text-[9px] text-indigo-600/40 rotate-12 select-none leading-none tracking-tighter">
                          MwanaLearn
                          <br />
                          ACADEMY
                          <br />
                          SEAL
                        </div>

                        <div className="space-y-1 text-center font-mono text-[10px] text-slate-800 shrink-0 w-36">
                          <div className="border-b border-slate-900 h-6"></div>
                          <p className="font-bold">Principal Vance</p>
                          <p className="text-[8px] text-slate-400 font-semibold uppercase leading-none mt-0.5">
                            Headmistress Sign
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

            {/* 4B. INDIVIDUAL TUITION INVOICE (INVOICE) */}
            {printDoc.type === "invoice" &&
              (() => {
                const student = studentsForView.find(
                  (s) => s.id === printDoc.studentId,
                );
                if (!student)
                  return (
                    <div className="p-12 text-center text-slate-400">
                      Student context not found.
                    </div>
                  );

                const total = student.totalFees ?? 0;
                const paid = student.paidFees ?? 0;
                const arrears = Math.max(0, total - paid);

                return (
                  <div className="space-y-8">
                    {/* Decorative Letterhead */}
                    <div className="flex justify-between items-start border-b-4 border-slate-900 pb-6">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="w-10 h-10 rounded-lg bg-indigo-600 border-2 border-slate-900 flex items-center justify-center font-black text-white text-xl font-mono">
                            $
                          </span>
                          <h2 className="text-2xl font-black tracking-tighter text-slate-900">
                            MwanaLearn INTERNATIONAL SCHOOL
                          </h2>
                        </div>
                        <p className="text-xs text-slate-400 font-bold font-mono uppercase tracking-wider">
                          Office of Accounts & Bursar Administration
                        </p>
                        <p className="text-[10px] text-slate-400 leading-normal">
                          100 Academy Circle Way, Suite 400 • Boston, MA 02108
                          <br />
                          billing-accounts@MwanaLearn.edu • (555) 512-0050
                        </p>
                      </div>
                      <div className="text-right space-y-1 shrink-0">
                        <span className="bg-emerald-50 text-emerald-800 text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-md border border-emerald-200 block">
                          OFFICIAL TUITION INVOICE
                        </span>
                        <p className="text-[10px] text-slate-400 font-mono tracking-tight mt-1">
                          Invoice Date: {new Date().toLocaleDateString()}
                        </p>
                        <p className="text-[10px] text-zinc-600 font-bold font-mono">
                          Invoice #: INV-2026-{student.id.toUpperCase()}
                        </p>
                      </div>
                    </div>

                    {/* Bill-To and Student context grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 border-2 border-slate-900 p-5 rounded-2xl">
                      <div className="space-y-1 text-xs">
                        <span className="text-[8px] font-black uppercase tracking-wider text-slate-400 font-mono block">
                          BILL TO (PARENT / GUARDIAN)
                        </span>
                        <p className="font-black text-slate-950 text-sm leading-tight">
                          {student.parentName}
                        </p>
                        <p className="text-slate-500 font-mono text-[11px] mt-1 flex items-center gap-1">
                          <Mail className="w-3.5 h-3.5" /> {student.parentEmail}
                        </p>
                        {student.parentPhone && (
                          <p className="text-slate-500 font-mono text-[11px] flex items-center gap-1">
                            <Phone className="w-3.5 h-3.5" />{" "}
                            {student.parentPhone}
                          </p>
                        )}
                      </div>

                      <div className="space-y-1 text-xs md:text-right border-t md:border-t-0 md:border-l border-slate-200 pt-3 md:pt-0 md:pl-6">
                        <span className="text-[8px] font-black uppercase tracking-wider text-slate-400 font-mono block">
                          STUDENT BENEFICIARY
                        </span>
                        <p className="font-black text-slate-950 text-sm leading-tight">
                          {student.name}
                        </p>
                        <p className="text-slate-500 font-mono text-[11px] mt-1">
                          Student ID:{" "}
                          <span className="font-bold text-indigo-600 font-mono">
                            {student.id.toUpperCase()}
                          </span>
                        </p>
                        <p className="text-slate-500 font-mono text-[11px]">
                          Enrolled grade: {student.gradeLevel || "Grade 1"}
                        </p>
                      </div>
                    </div>

                    {/* Financial items list */}
                    <div className="space-y-4">
                      <h3 className="text-sm font-black uppercase tracking-widest text-slate-950 border-b-2 border-slate-200 pb-2 flex items-center gap-1">
                        💳 Term Ledger Disbursements
                      </h3>

                      <div className="border-2 border-slate-900 rounded-2xl overflow-hidden bg-white">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead className="bg-slate-100 border-b-2 border-slate-900 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                            <tr>
                              <th className="px-5 py-3.5">
                                Fee Account Description
                              </th>
                              <th className="px-5 py-3.5 text-center w-[120px]">
                                Billing Status
                              </th>
                              <th className="px-5 py-3.5 text-right w-[150px]">
                                Billed Amount
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 font-semibold">
                            <tr className="hover:bg-slate-50/50">
                              <td className="px-5 py-4">
                                <p className="font-black text-slate-900 text-sm">
                                  Tuition Fees — Summer Academic Term 2026
                                </p>
                                <p className="text-[10px] text-slate-400 font-semibold mt-0.5 leading-normal max-w-xl">
                                  Standard core class instruction, syllabus
                                  materials, and access to campus athletic
                                  arenas.
                                </p>
                              </td>
                              <td className="px-5 py-4 text-center">
                                <span className="px-2 py-1 bg-indigo-50 text-indigo-800 rounded text-[9px] font-black font-mono">
                                  Billed
                                </span>
                              </td>
                              <td className="px-5 py-4 text-right font-mono font-bold text-slate-900 text-sm">
                                ${total.toLocaleString()}.00
                              </td>
                            </tr>
                            <tr className="hover:bg-slate-50/50">
                              <td className="px-5 py-4">
                                <p className="font-black text-slate-900 text-sm">
                                  Campus Facility Levy & Technology Software
                                  Subscriptions
                                </p>
                                <p className="text-[10px] text-slate-400 font-semibold mt-0.5 leading-normal max-w-xl">
                                  Multi-disciplinary physical testing
                                  laboratories, licensing for digital curriculum
                                  suites, and IT networks.
                                </p>
                              </td>
                              <td className="px-5 py-4 text-center">
                                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[8px] font-black font-mono uppercase">
                                  Covered
                                </span>
                              </td>
                              <td className="px-5 py-4 text-right font-mono text-slate-400 text-xs italic">
                                Included
                              </td>
                            </tr>
                            <tr className="bg-slate-50/50 font-black text-sm">
                              <td
                                colSpan={2}
                                className="px-5 py-3.5 text-right text-slate-505 font-bold uppercase text-[10px] tracking-widest font-sans"
                              >
                                Total Invoice Billed
                              </td>
                              <td className="px-5 py-3.5 text-right font-mono font-black text-slate-950 text-base border-t border-slate-300">
                                ${total.toLocaleString()}.00
                              </td>
                            </tr>
                            <tr className="bg-slate-50/50 font-black text-sm">
                              <td
                                colSpan={2}
                                className="px-5 py-3.5 text-right text-emerald-700 font-bold uppercase text-[10px] tracking-widest font-sans"
                              >
                                Total Payments Credited
                              </td>
                              <td className="px-5 py-3.5 text-right font-mono font-black text-emerald-600 text-base">
                                -${paid.toLocaleString()}.00
                              </td>
                            </tr>
                            {arrears > 0 ? (
                              <tr className="bg-rose-50/40 font-black text-base">
                                <td
                                  colSpan={2}
                                  className="px-5 py-4 text-right text-rose-800 uppercase text-[10px] tracking-widest font-sans"
                                >
                                  Net Remaining Arrears Due
                                </td>
                                <td className="px-5 py-4 text-right font-mono font-black text-rose-600 border-t-2 border-slate-900 text-lg">
                                  ${arrears.toLocaleString()}.00
                                </td>
                              </tr>
                            ) : (
                              <tr className="bg-emerald-50 font-black text-base">
                                <td
                                  colSpan={2}
                                  className="px-5 py-4 text-right text-emerald-800 uppercase text-[10px] tracking-widest font-sans"
                                >
                                  Final Account Balance
                                </td>
                                <td className="px-5 py-4 text-right font-mono font-black text-emerald-700 border-t-2 border-slate-900 text-lg">
                                  Paid in Full! $0.00
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Payment Stamp/Watermark */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-slate-200">
                      <div className="col-span-2 space-y-1.5 text-xs text-slate-500 font-semibold leading-relaxed">
                        <span className="text-[8px] font-black uppercase tracking-wider text-slate-400 font-mono block">
                          OFFICIAL SETTLEMENT STATUS BRIEF
                        </span>
                        <p>
                          Authorized payment methods include local banking wire
                          drafts, digital portals linked to parent IDs, or
                          institutional billing vouchers. Accounts unresolved by
                          term closure are subjected to registrar verification
                          holds.
                        </p>
                      </div>

                      <div className="flex flex-col items-center justify-center shrink-0 border-2 border-dashed rounded-2xl p-4 text-center select-none rotate-2 border-slate-300">
                        {arrears <= 0 ? (
                          <div className="text-emerald-600 font-black uppercase tracking-tighter text-xs">
                            <span className="text-3xl font-mono block mb-1">
                              ✓
                            </span>
                            <span>PAID IN FULL</span>
                            <span className="text-[8px] text-emerald-400 block font-mono mt-0.5">
                              POSTED TERM ACCOUNTS
                            </span>
                          </div>
                        ) : (
                          <div className="text-amber-600 font-black uppercase tracking-tighter text-xs">
                            <span className="text-2xl block mb-1">⚠️</span>
                            <span>BALANCE DUE</span>
                            <span className="text-[8px] text-amber-500 block font-mono mt-0.5">
                              PAST ACCOUNTS RECEIVABLE
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Bottom Declaration Statement & Seal */}
                    <div className="pt-2 flex flex-col sm:flex-row justify-between items-center sm:items-end gap-6 border-t border-slate-100">
                      <div className="space-y-1 text-center sm:text-left">
                        <span className="text-[8px] font-black uppercase tracking-wider text-slate-400 font-mono">
                          Bursar Ledger Audit Certification
                        </span>
                        <p className="text-[9px] text-slate-500 max-w-sm leading-relaxed font-semibold">
                          This document represents a formal statement of records
                          from the MwanaLearn Accounts Ledger. Keep this digital
                          transcript for record validation.
                        </p>
                      </div>

                      <div className="space-y-1 text-center font-mono text-[10px] text-slate-800 shrink-0 w-36">
                        <div className="border-b border-slate-900 h-6"></div>
                        <p className="font-bold">Bursar Office Ledger</p>
                        <p className="text-[8px] text-slate-400 font-semibold uppercase leading-none mt-0.5">
                          Accounts Officer Sign
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })()}

            {/* 4C. CLASS RESULTS REPORT LEDGER */}
            {printDoc.type === "class-report" &&
              (() => {
                return (
                  <div className="space-y-8">
                    {/* Decorative Letterhead */}
                    <div className="flex justify-between items-start border-b-4 border-slate-900 pb-6">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="w-10 h-10 rounded-lg bg-indigo-600 border-2 border-slate-900 flex items-center justify-center font-black text-white text-xl">
                            L
                          </span>
                          <h2 className="text-2xl font-black tracking-tighter text-slate-900">
                            MwanaLearn ACADEMIC MATRIX LEDGER
                          </h2>
                        </div>
                        <p className="text-xs text-slate-400 font-bold font-mono uppercase tracking-wider font-semibold">
                          Class Cohort Complete Gradebook Summary
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="bg-slate-100 text-slate-900 text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded-md border border-slate-300 block">
                          Complete Class Records
                        </span>
                        <p className="text-[10px] text-slate-400 font-mono tracking-tight mt-1">
                          Date: {new Date().toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="border-2 border-slate-900 rounded-3xl overflow-hidden bg-white">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="bg-slate-100 border-b-2 border-slate-900 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                          <tr>
                            <th className="px-5 py-3">Student Name</th>
                            <th className="px-5 py-3">Student ID</th>
                            <th className="px-5 py-3">Cohort Grade Level</th>
                            <th className="px-5 py-3 text-center">
                              Score Percentage
                            </th>
                            <th className="px-5 py-3 text-right">
                              Letter Grade
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 font-semibold font-mono">
                          {studentsForView.map((s) => {
                            const avg = calculateStudentAverage(s.id);
                            const ltr = getLetterGrade(avg);
                            return (
                              <tr key={s.id} className="hover:bg-slate-50/50">
                                <td className="px-5 py-4 font-bold text-slate-950 font-sans text-xs">
                                  {s.name}
                                </td>
                                <td className="px-5 py-4 text-indigo-600 font-bold text-xs">
                                  {s.id.toUpperCase()}
                                </td>
                                <td className="px-5 py-4 text-slate-500 text-xs">
                                  {s.gradeLevel || "Grade 1"}
                                </td>
                                <td className="px-5 py-4 text-center text-sm font-bold">
                                  {avg}%
                                </td>
                                <td
                                  className={`px-5 py-4 text-right font-black text-sm ${avg >= 85 ? "text-emerald-600" : "text-slate-900"}`}
                                >
                                  {ltr}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Principal block */}
                    <div className="pt-8 border-t border-slate-200 flex justify-between items-end">
                      <div className="text-xs text-slate-400 font-semibold">
                        Academic Ledger verification: {currentUser.name}
                      </div>
                      <div className="space-y-1 text-center font-mono text-[10px] text-slate-850 shrink-0 w-40">
                        <div className="border-b border-slate-900 h-6"></div>
                        <p className="font-bold">{currentUser.name}</p>
                        <p className="text-[8px] text-slate-400 uppercase font-semibold leading-none mt-0.5">
                          Verified Registrar Seal
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })()}

            {/* 4D. COMPLETE TUITION BILLING LEDGER */}
            {printDoc.type === "billing-ledger" &&
              (() => {
                const billedTotal = students.reduce(
                  (sum, s) => sum + (s.totalFees ?? 0),
                  0,
                );
                const collectedTotal = students.reduce(
                  (sum, s) => sum + (s.paidFees ?? 0),
                  0,
                );
                const arrearsTotal = Math.max(0, billedTotal - collectedTotal);

                return (
                  <div className="space-y-8">
                    {/* Decorative Letterhead */}
                    <div className="flex justify-between items-start border-b-4 border-slate-900 pb-6">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="w-10 h-10 rounded-lg bg-indigo-600 border-2 border-slate-900 flex items-center justify-center font-black text-white text-xl font-mono">
                            $
                          </span>
                          <h2 className="text-2xl font-black tracking-tighter text-slate-900">
                            MwanaLearn TUITION BILLING LEDGER
                          </h2>
                        </div>
                        <p className="text-xs text-slate-400 font-bold font-mono uppercase tracking-wider font-semibold">
                          Gross School Accounts Receivable & Outstanding Arrears
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="bg-slate-100 text-slate-900 text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded-md border border-slate-300 block">
                          Accounts Department Copy
                        </span>
                        <p className="text-[10px] text-slate-400 font-mono tracking-tight mt-1">
                          Audit Date: {new Date().toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    {/* Summary aggregate info */}
                    <div className="grid grid-cols-3 gap-4 border-2 border-slate-900 p-5 rounded-2xl bg-slate-50 font-mono text-center">
                      <div>
                        <span className="text-[8px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                          Total Tuition Invoiced
                        </span>
                        <p className="text-xl font-black text-slate-950">
                          ${billedTotal.toLocaleString()}.00
                        </p>
                      </div>
                      <div className="border-l border-slate-205">
                        <span className="text-[8px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                          Total Payments Credited
                        </span>
                        <p className="text-xl font-black text-emerald-600">
                          ${collectedTotal.toLocaleString()}.00
                        </p>
                      </div>
                      <div className="border-l border-slate-200">
                        <span className="text-[8px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                          Outstanding Balance
                        </span>
                        <p className="text-xl font-black text-rose-600">
                          ${arrearsTotal.toLocaleString()}.00
                        </p>
                      </div>
                    </div>

                    {/* Table collection */}
                    <div className="border-2 border-slate-900 rounded-3xl overflow-hidden bg-white">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="bg-slate-100 border-b-2 border-slate-900 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                          <tr>
                            <th className="px-5 py-3">
                              Student / Primary Sponsor
                            </th>
                            <th className="px-5 py-3">MwanaLearn ID</th>
                            <th className="px-5 py-3 text-right">
                              Billed Invoice
                            </th>
                            <th className="px-5 py-3 text-right">
                              Credit Posted
                            </th>
                            <th className="px-5 py-3 text-right">
                              Outstanding Arrears
                            </th>
                            <th className="px-5 py-3 text-center">
                              Settlement Status
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 font-semibold font-mono">
                          {studentsForView.map((s) => {
                            const total = s.totalFees ?? 0;
                            const paid = s.paidFees ?? 0;
                            const arrears = Math.max(0, total - paid);
                            return (
                              <tr key={s.id} className="hover:bg-slate-50/50">
                                <td className="px-5 py-4">
                                  <p className="font-bold text-slate-900 font-sans text-xs">
                                    {s.name}
                                  </p>
                                  <span className="text-[9px] text-slate-400 font-semibold font-sans">
                                    Parent: {s.parentName}
                                  </span>
                                </td>
                                <td className="px-5 py-4 text-xs font-bold font-mono">
                                  {s.id.toUpperCase()}
                                </td>
                                <td className="px-5 py-4 text-right text-xs text-slate-850 font-bold">
                                  ${total.toLocaleString()}
                                </td>
                                <td className="px-5 py-4 text-right text-xs text-emerald-600 font-bold">
                                  ${paid.toLocaleString()}
                                </td>
                                <td
                                  className={`px-5 py-4 text-right text-xs font-black ${arrears > 0 ? "text-rose-600" : "text-slate-400"}`}
                                >
                                  ${arrears.toLocaleString()}
                                </td>
                                <td className="px-5 py-4 text-center">
                                  {arrears <= 0 ? (
                                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-200 rounded text-[8px] font-black font-mono">
                                      Paid
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 bg-amber-100 text-amber-800 border border-amber-200 rounded text-[8px] font-black font-mono">
                                      Arrears
                                    </span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Bottom stamp */}
                    <div className="pt-8 border-t border-slate-200 flex justify-between items-end">
                      <div className="text-xs text-slate-400 font-semibold">
                        Accounts Ledger auditing: {currentUser.name}
                      </div>
                      <div className="space-y-1 text-center font-mono text-[10px] text-slate-850 shrink-0 w-42">
                        <div className="border-b border-slate-900 h-6"></div>
                        <p className="font-bold">{currentUser.name}</p>
                        <p className="text-[8px] text-slate-400 uppercase font-semibold leading-none mt-0.5">
                          Authorizing Bursar Seal
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })()}
          </div>
        </div>
      )}

      {/* ── Leave Request Modal ────────────────────────────────────────────── */}
      {leaveRequestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white border-2 border-slate-900 rounded-3xl shadow-[8px_8px_0px_#0f172a] w-full max-w-md">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-amber-500" /> Leave Request
                </h3>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">
                  {accounts.find((a) => a.id === leaveRequestModal.employeeId)
                    ?.name ?? leaveRequestModal.employeeId}
                </p>
              </div>
              <button
                onClick={() => setLeaveRequestModal(null)}
                className="p-2 hover:bg-slate-100 rounded-xl transition-colors"
              >
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">
                  Leave Type
                </label>
                <select
                  value={leaveRequestModal.type}
                  onChange={(e) =>
                    setLeaveRequestModal({
                      ...leaveRequestModal,
                      type: e.target.value as LeaveType,
                    })
                  }
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-indigo-400"
                >
                  {(
                    [
                      "Vacation",
                      "Sick",
                      "Personal",
                      "Professional Development",
                    ] as LeaveType[]
                  ).map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={leaveRequestModal.startDate}
                    onChange={(e) =>
                      setLeaveRequestModal({
                        ...leaveRequestModal,
                        startDate: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-semibold focus:outline-none focus:border-indigo-400"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={leaveRequestModal.endDate}
                    min={leaveRequestModal.startDate}
                    onChange={(e) =>
                      setLeaveRequestModal({
                        ...leaveRequestModal,
                        endDate: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-semibold focus:outline-none focus:border-indigo-400"
                  />
                </div>
              </div>
              {leaveRequestModal.startDate &&
                leaveRequestModal.endDate &&
                leaveRequestModal.endDate >= leaveRequestModal.startDate && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2 flex items-center justify-between">
                    <span className="text-xs font-black text-amber-800">
                      Duration
                    </span>
                    <span className="text-sm font-black text-amber-900">
                      {Math.ceil(
                        (new Date(leaveRequestModal.endDate).getTime() -
                          new Date(leaveRequestModal.startDate).getTime()) /
                          86400000,
                      ) + 1}{" "}
                      day(s)
                    </span>
                  </div>
                )}
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">
                  Reason
                </label>
                <textarea
                  value={leaveRequestModal.reason}
                  onChange={(e) =>
                    setLeaveRequestModal({
                      ...leaveRequestModal,
                      reason: e.target.value,
                    })
                  }
                  rows={3}
                  placeholder="Briefly describe the reason for leave…"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold resize-none focus:outline-none focus:border-indigo-400"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setLeaveRequestModal(null)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-black uppercase tracking-widest transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmitLeaveRequest}
                  disabled={
                    !leaveRequestModal.startDate ||
                    !leaveRequestModal.endDate ||
                    !leaveRequestModal.reason.trim()
                  }
                  className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white rounded-xl text-xs font-black uppercase tracking-widest border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] transition-all flex items-center justify-center gap-2"
                >
                  <Check className="w-3.5 h-3.5" /> Submit Request
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
