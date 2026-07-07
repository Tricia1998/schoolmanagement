import crypto from "crypto";
import express from "express";
import path from "path";
import net from "net";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { AppDataSource, initializeDatabase } from "./db";
import {
  Student,
  Assignment,
  Grade,
  Attendance,
  Communication,
  UserAccount,
  ECDItem,
  ExamResult,
  TimetablePeriod,
  LibraryBook,
  PastPaper,
  PracticeQuestion,
  LessonPlan,
  Notice,
  PayrollRecord,
  NotificationTemplate,
  NotificationLog,
  BiometricEnrollment as BiometricEnrollmentEntity,
  SchoolSettings,
  HostelAllocation,
  TransportRoute,
  StaffAttendance as StaffAttendanceEntity,
  Asset as AssetEntity,
  HomeworkItem as HomeworkItemEntity,
  PaymentRequest as PaymentRequestEntity,
  School as SchoolEntity,
} from "./src/entities";
import {
  INITIAL_STUDENTS,
  INITIAL_ASSIGNMENTS,
  INITIAL_GRADES,
  INITIAL_ATTENDANCE,
  INITIAL_COMMUNICATIONS,
  INITIAL_STAFF_ATTENDANCE,
  INITIAL_ASSETS,
} from "./src/data";

dotenv.config();

const app = express();
// Increase limit to 50MB to handle base64-encoded PDF uploads
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// ── School Identity ────────────────────────────────────────────────────────
// SCHOOL_ID can come from three places (in priority order):
//   1. X-School-ID request header  — used by the frontend after a school logs in
//   2. SCHOOL_ID env variable       — used for single-school / dev deployments
//   3. 'default'                    — fallback so the server always starts
//
// getSchoolId(req) is called by every scoped DB read/write.
const ENV_SCHOOL_ID = process.env.SCHOOL_ID || 'default';
const SCHOOL_NAME   = process.env.SCHOOL_NAME || 'MwanaLearn Platform';

function getSchoolId(req: any): string {
  return (req?.headers?.['x-school-id'] as string) || ENV_SCHOOL_ID;
}

// ── Memo update guard ──────────────────────────────────────────────────────
// Only update the shared in-memory stores when MySQL is NOT connected.
// When MySQL IS connected, all reads are scoped by schoolId via DB queries,
// so the shared memo stores must NOT be mutated — doing so would corrupt
// data isolation between schools.
function memoUpdate(fn: () => void): void {
  if (!dbReady()) fn();
}

// Tiny crypto helper — SHA-256 hash of a plain-text password
function hashPassword(plain: string): string {
  return crypto.createHash('sha256').update(plain).digest('hex');
}
function checkPassword(plain: string, hash: string): boolean {
  return hashPassword(plain) === hash;
}

const DEFAULT_PORT = 3000;
const PORT = parseInt(process.env.PORT || "3000", 10);

const checkPortAvailable = (port: number): Promise<boolean> => {
  return new Promise(resolve => {
    const server = net.createServer();
    server.once("error", () => {
      resolve(false);
    });
    server.once("listening", () => {
      server.close(() => resolve(true));
    });
    server.listen(port, "0.0.0.0");
  });
};

const getAvailablePort = async (start: number) => {
  let port = start;
  while (port < start + 10) {
    if (await checkPortAvailable(port)) return port;
    port += 1;
  }
  return start;
};

// ── Database connection state ──────────────────────────────────────────────
let isConnected = false;
let connErrorMsg = "";

// ── In-memory fallback store ───────────────────────────────────────────────
let memoStudents = [...INITIAL_STUDENTS];
let memoAssignments = [...INITIAL_ASSIGNMENTS];
let memoGrades = [...INITIAL_GRADES];
let memoAttendance = [...INITIAL_ATTENDANCE];
let memoCommunications = [...INITIAL_COMMUNICATIONS];

// Only the Super Admin account is seeded — all other accounts are created by admins
let memoAccounts: any[] = [
  {
    id: "acc_superadmin",
    name: "Super Admin",
    role: "Super Admin",
    initials: "SA",
    avatarColor: "bg-fuchsia-700 text-white ring-2 ring-fuchsia-300",
    email: "admin@admin.com",
  },
];

// ECD Items in-memory store
let memoECDItems: any[] = [];

// New module in-memory stores
let memoExamResults: any[] = [];
let memoTimetablePeriods: any[] = [];
let memoLibraryBooks: any[] = [];
let memoPastPapers: any[] = [];
let memoPracticeQuestions: any[] = [];
let memoLessonPlans: any[] = [];
let memoNotices: any[] = [];
let memoPayrollRecords: any[] = [];
let memoNotificationTemplates: any[] = [];
let memoNotificationLogs: any[] = [];
let memoBiometricEnrollments: any[] = [];
let memoHostelAllocations: any[] = [];
let memoTransportRoutes: any[] = [];
let memoStaffAttendance: any[] = [];
let memoAssets: any[] = [];
let memoHomework: any[] = [];
let memoPaymentRequests: any[] = [];

// ── Gemini AI ──────────────────────────────────────────────────────────────
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY || "MOCK_API_KEY",
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return aiClient;
}

// ── Initialize Database ────────────────────────────────────────────────────
// Only attempt once per server run. Re-attempt is triggered by /api/config-db.
let dbInitAttempted = false;

async function initDb(): Promise<void> {
  if (dbInitAttempted) return;
  dbInitAttempted = true;
  try {
    isConnected = await initializeDatabase();
    connErrorMsg = isConnected ? "" : "Connection failed";
    if (isConnected) {
      console.log("✅ MySQL connected — data will persist to XAMPP database.");
    } else {
      console.warn("⚠️ MySQL not connected — running on in-memory fallback.");
    }
  } catch (err: any) {
    isConnected = false;
    connErrorMsg = err.message;
    console.warn("⚠️ MySQL init error:", err.message);
  }
}

// Helper: is the DB actually ready to use?
function dbReady(): boolean {
  return isConnected && AppDataSource.isInitialized;
}

// ── API: DB status ─────────────────────────────────────────────────────────
app.get("/api/db-status", async (_req, res) => {
  await initDb();
  res.json({
    connected: isConnected,
    host: process.env.DB_HOST || "localhost",
    database: process.env.DB_NAME || "mwanalearn",
    error: connErrorMsg || null,
  });
});

// ── API: Configure DB ──────────────────────────────────────────────────────
app.post("/api/config-db", async (req, res) => {
  try {
    const { host, port, user, password, database } = req.body;
    if (host) process.env.DB_HOST = host;
    if (port) process.env.DB_PORT = String(port);
    if (user) process.env.DB_USER = user;
    if (password !== undefined) process.env.DB_PASS = password;
    if (database) process.env.DB_NAME = database;

    // Destroy existing connection and reconnect with new config
    if (AppDataSource.isInitialized) await AppDataSource.destroy();
    isConnected = false;
    dbInitAttempted = false;
    await initDb();

    res.json({
      success: isConnected,
      connected: isConnected,
      host: process.env.DB_HOST,
      database: process.env.DB_NAME,
      error: isConnected ? null : connErrorMsg,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── API: Load all ──────────────────────────────────────────────────────────
app.get("/api/load-all", async (req, res) => {
  await initDb();

  let students = memoStudents;
  let assignments = memoAssignments;
  let grades = memoGrades;
  let attendance = memoAttendance;
  let communications = memoCommunications;
  let accounts = memoAccounts;
  let ecdItems = memoECDItems;
  let paymentRequests = memoPaymentRequests;

  if (dbReady()) {
    try {
      const dbStudents = await AppDataSource.getRepository(Student).find({ where: { schoolId: getSchoolId(req) } });
      const dbAssignments =
        await AppDataSource.getRepository(Assignment).find({ where: { schoolId: getSchoolId(req) } });
      const dbGrades = await AppDataSource.getRepository(Grade).find({ where: { schoolId: getSchoolId(req) } });
      const dbAttendance = await AppDataSource.getRepository(Attendance).find({ where: { schoolId: getSchoolId(req) } });
      const dbCommunications =
        await AppDataSource.getRepository(Communication).find({ where: { schoolId: getSchoolId(req) } });
      const dbAccounts = await AppDataSource.getRepository(UserAccount).find({ where: { schoolId: getSchoolId(req) } });
      const dbECDItems = await AppDataSource.getRepository(ECDItem).find({ where: { schoolId: getSchoolId(req) } });
      const sid = getSchoolId(req);
      const [dbPaymentRequestsRaw] = await AppDataSource.query(
        `SELECT * FROM payment_requests WHERE schoolId = ? OR schoolId = 'default'`, [sid]
      );
      // Deduplicate by id — school-scoped record wins over 'default'
      const prById = new Map<string, any>();
      for (const p of (Array.isArray(dbPaymentRequestsRaw) ? dbPaymentRequestsRaw : [dbPaymentRequestsRaw].filter(Boolean))) {
        const ex = prById.get(p.id);
        if (!ex || ex.schoolId === 'default') prById.set(p.id, p);
      }
      const dbPaymentRequests = Array.from(prById.values());

      // Always use DB data when connected — even if empty
      students = dbStudents.map((s) => ({
        id: s.id,
        name: s.name,
        gradeLevel: s.gradeLevel,
        gender: s.gender,
        parentName: s.parentName || "",
        parentEmail: s.parentEmail || "",
        parentPhone: s.parentPhone || "",
        totalFees: Number(s.totalFees),
        paidFees: Number(s.paidFees),
        status: s.status as any,
        medicalConditions: s.medicalConditions || "",
        allergies: s.allergies || "",
        emergencyContact: s.emergencyContact || "",
      }));

      assignments = dbAssignments.map((a) => ({
        id: a.id,
        subject: a.subject as any,
        title: a.title,
        dueDate:
          a.duedate instanceof Date
            ? a.duedate.toISOString().slice(0, 10)
            : String(a.duedate),
        maxPoints: Number(a.maxpoints),
      }));

      grades = dbGrades.map((g) => ({
        studentId: g.studentId,
        assignmentId: g.assignmentId,
        score: Number(g.score),
      }));

      attendance = dbAttendance.map((a) => ({
        id: a.id,
        studentId: a.studentId,
        date:
          a.date instanceof Date
            ? a.date.toISOString().slice(0, 10)
            : String(a.date),
        status: a.status as any,
        notes: a.notes || "",
      }));

      communications = dbCommunications.map((c) => ({
        id: c.id,
        studentId: c.studentId,
        studentName: c.studentName || "",
        recipientName: c.recipientName || "",
        recipientEmail: c.recipientEmail || "",
        subject: c.subject || "",
        body: c.body || "",
        sentAt:
          c.sentat instanceof Date ? c.sentat.toISOString() : String(c.sentat),
        category: c.category as any,
        tone: c.tone as any,
      }));

      // Always include Super Admin even if DB accounts are empty
      const dbMapped = dbAccounts
        .map((a) => ({
          id: a.id,
          name: a.name,
          role: a.role as any,
          initials: a.initials || "",
          avatarColor: a.avatarColor || "",
          email: a.email,
          linkedStudentId: a.linkedStudentId,
          subjectArea: a.subjectArea,
          employeeProfile: a.employeeProfile
            ? JSON.parse(a.employeeProfile)
            : undefined,
          // Subscription fields — must be forwarded so expiry checks work client-side
          accountType: (a as any).accountType || undefined,
          subscriptionPlan: (a as any).subscriptionPlan || undefined,
          subscriptionExpiry: (a as any).subscriptionExpiry
            ? (a as any).subscriptionExpiry instanceof Date
              ? (a as any).subscriptionExpiry.toISOString().slice(0, 10)
              : String((a as any).subscriptionExpiry).slice(0, 10)
            : undefined,
          registeredAt:
            (a as any).registeredAt !== undefined &&
            (a as any).registeredAt !== null
              ? (a as any).registeredAt instanceof Date
                ? (a as any).registeredAt.toISOString()
                : String((a as any).registeredAt)
              : undefined,
        }))
        .map((account: any) => {
          return account;
        });
      paymentRequests = dbPaymentRequests.map((p: any) => ({
        id: p.id,
        studentId:       p.studentId       || p.studentid,
        submittedBy:     p.submittedBy     || p.submittedby,
        submittedByName: p.submittedByName || p.submittedbyname,
        amount:          Number(p.amount),
        receiptFileName: p.receiptFileName || p.receiptfilename || undefined,
        receiptMimeType: p.receiptMimeType || p.receiptmimetype || undefined,
        // Omit receiptDataUrl from load-all — fetched on-demand via /api/payment-requests/:id/receipt
        receiptDataUrl: undefined,
        note:            p.note     || undefined,
        status:          p.status   as any,
        submittedAt:     p.submittedAt instanceof Date ? p.submittedAt.toISOString()
                         : p.submittedat ? String(p.submittedat) : String(p.submittedAt),
        reviewedAt:      (p.reviewedAt || p.reviewedat)
                         ? ((p.reviewedAt || p.reviewedat) instanceof Date
                           ? (p.reviewedAt || p.reviewedat).toISOString()
                           : String(p.reviewedAt || p.reviewedat))
                         : undefined,
        reviewedBy:      p.reviewedBy   || p.reviewedby   || undefined,
        reviewNote:      p.reviewNote   || p.reviewnote   || undefined,
      }));
      // Merge: DB accounts take priority; inject only the hardcoded Super Admin.
      // NEVER use memoAccounts here — it is shared across requests and would
      // leak accounts from one school's load-all into another school's response.
      const SUPER_ADMIN_SEED = {
        id: "acc_superadmin", name: "Super Admin", role: "Super Admin",
        initials: "SA", avatarColor: "bg-fuchsia-700 text-white ring-2 ring-fuchsia-300",
        email: "admin@admin.com",
      };
      const hasSuperAdmin = dbMapped.some((a) => a.id === "acc_superadmin");
      const merged = hasSuperAdmin ? dbMapped : [SUPER_ADMIN_SEED, ...dbMapped];
      // Deduplicate by ID — DB copy always wins (appears later)
      const seenIds = new Set<string>();
      accounts = [...merged]
        .reverse()
        .filter((a) => {
          if (seenIds.has(a.id)) return false;
          seenIds.add(a.id);
          return true;
        })
        .reverse();

      ecdItems = dbECDItems.map((e) => ({
        id: e.id,
        name: e.label,
        category: e.category,
        imageUrl: e.emoji,
        description: e.description,
        funFact: e.funFact || "",
      }));

      // ── New tables ───────────────────────────────────────────────────────
      const dbExamResults =
        await AppDataSource.getRepository(ExamResult).find({ where: { schoolId: getSchoolId(req) } });
      const dbTimetablePeriods =
        await AppDataSource.getRepository(TimetablePeriod).find({ where: { schoolId: getSchoolId(req) } });
      const dbLibraryBooks =
        await AppDataSource.getRepository(LibraryBook).find({ where: { schoolId: getSchoolId(req) } });
      const dbPastPapers = await AppDataSource.getRepository(PastPaper).find({ where: { schoolId: getSchoolId(req) } });
      const dbPracticeQuestions =
        await AppDataSource.getRepository(PracticeQuestion).find({ where: { schoolId: getSchoolId(req) } });
      const dbLessonPlans =
        await AppDataSource.getRepository(LessonPlan).find({ where: { schoolId: getSchoolId(req) } });
      const dbNotices = await AppDataSource.getRepository(Notice).find({ where: { schoolId: getSchoolId(req) } });
      const dbPayrollRecords =
        await AppDataSource.getRepository(PayrollRecord).find({ where: { schoolId: getSchoolId(req) } });
      const dbNotifTemplates =
        await AppDataSource.getRepository(NotificationTemplate).find({ where: { schoolId: getSchoolId(req) } });
      const dbNotifLogs =
        await AppDataSource.getRepository(NotificationLog).find({ where: { schoolId: getSchoolId(req) } });

      memoExamResults = dbExamResults.map((r) => ({
        id: r.id,
        studentId: r.studentId,
        term: r.term,
        year: r.year,
        examType: r.examType,
        subject: r.subject,
        score: Number(r.score),
        maxScore: Number(r.maxScore),
        grade: r.grade,
        points: r.points,
        remarks: r.remarks || "",
        teacherName: r.teacherName || "",
      }));

      memoTimetablePeriods = dbTimetablePeriods.map((p) => ({
        id: p.id,
        day: p.day,
        period: p.period,
        subject: p.subject,
        teacher: p.teacher,
        room: p.room,
        startTime: p.startTime,
        endTime: p.endTime,
        gradeLevel: p.gradeLevel,
      }));

      memoLibraryBooks = dbLibraryBooks.map((b) => ({
        id: b.id,
        title: b.title,
        author: b.author,
        isbn: b.isbn || "",
        category: b.category,
        copies: b.copies,
        available: b.available,
        borrowerId: b.borrowerId || "",
        borrowerName: b.borrowerName || "",
        borrowDate: b.borrowDate
          ? b.borrowDate instanceof Date
            ? b.borrowDate.toISOString().slice(0, 10)
            : String(b.borrowDate)
          : "",
        dueDate: b.dueDate
          ? b.dueDate instanceof Date
            ? b.dueDate.toISOString().slice(0, 10)
            : String(b.dueDate)
          : "",
      }));

      memoPastPapers = dbPastPapers.map((p) => ({
        id: p.id,
        title: p.title,
        subject: p.subject,
        examType: p.examType,
        year: p.year,
        term: p.term || "",
        class: p.gradeClass || "",
        fileUrl: p.fileUrl || "",
        fileSize: Number(p.fileSize) || 0,
        uploadedBy: p.uploadedBy || "",
        uploadedAt:
          p.uploadedAt instanceof Date
            ? p.uploadedAt.toISOString().slice(0, 10)
            : String(p.uploadedAt),
        downloads: p.downloads,
      }));

      memoPracticeQuestions = dbPracticeQuestions.map((q) => ({
        id: q.id,
        subject: q.subject,
        topic: q.topic,
        difficulty: q.difficulty,
        question: q.question,
        options:
          typeof q.options === "string" ? JSON.parse(q.options) : q.options,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation || "",
        createdBy: q.createdBy || "",
        createdAt:
          q.createdAt instanceof Date
            ? q.createdAt.toISOString()
            : String(q.createdAt),
      }));

      memoLessonPlans = dbLessonPlans.map((l) => ({
        id: l.id,
        subject: l.subject,
        topic: l.topic,
        gradeLevel: l.gradeLevel,
        objectives: l.objectives,
        materials: l.materials || "",
        activities: l.activities,
        assessment: l.assessment || "",
        duration: l.duration,
        createdBy: l.createdBy || "",
        createdAt:
          l.createdAt instanceof Date
            ? l.createdAt.toISOString()
            : String(l.createdAt),
      }));

      memoNotices = dbNotices.map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        category: n.category,
        targetAudience: n.targetAudience,
        targetGrade: n.targetGrade || "",
        startDate:
          n.startDate instanceof Date
            ? n.startDate.toISOString().slice(0, 10)
            : String(n.startDate),
        endDate:
          n.endDate instanceof Date
            ? n.endDate.toISOString().slice(0, 10)
            : String(n.endDate),
        priority: n.priority || "Normal",
        pinned: n.pinned === 1,
        createdBy: n.createdBy || "",
        createdAt:
          n.createdAt instanceof Date
            ? n.createdAt.toISOString()
            : String(n.createdAt),
      }));

      memoPayrollRecords = dbPayrollRecords.map((p) => ({
        id: p.id,
        employeeId: p.employeeId,
        employeeName: p.employeeName,
        period: p.period,
        amount: Number(p.amount),
        paymentDate:
          p.paymentDate instanceof Date
            ? p.paymentDate.toISOString().slice(0, 10)
            : String(p.paymentDate),
        status: p.status,
        method: p.method || "",
        notes: p.notes || "",
      }));

      memoNotificationTemplates = dbNotifTemplates.map((t) => ({
        id: t.id,
        name: t.name,
        type: t.type,
        subject: t.subject || "",
        message: t.message,
        targetAudience: t.targetAudience,
      }));

      memoNotificationLogs = dbNotifLogs.map((l) => ({
        id: l.id,
        templateId: l.templateId,
        templateName: l.templateName,
        recipient: l.recipient,
        channel: l.channel,
        sentAt:
          l.sentAt instanceof Date ? l.sentAt.toISOString() : String(l.sentAt),
        status: l.status,
        error: l.error || "",
      }));

      // Load biometric enrollments — include legacy 'default' records for backwards compatibility
      const bSchoolId = getSchoolId(req);
      const dbBiometricEnrollments = bSchoolId !== 'default'
        ? await AppDataSource.getRepository(BiometricEnrollmentEntity)
            .createQueryBuilder('e')
            .where('e.schoolId = :sid OR e.schoolId = :def', { sid: bSchoolId, def: 'default' })
            .getMany()
        : await AppDataSource.getRepository(BiometricEnrollmentEntity)
            .find({ where: { schoolId: 'default' } });

      // Deduplicate by personId — prefer school-scoped over 'default'
      const bioByPerson = new Map<string, typeof dbBiometricEnrollments[0]>();
      for (const e of dbBiometricEnrollments) {
        const ex = bioByPerson.get(e.personId);
        if (!ex || ex.schoolId === 'default') bioByPerson.set(e.personId, e);
      }

      memoBiometricEnrollments = Array.from(bioByPerson.values()).map((e) => ({
        personId: e.personId,
        personName: e.personName,
        personType: e.personType,
        gradeOrDepartment: e.gradeOrDepartment || "",
        enrolledModes: JSON.parse(e.enrolledModes || "[]"),
        enrolledAt: e.enrolledAt || "",
        enrolledBy: e.enrolledBy || "",
        active: e.active === 1,
        notes: e.notes || "",
        facePhoto: e.facePhoto || undefined,
        faceDescriptor: e.faceDescriptor
          ? JSON.parse(e.faceDescriptor)
          : undefined,
      }));

      // Load hostel allocations
      const dbHostel =
        await AppDataSource.getRepository(HostelAllocation).find({ where: { schoolId: getSchoolId(req) } });
      memoHostelAllocations = dbHostel.map((h) => ({
        id: h.id,
        studentId: h.studentId,
        studentName: h.studentName,
        hostelName: h.hostelName,
        roomNumber: h.roomNumber,
        bedSlot: h.bedSlot || "",
        term: h.term,
        year: h.year,
        fee: Number(h.fee),
        status: h.status,
        notes: h.notes || "",
        allocatedAt:
          h.allocatedAt instanceof Date
            ? h.allocatedAt.toISOString().slice(0, 10)
            : String(h.allocatedAt),
        allocatedBy: h.allocatedBy || "",
      }));

      // Load transport routes
      const dbTransport =
        await AppDataSource.getRepository(TransportRoute).find({ where: { schoolId: getSchoolId(req) } });
      memoTransportRoutes = dbTransport.map((r) => ({
        id: r.id,
        routeName: r.routeName,
        driverName: r.driverName || "",
        vehicleReg: r.vehicleReg || "",
        capacity: r.capacity,
        morningTime: r.morningTime || "",
        afternoonTime: r.afternoonTime || "",
        termFee: Number(r.termFee),
        status: r.status,
        stops: r.stops ? JSON.parse(r.stops) : [],
        studentIds: r.studentIds ? JSON.parse(r.studentIds) : [],
        notes: r.notes || "",
        createdAt:
          r.createdAt instanceof Date
            ? r.createdAt.toISOString().slice(0, 10)
            : String(r.createdAt),
      }));

      // Load staff attendance
      const dbStaffAttendance = await AppDataSource.getRepository(
        StaffAttendanceEntity,
      ).find({ where: { schoolId: getSchoolId(req) } });
      memoStaffAttendance = dbStaffAttendance.map((a: any) => ({
        id: String(a.id),
        employeeId: a.employeeId,
        date:
          a.date instanceof Date
            ? a.date.toISOString().slice(0, 10)
            : String(a.date),
        status: a.status,
        notes: a.notes || "",
        createdAt:
          a.createdAt instanceof Date
            ? a.createdAt.toISOString()
            : String(a.createdAt),
      }));

      // Load assets
      const dbAssets = await AppDataSource.getRepository(AssetEntity).find({ where: { schoolId: getSchoolId(req) } });
      memoAssets = dbAssets.map((a: any) => ({
        id: String(a.id),
        name: a.name,
        category: a.category,
        serialNumber: a.serialNumber || "",
        purchaseDate:
          a.purchaseDate instanceof Date
            ? a.purchaseDate.toISOString().slice(0, 10)
            : String(a.purchaseDate),
        purchasePrice: Number(a.purchasePrice),
        currentValue: Number(a.currentValue),
        status: a.status,
        location: a.location,
        assignedTo: a.assignedTo || "",
        notes: a.notes || "",
        createdAt:
          a.createdAt instanceof Date
            ? a.createdAt.toISOString()
            : String(a.createdAt),
      }));

      // NOTE: We do NOT sync the global memo stores with per-school DB data.
      // The memo stores are shared across ALL schools and syncing them here
      // would cause data from one school to overwrite another's in-memory state.
      // When MySQL is connected, all reads go to DB (scoped by schoolId).
      // The memo stores are only used as fallback when MySQL is offline.

      // Load homework library
      const dbHomework = await AppDataSource.getRepository(
        HomeworkItemEntity,
      ).find({ order: { createdAt: "DESC" } });
      memoHomework = dbHomework.map((h: any) => ({
        id: h.id,
        title: h.title,
        description: h.description || "",
        subject: h.subject,
        gradeLevel: h.gradeLevel,
        teacherId: h.teacherId,
        teacherName: h.teacherName,
        dueDate:
          h.dueDate instanceof Date
            ? h.dueDate.toISOString().slice(0, 10)
            : String(h.dueDate),
        fileUrl: h.fileUrl || null,
        fileType: h.fileType || null,
        fileName: h.fileName || null,
        createdAt:
          h.createdAt instanceof Date
            ? h.createdAt.toISOString()
            : String(h.createdAt),
      }));
    } catch (dbErr: any) {
      console.error("❌ load-all DB query error:", dbErr.message);
    }
  }

  res.json({
    connected: isConnected,
    host: process.env.DB_HOST || "localhost",
    database: process.env.DB_NAME || "mwanalearn",
    schoolId: getSchoolId(req),
    students,
    assignments,
    grades,
    attendance,
    communications,
    accounts,
    ecdItems,
    examResults: memoExamResults,
    timetablePeriods: memoTimetablePeriods,
    libraryBooks: memoLibraryBooks,
    pastPapers: memoPastPapers,
    practiceQuestions: memoPracticeQuestions,
    lessonPlans: memoLessonPlans,
    notices: memoNotices,
    payrollRecords: memoPayrollRecords,
    notificationTemplates: memoNotificationTemplates,
    notificationLogs: memoNotificationLogs,
    biometricEnrollments: memoBiometricEnrollments,
    hostelAllocations: memoHostelAllocations,
    transportRoutes: memoTransportRoutes,
    staffAttendance: memoStaffAttendance,
    paymentRequests: paymentRequests,
    assets: memoAssets,
    homework: memoHomework,
  });
});

// ── API: Students ──────────────────────────────────────────────────────────
app.post("/api/students", async (req, res) => {
  const s = req.body;
  const totalFees = s.totalFees !== undefined ? Number(s.totalFees) : 0;
  const paidFees = s.paidFees !== undefined ? Number(s.paidFees) : 0;
  const item = { ...s, totalFees, paidFees };

  memoUpdate(() => { memoStudents = memoStudents.filter((x: any) => x.id !== s.id); memoStudents.push(item); });

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(Student).save({
        schoolId: getSchoolId(req),
        id: s.id,
        name: s.name,
        gradeLevel: s.gradeLevel,
        gender: s.gender,
        parentName: s.parentName || null,
        parentEmail: s.parentEmail || null,
        parentPhone: s.parentPhone || null,
        totalFees,
        paidFees,
        status: s.status || "Active",
        medicalConditions: s.medicalConditions || null,
        allergies: s.allergies || null,
        emergencyContact: s.emergencyContact || null,
      });
      console.log(`✅ Student saved to MySQL: ${s.name}`);
    } catch (e: any) {
      console.error("❌ Student save error:", e.message);
    }
  }
  res.json({ success: true, item });
});

app.delete("/api/students/:id", async (req, res) => {
  const { id } = req.params;
  memoUpdate(() => { memoStudents = memoStudents.filter((x: any) => x.id !== id); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(Student).delete({ id });
      console.log(`✅ Student deleted from MySQL: ${id}`);
    } catch (e: any) {
      console.error("❌ Student delete error:", e.message);
    }
  }
  res.json({ success: true });
});

// ── API: Face enrollments ─────────────────────────────────────────────────
app.get('/api/face-enrollments', async (req, res) => {
  await initDb();

  if (dbReady()) {
    try {
      const schoolId = getSchoolId(req);
      // Return enrollments for this school PLUS any legacy 'default' records
      // that haven't been migrated yet (backwards compatibility).
      const repo = AppDataSource.getRepository(BiometricEnrollmentEntity);
      const rows = schoolId !== 'default'
        ? await repo.createQueryBuilder('e')
            .where('e.schoolId = :schoolId OR e.schoolId = :def', { schoolId, def: 'default' })
            .getMany()
        : await repo.find({ where: { schoolId: 'default' } });

      const mapped = rows.map((e) => ({
        id: e.id,
        personId: e.personId,
        personName: e.personName,
        personType: e.personType,
        gradeOrDepartment: e.gradeOrDepartment || '',
        enrolledModes: e.enrolledModes ? JSON.parse(e.enrolledModes) : [],
        enrolledAt: e.enrolledAt || '',
        enrolledBy: e.enrolledBy || '',
        active: e.active === 1,
        notes: e.notes || '',
        facePhoto: e.facePhoto || undefined,
        faceDescriptor: e.faceDescriptor ? JSON.parse(e.faceDescriptor) : undefined,
      }));
      // Deduplicate by personId — prefer the school-scoped record over 'default'
      const seen = new Map<string, typeof mapped[0]>();
      for (const item of mapped) {
        const existing = seen.get(item.personId);
        // Prefer the non-default scoped record
        if (!existing || (existing as any).schoolId === 'default') {
          seen.set(item.personId, item);
        }
      }
      const deduped = Array.from(seen.values());
      memoBiometricEnrollments = deduped as any[];
      return res.json(deduped);
    } catch (e: any) {
      console.error('❌ face-enrollments fetch error:', e.message);
    }
  }

  return res.json(memoBiometricEnrollments);
});

// Helper: validate incoming enrollment payloads
function validateEnrollmentPayload(body: any) {
  const errors: string[] = [];
  if (!body) {
    errors.push('Empty payload');
    return { ok: false, errors };
  }
  const personId = body.studentId || body.personId;
  if (!personId || typeof personId !== 'string') errors.push('studentId is required string');
  const personName = body.studentName || body.personName;
  if (!personName || typeof personName !== 'string') errors.push('studentName is required string');
  const faceDescriptor = body.faceDescriptor;
  if (faceDescriptor !== null && faceDescriptor !== undefined) {
    if (!Array.isArray(faceDescriptor)) errors.push('faceDescriptor must be an array');
    else if (faceDescriptor.length !== 128) errors.push('faceDescriptor must be length 128');
    else if (!faceDescriptor.every((n: any) => typeof n === 'number')) errors.push('faceDescriptor must be numbers');
  }
  const facePhoto = body.facePhoto;
  if (facePhoto !== null && facePhoto !== undefined) {
    if (typeof facePhoto !== 'string' || (!facePhoto.startsWith('data:image') && facePhoto.length < 100)) {
      errors.push('facePhoto must be a base64 data URL or a non-empty string');
    }
    // crude size check (50MB limit already enforced by express.json)
    if (typeof facePhoto === 'string' && facePhoto.length > 50 * 1024 * 1024) {
      errors.push('facePhoto too large');
    }
  }

  return { ok: errors.length === 0, errors, personId, personName, faceDescriptor, facePhoto };
}

app.post('/api/face-enrollments', async (req, res) => {
  await initDb();
  const body = req.body || {};
  const v = validateEnrollmentPayload(body);
  if (!v.ok) {
    console.warn('Invalid enrollment payload:', v.errors);
    return res.status(400).json({ success: false, errors: v.errors });
  }

  const schoolId = getSchoolId(req);
  const personId = v.personId as string;
  const personName = (body.studentName || body.personName) as string;
  const gradeOrDepartment = body.grade || body.gradeOrDepartment || '';
  const facePhoto = v.facePhoto || null;
  const faceDescriptor = v.faceDescriptor || null;
  const enrolledAt = body.enrolledAt || new Date().toISOString();
  const enrolledBy = body.enrolledBy || 'System';

  // Upsert behavior: update existing enrollment for same personId + schoolId
  const existingIndex = memoBiometricEnrollments.findIndex((e: any) => e.personId === personId && e.schoolId === schoolId);
  const id = existingIndex >= 0 ? memoBiometricEnrollments[existingIndex].id : `bio-${personId}-${Date.now()}`;

  const item = {
    id,
    schoolId,
    personId,
    personName,
    personType: 'student',
    gradeOrDepartment,
    enrolledModes: ['face'],
    enrolledAt,
    enrolledBy,
    active: true,
    notes: '',
    facePhoto,
    faceDescriptor,
  };

  if (existingIndex >= 0) memoBiometricEnrollments[existingIndex] = item as any;
  else memoBiometricEnrollments.push(item as any);

  if (dbReady()) {
    try {
      const repo = AppDataSource.getRepository(BiometricEnrollmentEntity);
      const found = await repo.findOne({ where: { personId, schoolId } });
      if (found) {
        found.personName = personName;
        found.gradeOrDepartment = gradeOrDepartment;
        found.enrolledModes = JSON.stringify(['face']);
        found.enrolledAt = enrolledAt;
        found.enrolledBy = enrolledBy;
        found.facePhoto = facePhoto || null;
        found.faceDescriptor = faceDescriptor ? JSON.stringify(faceDescriptor) : null;
        await repo.save(found);
        console.log(`✅ Biometric enrollment updated: ${personName} (${personId}) school=${schoolId}`);
      } else {
        await repo.save({
          id,
          schoolId,
          personId,
          personName,
          personType: 'student',
          gradeOrDepartment,
          enrolledModes: JSON.stringify(['face']),
          enrolledAt,
          enrolledBy,
          active: 1,
          notes: '',
          facePhoto: facePhoto || null,
          faceDescriptor: faceDescriptor ? JSON.stringify(faceDescriptor) : null,
        });
        console.log(`✅ Biometric enrollment saved: ${personName} (${personId}) school=${schoolId}`);
      }
    } catch (e: any) {
      console.error('❌ Biometric enrollment save error:', e.message);
    }
  }

  return res.json({ success: true, item });
});

// Get single enrollment by personId
app.get('/api/face-enrollments/:personId', async (req, res) => {
  await initDb();
  const { personId } = req.params;
  if (!personId) return res.status(400).json({ success: false, error: 'personId required' });

  if (dbReady()) {
    try {
      const repo = AppDataSource.getRepository(BiometricEnrollmentEntity);
      const found = await repo.findOne({ where: { personId } });
      if (found) {
        const mapped = {
          id: found.id,
          personId: found.personId,
          personName: found.personName,
          personType: found.personType,
          gradeOrDepartment: found.gradeOrDepartment || '',
          enrolledModes: found.enrolledModes ? JSON.parse(found.enrolledModes) : [],
          enrolledAt: found.enrolledAt || '',
          enrolledBy: found.enrolledBy || '',
          active: found.active === 1,
          notes: found.notes || '',
          facePhoto: found.facePhoto || undefined,
          faceDescriptor: found.faceDescriptor ? JSON.parse(found.faceDescriptor) : undefined,
        };
        return res.json(mapped);
      }
    } catch (e: any) {
      console.error('❌ face-enrollments fetch single error:', e.message);
    }
  }

  const local = memoBiometricEnrollments.find((e: any) => e.personId === personId);
  if (!local) return res.status(404).json({ success: false, error: 'not found' });
  return res.json(local);
});

// Update enrollment by id
app.put('/api/face-enrollments/:id', async (req, res) => {
  await initDb();
  const { id } = req.params;
  const body = req.body || {};
  if (!id) return res.status(400).json({ success: false, error: 'id required' });

  const v = validateEnrollmentPayload({ ...body, personId: body.studentId || body.personId || undefined, studentName: body.studentName || body.personName });
  if (!v.ok) return res.status(400).json({ success: false, errors: v.errors });

  const repo = dbReady() ? AppDataSource.getRepository(BiometricEnrollmentEntity) : null;
  try {
    if (repo) {
      const found = await repo.findOne({ where: { id } });
      if (!found) return res.status(404).json({ success: false, error: 'not found' });
      found.personName = body.studentName || body.personName || found.personName;
      found.facePhoto = body.facePhoto || found.facePhoto;
      found.faceDescriptor = v.faceDescriptor ? JSON.stringify(v.faceDescriptor) : found.faceDescriptor;
      await repo.save(found);
      // sync cache
      memoUpdate(() => { memoBiometricEnrollments = memoBiometricEnrollments.map((e: any) => e.id === id ? { ...e, personName: found.personName, facePhoto: found.facePhoto, faceDescriptor: found.faceDescriptor ? JSON.parse(found.faceDescriptor) : e.faceDescriptor } : e); });
      return res.json({ success: true });
    }
  } catch (e: any) {
    console.error('❌ enrollment update error:', e.message);
  }

  // fallback: update in-memory
  const idx = memoBiometricEnrollments.findIndex((e: any) => e.id === id);
  if (idx < 0) return res.status(404).json({ success: false, error: 'not found' });
  memoBiometricEnrollments[idx] = { ...memoBiometricEnrollments[idx], ...body };
  return res.json({ success: true });
});

// Delete enrollment by id
app.delete('/api/face-enrollments/:id', async (req, res) => {
  await initDb();
  const { id } = req.params;
  const schoolId = getSchoolId(req);
  if (!id) return res.status(400).json({ success: false, error: 'id required' });

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(BiometricEnrollmentEntity).delete({ id, schoolId });
      console.log(`✅ Biometric enrollment deleted: ${id} (school=${schoolId})`);
    } catch (e: any) {
      console.error('❌ enrollment delete error:', e.message);
    }
  }
  memoUpdate(() => { memoBiometricEnrollments = memoBiometricEnrollments.filter((e: any) => !(e.id === id && e.schoolId === schoolId)); });
  return res.json({ success: true });
});

// ── API: Assignments ───────────────────────────────────────────────────────
app.post("/api/assignments", async (req, res) => {
  const a = req.body;
  memoUpdate(() => { memoAssignments = memoAssignments.filter((x: any) => x.id !== a.id); memoAssignments.push(a); });

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(Assignment).save({
        schoolId: getSchoolId(req),
        id: a.id,
        subject: a.subject,
        title: a.title,
        duedate: new Date(a.dueDate),
        maxpoints: Number(a.maxPoints),
      });
      console.log(`✅ Assignment saved to MySQL: ${a.title}`);
    } catch (e: any) {
      console.error("❌ Assignment save error:", e.message);
    }
  }
  res.json({ success: true, item: a });
});

app.delete("/api/assignments/:id", async (req, res) => {
  const { id } = req.params;
  memoUpdate(() => { memoAssignments = memoAssignments.filter((x: any) => x.id !== id); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(Assignment).delete({ id });
    } catch (e: any) {
      console.error("❌ Assignment delete error:", e.message);
    }
  }
  res.json({ success: true });
});

// ── API: Grades ────────────────────────────────────────────────────────────
app.post("/api/grades", async (req, res) => {
  const g = req.body;
  memoUpdate(() => { memoGrades = memoGrades.filter((x: any) => !(x.studentId === g.studentId && x.assignmentId === g.assignmentId)); memoGrades.push(g); });

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(Grade).save({
        schoolId: getSchoolId(req),
        studentId: g.studentId,
        assignmentId: g.assignmentId,
        score: Number(g.score),
      });
      console.log(`✅ Grade saved to MySQL: ${g.studentId}/${g.assignmentId}`);
    } catch (e: any) {
      console.error("❌ Grade save error:", e.message);
    }
  }
  res.json({ success: true, item: g });
});

app.post("/api/grades/delete", async (req, res) => {
  const { studentId, assignmentId } = req.body;
  memoUpdate(() => { memoGrades = memoGrades.filter((x: any) => !(x.studentId === studentId && x.assignmentId === assignmentId)); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(Grade).delete({
        studentId,
        assignmentId,
      });
    } catch (e: any) {
      console.error("❌ Grade delete error:", e.message);
    }
  }
  res.json({ success: true });
});

// ── API: Attendance ────────────────────────────────────────────────────────
app.post("/api/attendance", async (req, res) => {
  const att = req.body;
  memoUpdate(() => { memoAttendance = memoAttendance.filter((x: any) => x.id !== att.id); memoAttendance.push(att); });

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(Attendance).save({
        schoolId: getSchoolId(req),
        id: att.id,
        studentId: att.studentId,
        date: new Date(att.date),
        status: att.status,
        notes: att.notes || null,
      });
      console.log(`✅ Attendance saved to MySQL: ${att.id}`);
    } catch (e: any) {
      console.error("❌ Attendance save error:", e.message);
    }
  }
  res.json({ success: true, item: att });
});

app.delete("/api/attendance/:id", async (req, res) => {
  const { id } = req.params;
  memoUpdate(() => { memoAttendance = memoAttendance.filter((x: any) => x.id !== id); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(Attendance).delete({ id });
    } catch (e: any) {
      console.error("❌ Attendance delete error:", e.message);
    }
  }
  res.json({ success: true });
});

// ── API: Payment Request receipt (on-demand, kept out of load-all) ─────────
app.get("/api/payment-requests/:id/receipt", async (req, res) => {
  await initDb();
  const { id } = req.params;
  const schoolId = getSchoolId(req);
  if (dbReady()) {
    try {
      // Use raw query — findOne with OR where array can be unreliable in TypeORM 0.3
      const [rows] = await AppDataSource.query(
        `SELECT receiptDataUrl, receiptFileName, receiptMimeType FROM payment_requests WHERE id = ? AND (schoolId = ? OR schoolId = 'default') LIMIT 1`,
        [id, schoolId]
      );
      const row = Array.isArray(rows) ? rows[0] : rows;
      if (!row) return res.status(404).json({ error: 'Receipt not found for this payment.' });
      return res.json({
        receiptDataUrl:  row.receiptDataUrl  || row.receiptdataurl  || null,
        receiptFileName: row.receiptFileName || row.receiptfilename || null,
        receiptMimeType: row.receiptMimeType || row.receiptmimetype || null,
      });
    } catch (e: any) {
      console.error('❌ receipt fetch error:', e.message);
      return res.status(500).json({ error: 'Could not retrieve receipt: ' + e.message });
    }
  }
  // Fallback: check in-memory cache
  const memo = memoPaymentRequests.find((p: any) => p.id === id);
  if (!memo) return res.status(404).json({ error: 'Receipt not found.' });
  return res.json({
    receiptDataUrl:  memo.receiptDataUrl  || null,
    receiptFileName: memo.receiptFileName || null,
    receiptMimeType: memo.receiptMimeType || null,
  });
});

// ── API: Communications ────────────────────────────────────────────────────
app.post("/api/payment-requests", async (req, res) => {
  const payment = req.body;
  const schoolId = getSchoolId(req);
  memoUpdate(() => { memoPaymentRequests = memoPaymentRequests.filter( (x: any) => x.id !== payment.id, ); });
  memoUpdate(() => { memoPaymentRequests.unshift({ ...payment, schoolId }); });

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(PaymentRequestEntity).save({
        schoolId,
        id: payment.id,
        studentId: payment.studentId,
        submittedBy: payment.submittedBy,
        submittedByName: payment.submittedByName,
        amount: Number(payment.amount),
        receiptFileName: payment.receiptFileName || undefined,
        receiptMimeType: payment.receiptMimeType || undefined,
        receiptDataUrl: payment.receiptDataUrl || undefined,
        note: payment.note || undefined,
        status: payment.status || "Pending",
        submittedAt: payment.submittedAt
          ? new Date(payment.submittedAt)
          : new Date(),
        reviewedAt: payment.reviewedAt
          ? new Date(payment.reviewedAt)
          : undefined,
        reviewedBy: payment.reviewedBy || undefined,
        reviewNote: payment.reviewNote || undefined,
      });
      console.log(`✅ Payment request saved to MySQL: ${payment.id}`);
    } catch (e: any) {
      console.error("❌ Payment request save error:", e.message);
    }
  }

  res.json({ success: true, item: payment });
});

app.post("/api/communications", async (req, res) => {
  const com = req.body;
  try {
    await AppDataSource.getRepository(Communication).save({
      schoolId: getSchoolId(req),
      id: com.id,
      studentId: com.studentId,
      studentName: com.studentName || undefined,
      recipientName: com.recipientName || undefined,
      recipientEmail: com.recipientEmail || undefined,
      subject: com.subject || undefined,
      body: com.body || undefined,
      sentat: com.sentAt ? new Date(com.sentAt) : new Date(),
      category: com.category || undefined,
      tone: com.tone || undefined,
    });
    console.log(`✅ Communication saved to MySQL: ${com.id}`);
  } catch (e: any) {
    console.error("❌ Communication save error:", e.message);
  }
  res.json({ success: true, item: com });
});

app.delete("/api/communications/:id", async (req, res) => {
  const { id } = req.params;
  memoUpdate(() => { memoCommunications = memoCommunications.filter((x: any) => x.id !== id); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(Communication).delete({ id });
    } catch (e: any) {
      console.error("❌ Communication delete error:", e.message);
    }
  }
  res.json({ success: true });
});

// ── API: Accounts ──────────────────────────────────────────────────────────
app.post("/api/accounts", async (req, res) => {
  const acc = req.body;
  const emailLower = String(acc.email || "")
    .trim()
    .toLowerCase();
  if (!emailLower) {
    return res
      .status(400)
      .json({ success: false, error: "A valid email address is required." });
  }

  const duplicateInMemo = memoAccounts.find(
    (x: any) => x.email?.trim().toLowerCase() === emailLower && x.id !== acc.id,
  );
  if (duplicateInMemo) {
    return res
      .status(409)
      .json({
        success: false,
        error: "An account with this email already exists.",
      });
  }

  if (dbReady()) {
    try {
      const existing = await AppDataSource.getRepository(UserAccount)
        .createQueryBuilder("u")
        .where("LOWER(u.email) = :email", { email: emailLower })
        .andWhere("u.id <> :id", { id: acc.id ?? "" })
        .getOne();
      if (existing) {
        return res
          .status(409)
          .json({
            success: false,
            error: "An account with this email already exists.",
          });
      }
    } catch (e: any) {
      console.error("❌ Account validation error:", e.message);
      return res
        .status(500)
        .json({
          success: false,
          error: "Failed to validate email uniqueness.",
        });
    }
  }

  // School isolation is now handled via SCHOOL_ID env var — no centralAccountId check needed

  if (acc.role === "School") {
    // no-op — School role not used in this deployment
  }

  memoUpdate(() => { memoAccounts = memoAccounts.filter((x: any) => x.id !== acc.id); memoAccounts.push(acc); });

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(UserAccount).save({
        schoolId: getSchoolId(req),
        id: acc.id,
        name: acc.name,
        role: acc.role,
        initials: acc.initials || null,
        avatarColor: acc.avatarColor || null,
        email: acc.email,
        linkedStudentId: acc.linkedStudentId || null,
        subjectArea: acc.subjectArea || null,
        employeeProfile: acc.employeeProfile
          ? JSON.stringify(acc.employeeProfile)
          : null,
        accountType: acc.accountType || null,
        subscriptionPlan: acc.subscriptionPlan || null,
        subscriptionExpiry: acc.subscriptionExpiry || null,
        registeredAt: acc.registeredAt || null,
      });
      console.log(`✅ Account saved to MySQL: ${acc.email}`);
    } catch (e: any) {
      console.error("❌ Account save error:", e.message);
    }
  }

  // If a password was provided with the account, persist it in school_settings
  if (acc.password && acc.email) {
    const pwKey = 'password:' + acc.email.trim().toLowerCase();
    const schoolIdVal = getSchoolId(req);
    if (dbReady()) {
      try {
        // Use raw query for composite PK upsert — TypeORM .save() can be unreliable
        // with composite PKs when both columns aren't properly set
        await AppDataSource.query(
          `INSERT INTO school_settings (schoolid, \`key\`, value, updatedBy) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value), updatedBy = VALUES(updatedBy)`,
          [schoolIdVal, pwKey, acc.password, 'system']
        );
        console.log(`✅ Password stored for ${acc.email}`);
      } catch (e: any) {
        console.error('❌ Password save error:', e.message);
      }
    }
  }

  res.json({ success: true, item: acc });
});

// ── API: Parent self-registration ──────────────────────────────────────────
// Public endpoint — no auth required. Validates student link & email uniqueness.
app.post("/api/register-parent", async (req, res) => {
  const { name, email, linkedStudentId } = req.body;
  if (!name || !email || !linkedStudentId) {
    return res
      .status(400)
      .json({
        success: false,
        error: "name, email and linkedStudentId are required.",
      });
  }

  // Check email uniqueness in memory + DB
  const emailLower = email.trim().toLowerCase();
  const existsInMemo = memoAccounts.some(
    (a: any) => a.email.trim().toLowerCase() === emailLower,
  );
  if (existsInMemo)
    return res
      .status(409)
      .json({
        success: false,
        error: "An account with this email already exists.",
      });

  if (dbReady()) {
    try {
      const existing = await AppDataSource.getRepository(UserAccount)
        .createQueryBuilder("u")
        .where("LOWER(u.email) = :email", { email: emailLower })
        .getOne();
      if (existing)
        return res
          .status(409)
          .json({
            success: false,
            error: "An account with this email already exists.",
          });
    } catch {}
  }

  // Build account object — 30-day standard subscription from registration date
  const now = new Date();
  const expiry = new Date(now);
  expiry.setDate(expiry.getDate() + 30);

  const newId = "parent_" + Date.now();
  const parts = name.trim().split(" ");
  const initials =
    parts
      .map((p: string) => p[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "PA";
  const colors = [
    "bg-amber-600 text-white ring-2 ring-amber-300",
    "bg-orange-600 text-white ring-2 ring-orange-300",
    "bg-yellow-600 text-white ring-2 ring-yellow-300",
    "bg-lime-600 text-white ring-2 ring-lime-300",
  ];
  const avatarColor = colors[memoAccounts.length % colors.length];

  const acc: any = {
    id: newId,
    name: name.trim(),
    email: emailLower,
    role: "Parent",
    initials,
    avatarColor,
    linkedStudentId,
    accountType: "parent",
    subscriptionPlan: "basic",
    subscriptionExpiry: expiry.toISOString().slice(0, 10),
    registeredAt: now.toISOString(),
  };

  memoUpdate(() => { memoAccounts.push(acc); });

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(UserAccount).save({
        schoolId: getSchoolId(req),
        id: acc.id,
        name: acc.name,
        role: acc.role,
        initials: acc.initials,
        avatarColor: acc.avatarColor,
        email: acc.email,
        linkedStudentId: acc.linkedStudentId,
        accountType: acc.accountType,
        subscriptionPlan: acc.subscriptionPlan,
        subscriptionExpiry: acc.subscriptionExpiry,
        registeredAt: acc.registeredAt,
      });
      console.log(
        `✅ Parent registered: ${acc.email} (expires ${acc.subscriptionExpiry})`,
      );
    } catch (e: any) {
      console.error("❌ Parent registration DB error:", e.message);
    }
  }

  res.json({ success: true, account: acc });
});

// ── API: Demo account creation ──────────────────────────────────────────────
// Admin creates a demo account that auto-expires in 24 hours.
app.post("/api/create-demo", async (req, res) => {
  const { name, email, role = "Teacher" } = req.body;
  if (!name || !email)
    return res
      .status(400)
      .json({ success: false, error: "name and email are required." });

  const emailLower = email.trim().toLowerCase();
  const existsInMemo = memoAccounts.some(
    (a: any) => a.email.trim().toLowerCase() === emailLower,
  );
  if (existsInMemo)
    return res
      .status(409)
      .json({ success: false, error: "Email already in use." });

  if (dbReady()) {
    try {
      const existing = await AppDataSource.getRepository(UserAccount)
        .createQueryBuilder("u")
        .where("LOWER(u.email) = :email", { email: emailLower })
        .getOne();
      if (existing)
        return res
          .status(409)
          .json({ success: false, error: "Email already in use." });
    } catch (e: any) {
      console.error("❌ Demo account validation error:", e.message);
      return res
        .status(500)
        .json({
          success: false,
          error: "Failed to validate email uniqueness.",
        });
    }
  }

  const now = new Date();
  const expiry = new Date(now.getTime() + 24 * 60 * 60 * 1000); // +1 day exactly

  const newId = "demo_" + Date.now();
  const parts = name.trim().split(" ");
  const initials =
    parts
      .map((p: string) => p[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "DM";

  const acc: any = {
    id: newId,
    name: name.trim(),
    email: emailLower,
    role,
    initials,
    avatarColor: "bg-slate-500 text-white ring-2 ring-slate-300",
    accountType: "demo",
    subscriptionPlan: "demo",
    subscriptionExpiry: expiry.toISOString().slice(0, 10),
    registeredAt: now.toISOString(),
  };

  memoUpdate(() => { memoAccounts.push(acc); });

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(UserAccount).save({
        schoolId: getSchoolId(req),
        id: acc.id,
        name: acc.name,
        role: acc.role,
        initials: acc.initials,
        avatarColor: acc.avatarColor,
        email: acc.email,
        accountType: acc.accountType,
        subscriptionPlan: acc.subscriptionPlan,
        subscriptionExpiry: acc.subscriptionExpiry,
        registeredAt: acc.registeredAt,
      });
      console.log(
        `✅ Demo account created: ${acc.email} (expires ${acc.subscriptionExpiry})`,
      );
    } catch (e: any) {
      console.error("❌ Demo account DB error:", e.message);
    }
  }

  res.json({ success: true, account: acc });
});

// ── API: Update subscription ────────────────────────────────────────────────
// Admin sets/extends a subscription plan for any account.
app.post("/api/subscription/activate", async (req, res) => {
  const { accountId, plan, days } = req.body;
  if (!accountId || !plan)
    return res
      .status(400)
      .json({ success: false, error: "accountId and plan are required." });

  const PLAN_DAYS: Record<string, number> = {
    demo: 1,
    basic: 30,
    standard: 90,
    premium: 365,
  };
  const durationDays = days ?? PLAN_DAYS[plan] ?? 30;

  const expiry = new Date();
  expiry.setDate(expiry.getDate() + durationDays);
  const expiryStr = expiry.toISOString().slice(0, 10);

  // Update in memory
  const idx = memoAccounts.findIndex((a: any) => a.id === accountId);
  if (idx === -1)
    return res
      .status(404)
      .json({ success: false, error: "Account not found." });
  memoAccounts[idx] = {
    ...memoAccounts[idx],
    subscriptionPlan: plan,
    subscriptionExpiry: expiryStr,
  };

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(UserAccount).update(accountId, {
        subscriptionPlan: plan,
        subscriptionExpiry: expiryStr,
      });
      console.log(
        `✅ Subscription activated: ${accountId} → ${plan} until ${expiryStr}`,
      );
    } catch (e: any) {
      console.error("❌ Subscription update error:", e.message);
    }
  }

  res.json({ success: true, accountId, plan, subscriptionExpiry: expiryStr });
});

// ── API: Check account expiry ───────────────────────────────────────────────
app.get("/api/subscription/check/:accountId", (req, res) => {
  const { accountId } = req.params;
  const acc = memoAccounts.find((a: any) => a.id === accountId);
  if (!acc)
    return res
      .status(404)
      .json({ success: false, error: "Account not found." });

  const today = new Date().toISOString().slice(0, 10);
  const expired = acc.subscriptionExpiry
    ? acc.subscriptionExpiry < today
    : false;
  res.json({
    success: true,
    accountId,
    subscriptionPlan: acc.subscriptionPlan || null,
    subscriptionExpiry: acc.subscriptionExpiry || null,
    expired,
    daysRemaining: acc.subscriptionExpiry
      ? Math.max(
          0,
          Math.ceil(
            (new Date(acc.subscriptionExpiry).getTime() - Date.now()) /
              86400000,
          ),
        )
      : null,
  });
});

app.delete("/api/accounts/:id", async (req, res) => {
  const { id } = req.params;
  memoUpdate(() => { memoAccounts = memoAccounts.filter((x: any) => x.id !== id); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(UserAccount).delete({ id });
    } catch (e: any) {
      console.error("❌ Account delete error:", e.message);
    }
  }
  res.json({ success: true });
});

// ── API: ECD Items ─────────────────────────────────────────────────────────
app.post("/api/ecd-items", async (req, res) => {
  const item = req.body;
  memoUpdate(() => { memoECDItems = memoECDItems.filter((x: any) => x.id !== item.id); memoECDItems.push(item); });

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(ECDItem).save({
        schoolId: getSchoolId(req),
        id: item.id,
        emoji: item.imageUrl,
        label: item.name,
        category: item.category,
        description: item.description,
        funFact: item.funFact || null,
        createdBy: item.createdBy || null,
      });
      console.log(`✅ ECD item saved to MySQL: ${item.name}`);
    } catch (e: any) {
      console.error("❌ ECD item save error:", e.message);
    }
  }
  res.json({ success: true, item });
});

app.delete("/api/ecd-items/:id", async (req, res) => {
  const { id } = req.params;
  memoUpdate(() => { memoECDItems = memoECDItems.filter((x: any) => x.id !== id); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(ECDItem).delete({ id });
    } catch (e: any) {
      console.error("❌ ECD item delete error:", e.message);
    }
  }
  res.json({ success: true });
});

// ── API: Bulk Import ───────────────────────────────────────────────────────
app.post("/api/import", async (req, res) => {
  const { type, records } = req.body;
  if (!type || !Array.isArray(records)) {
    return res.status(400).json({ error: "type and records[] are required" });
  }

  let imported = 0;
  const errors: string[] = [];

  for (const record of records) {
    try {
      if (type === "students") {
        const totalFees =
          record.totalFees !== undefined ? Number(record.totalFees) : 0;
        const paidFees =
          record.paidFees !== undefined ? Number(record.paidFees) : 0;
        const item = {
          ...record,
          totalFees,
          paidFees,
          schoolName: record.schoolName || undefined,
        };
        memoUpdate(() => { memoStudents = memoStudents.filter((x: any) => x.id !== record.id); });
        memoUpdate(() => { memoStudents.push(item); });
        if (dbReady()) {
          await AppDataSource.getRepository(Student).save({
            schoolId: getSchoolId(req),
            id: record.id,
            name: record.name,
            gradeLevel: record.gradeLevel,
            gender: record.gender || "Unknown",
            parentName: record.parentName || null,
            parentEmail: record.parentEmail || null,
            parentPhone: record.parentPhone || null,
            totalFees,
            paidFees,
            status: record.status || "Active",
          });
        }
      } else if (type === "accounts") {
        const item = { ...record, schoolName: record.schoolName || undefined };
        memoUpdate(() => { memoAccounts = memoAccounts.filter((x: any) => x.id !== record.id); });
        memoUpdate(() => { memoAccounts.push(item); });
        if (dbReady()) {
          await AppDataSource.getRepository(UserAccount).save({
            schoolId: getSchoolId(req),
            id: record.id,
            name: record.name,
            role: record.role,
            initials: record.initials || record.name.slice(0, 2).toUpperCase(),
            avatarColor: record.avatarColor || "bg-slate-600 text-white",
            email: record.email,
            linkedStudentId: record.linkedStudentId || null,
            subjectArea: record.subjectArea || null,
            centralAccountId: record.centralAccountId || null,
          });
        }
      } else if (type === "grades") {
        memoUpdate(() => { memoGrades = memoGrades.filter( (x: any) => !( x.studentId === record.studentId && x.assignmentId === record.assignmentId ), ); });
        memoUpdate(() => { memoGrades.push({ ...record, schoolName: record.schoolName || undefined, }); });
        if (dbReady()) {
          await AppDataSource.getRepository(Grade).save({
            studentId: record.studentId,
            assignmentId: record.assignmentId,
            score: Number(record.score),
          });
        }
      } else if (type === "attendance") {
        memoUpdate(() => { memoAttendance = memoAttendance.filter((x: any) => x.id !== record.id); });
        memoUpdate(() => { memoAttendance.push(record); });
        if (dbReady()) {
          await AppDataSource.getRepository(Attendance).save({
            id: record.id,
            studentId: record.studentId,
            date: new Date(record.date),
            status: record.status,
            notes: record.notes || null,
          });
        }
      } else if (type === "assignments") {
        memoUpdate(() => { memoAssignments = memoAssignments.filter( (x: any) => x.id !== record.id, ); });
        memoUpdate(() => { memoAssignments.push(record); });
        if (dbReady()) {
          await AppDataSource.getRepository(Assignment).save({
            id: record.id,
            subject: record.subject,
            title: record.title,
            duedate: new Date(record.dueDate),
            maxpoints: Number(record.maxPoints),
          });
        }
      } else if (type === "communications") {
        memoUpdate(() => { memoCommunications = memoCommunications.filter((x: any) => x.id !== record.id); memoCommunications.push(record); });
        if (dbReady()) {
          await AppDataSource.getRepository(Communication).save({
            id: record.id,
            studentId: record.studentId,
            studentName: record.studentName || null,
            recipientName: record.recipientName || null,
            recipientEmail: record.recipientEmail || null,
            subject: record.subject || null,
            body: record.body || null,
            sentat: record.sentAt ? new Date(record.sentAt) : new Date(),
            category: record.category || null,
            tone: record.tone || null,
          });
        }
      } else if (type === "ecd_items") {
        memoUpdate(() => { memoECDItems = memoECDItems.filter((x: any) => x.id !== record.id); });
        memoUpdate(() => { memoECDItems.push(record); });
        if (dbReady()) {
          await AppDataSource.getRepository(ECDItem).save({
            schoolId: getSchoolId(req),
            id: record.id,
            label: record.name,
            emoji: record.imageUrl,
            category: record.category,
            description: record.description,
            funFact: record.funFact || null,
          });
        }
      } else if (type === "exam_results") {
        memoUpdate(() => { memoExamResults = memoExamResults.filter( (x: any) => x.id !== record.id, ); });
        memoUpdate(() => { memoExamResults.push(record); });
        if (dbReady()) {
          await AppDataSource.getRepository(ExamResult).save({
            schoolId: getSchoolId(req),
            id: record.id,
            studentId: record.studentId,
            term: record.term,
            year: Number(record.year),
            examType: record.examType,
            subject: record.subject,
            score: Number(record.score),
            maxScore: Number(record.maxScore),
            grade: record.grade,
            points: Number(record.points),
            remarks: record.remarks || null,
            teacherName: record.teacherName || null,
          });
        }
      } else if (type === "timetable_periods") {
        memoUpdate(() => { memoTimetablePeriods = memoTimetablePeriods.filter( (x: any) => x.id !== record.id, ); });
        memoUpdate(() => { memoTimetablePeriods.push({ ...record, schoolName: record.schoolName || undefined, }); });
        if (dbReady()) {
          await AppDataSource.getRepository(TimetablePeriod).save({
            schoolId: getSchoolId(req),
            id: record.id,
            day: record.day,
            period: Number(record.period),
            subject: record.subject,
            teacher: record.teacher,
            room: record.room,
            startTime: record.startTime,
            endTime: record.endTime,
            gradeLevel: record.gradeLevel,
            centralAccountId: record.centralAccountId || null,
          });
        }
      } else if (type === "library_books") {
        memoUpdate(() => { memoLibraryBooks = memoLibraryBooks.filter( (x: any) => x.id !== record.id, ); });
        memoUpdate(() => { memoLibraryBooks.push({ ...record, schoolName: record.schoolName || undefined, }); });
        if (dbReady()) {
          await AppDataSource.getRepository(LibraryBook).save({
            schoolId: getSchoolId(req),
            id: record.id,
            title: record.title,
            author: record.author,
            isbn: record.isbn || null,
            category: record.category,
            centralAccountId: record.centralAccountId || null,
            copies: Number(record.copies),
            available: Number(record.available),
            borrowerId: record.borrowerId || null,
            borrowerName: record.borrowerName || null,
            borrowDate: record.borrowDate ? new Date(record.borrowDate) : null,
            dueDate: record.dueDate ? new Date(record.dueDate) : null,
          });
        }
      } else if (type === "past_papers") {
        memoUpdate(() => { memoPastPapers = memoPastPapers.filter((x: any) => x.id !== record.id); });
        memoUpdate(() => { memoPastPapers.push(record); });
        if (dbReady()) {
          await AppDataSource.getRepository(PastPaper).save({
            id: record.id,
            title: record.title,
            subject: record.subject,
            examType: record.examType,
            year: String(record.year),
            term: record.term || null,
            fileUrl: record.fileUrl || null,
            uploadedBy: record.uploadedBy || null,
            uploadedAt: new Date(),
            downloads: Number(record.downloads) || 0,
          });
        }
      } else if (type === "practice_questions") {
        memoUpdate(() => { memoPracticeQuestions = memoPracticeQuestions.filter( (x: any) => x.id !== record.id, ); });
        memoUpdate(() => { memoPracticeQuestions.push(record); });
        if (dbReady()) {
          const opts =
            typeof record.options === "string"
              ? record.options
              : JSON.stringify(record.options);
          await AppDataSource.getRepository(PracticeQuestion).save({
            id: record.id,
            subject: record.subject,
            topic: record.topic,
            difficulty: record.difficulty,
            question: record.question,
            options: opts,
            correctAnswer: record.correctAnswer,
            explanation: record.explanation || null,
            createdBy: record.createdBy || null,
            createdAt: new Date(),
          });
        }
      } else if (type === "lesson_plans") {
        memoUpdate(() => { memoLessonPlans = memoLessonPlans.filter( (x: any) => x.id !== record.id, ); });
        memoUpdate(() => { memoLessonPlans.push(record); });
        if (dbReady()) {
          await AppDataSource.getRepository(LessonPlan).save({
            schoolId: getSchoolId(req),
            id: record.id,
            subject: record.subject,
            topic: record.topic,
            gradeLevel: record.gradeLevel,
            objectives: record.objectives,
            materials: record.materials || null,
            activities: record.activities,
            assessment: record.assessment || null,
            duration: Number(record.duration) || 60,
            createdBy: record.createdBy || null,
            createdAt: new Date(),
          });
        }
      } else if (type === "notices") {
        memoUpdate(() => { memoNotices = memoNotices.filter((x: any) => x.id !== record.id); });
        memoUpdate(() => { memoNotices.push(record); });
        if (dbReady()) {
          await AppDataSource.getRepository(Notice).save({
            schoolId: getSchoolId(req),
            id: record.id,
            title: record.title,
            body: record.body,
            category: record.category,
            targetAudience: record.targetAudience,
            targetGrade: record.targetGrade || null,
            startDate: new Date(record.startDate),
            endDate: new Date(record.endDate),
            createdBy: record.createdBy || null,
            createdAt: new Date(),
          });
        }
      } else if (type === "payroll_records") {
        memoUpdate(() => { memoPayrollRecords = memoPayrollRecords.filter( (x: any) => x.id !== record.id, ); });
        memoUpdate(() => { memoPayrollRecords.push(record); });
        if (dbReady()) {
          await AppDataSource.getRepository(PayrollRecord).save({
            schoolId: getSchoolId(req),
            id: record.id,
            employeeId: record.employeeId,
            employeeName: record.employeeName,
            period: record.period,
            amount: Number(record.amount),
            paymentDate: new Date(record.paymentDate),
            status: record.status,
            method: record.method || null,
            notes: record.notes || null,
          });
        }
      } else if (type === "notification_templates") {
        memoUpdate(() => { memoNotificationTemplates = memoNotificationTemplates.filter( (x: any) => x.id !== record.id, ); });
        memoUpdate(() => { memoNotificationTemplates.push(record); });
        if (dbReady()) {
          await AppDataSource.getRepository(NotificationTemplate).save({
            schoolId: getSchoolId(req),
            id: record.id,
            name: record.name,
            type: record.type,
            subject: record.subject || null,
            message: record.message,
            targetAudience: record.targetAudience,
          });
        }
      } else if (type === "notification_logs") {
        memoUpdate(() => { memoNotificationLogs = memoNotificationLogs.filter( (x: any) => x.id !== record.id, ); });
        memoUpdate(() => { memoNotificationLogs.push(record); });
        if (dbReady()) {
          await AppDataSource.getRepository(NotificationLog).save({
            id: record.id,
            templateId: record.templateId,
            templateName: record.templateName,
            recipient: record.recipient,
            channel: record.channel,
            sentAt: record.sentAt ? new Date(record.sentAt) : new Date(),
            status: record.status,
            error: record.error || null,
          });
        }
      }
      imported++;
    } catch (e: any) {
      errors.push(`Row ${imported + errors.length + 1}: ${e.message}`);
    }
  }

  res.json({ success: true, imported, errors, total: records.length });
});

// ── API: Exam Results ──────────────────────────────────────────────────────
app.post("/api/exam-results", async (req, res) => {
  const r = req.body;
  memoUpdate(() => { memoExamResults = memoExamResults.filter((x: any) => x.id !== r.id); memoExamResults.push(r); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(ExamResult).save({
        schoolId: getSchoolId(req),
        id: r.id,
        studentId: r.studentId,
        term: r.term,
        year: Number(r.year),
        examType: r.examType,
        subject: r.subject,
        score: Number(r.score),
        maxScore: Number(r.maxScore),
        grade: r.grade,
        points: Number(r.points),
        remarks: r.remarks || null,
        teacherName: r.teacherName || null,
      });
    } catch (e: any) {
      console.error("❌ ExamResult save error:", e.message);
    }
  }
  res.json({ success: true, item: r });
});

app.delete("/api/exam-results/:id", async (req, res) => {
  const { id } = req.params;
  memoUpdate(() => { memoExamResults = memoExamResults.filter((x: any) => x.id !== id); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(ExamResult).delete({ id });
    } catch (e: any) {
      console.error("❌ ExamResult delete error:", e.message);
    }
  }
  res.json({ success: true });
});

// ── API: School Settings (key-value store) ────────────────────────────────
app.get("/api/settings", async (req, res) => {
  await initDb();
  if (dbReady()) {
    try {
      const rows = await AppDataSource.getRepository(SchoolSettings).find({ where: { schoolId: getSchoolId(req) } });
      const map: Record<string, string> = {};
      rows.forEach((r) => {
        map[r.key] = r.value;
      });
      return res.json({ success: true, settings: map });
    } catch (e: any) {
      console.error("❌ Settings load error:", e.message);
    }
  }
  res.json({ success: true, settings: {} });
});

app.post("/api/settings", async (req, res) => {
  const { key, value, updatedBy } = req.body;
  if (!key)
    return res.status(400).json({ success: false, error: "Missing key" });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(SchoolSettings).save({
        schoolId: getSchoolId(req),
        key,
        value: value ?? "",
        updatedBy: updatedBy || "Admin",
        updatedAt: new Date(),
      });
      console.log(`✅ Setting saved: ${key} = ${value}`);
      return res.json({ success: true });
    } catch (e: any) {
      console.error("❌ Settings save error:", e.message);
      return res.status(500).json({ success: false, error: e.message });
    }
  }
  res.json({ success: true, note: "DB not ready — setting not persisted" });
});

// ── API: Timetable Periods ─────────────────────────────────────────────────
app.post("/api/timetable-periods", async (req, res) => {
  const p = req.body;
  if (!p || !p.id)
    return res.status(400).json({ success: false, error: "Missing id" });

  memoUpdate(() => { memoTimetablePeriods = memoTimetablePeriods.filter((x: any) => x.id !== p.id); memoTimetablePeriods.push(p); });

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(TimetablePeriod).save({
        schoolId: getSchoolId(req),
        id: p.id,
        day: p.day,
        period: Number(p.period),
        subject: p.subject,
        teacher: p.teacher,
        room: p.room,
        startTime: p.startTime,
        endTime: p.endTime,
        centralAccountId: p.centralAccountId || null,
        gradeLevel: p.gradeLevel,
      });
      console.log(
        `✅ Timetable period saved: ${p.day} P${p.period} ${p.subject} (${p.gradeLevel})`,
      );
    } catch (e: any) {
      console.error("❌ TimetablePeriod save error:", e.message);
      return res.status(500).json({ success: false, error: e.message });
    }
  } else {
    console.warn(
      `⚠️ DB not ready — timetable period in memory only: ${p.day} P${p.period}`,
    );
  }
  res.json({ success: true, item: p });
});

app.delete("/api/timetable-periods/:id", async (req, res) => {
  const { id } = req.params;
  memoUpdate(() => { memoTimetablePeriods = memoTimetablePeriods.filter((x: any) => x.id !== id); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(TimetablePeriod).delete({ id });
    } catch (e: any) {
      console.error("❌ TimetablePeriod delete error:", e.message);
    }
  }
  res.json({ success: true });
});

// ── API: Library Books ─────────────────────────────────────────────────────
app.post("/api/library-books", async (req, res) => {
  const b = req.body;
  memoUpdate(() => { memoLibraryBooks = memoLibraryBooks.filter((x: any) => x.id !== b.id); memoLibraryBooks.push(b); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(LibraryBook).save({
        schoolId: getSchoolId(req),
        id: b.id,
        title: b.title,
        author: b.author,
        isbn: b.isbn || null,
        category: b.category,
        centralAccountId: b.centralAccountId || null,
        copies: Number(b.copies),
        available: Number(b.available),
        borrowerId: b.borrowerId || null,
        borrowerName: b.borrowerName || null,
        borrowDate: b.borrowDate ? new Date(b.borrowDate) : null,
        dueDate: b.dueDate ? new Date(b.dueDate) : null,
      });
    } catch (e: any) {
      console.error("❌ LibraryBook save error:", e.message);
    }
  }
  res.json({ success: true, item: b });
});

app.delete("/api/library-books/:id", async (req, res) => {
  const { id } = req.params;
  memoUpdate(() => { memoLibraryBooks = memoLibraryBooks.filter((x: any) => x.id !== id); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(LibraryBook).delete({ id });
    } catch (e: any) {
      console.error("❌ LibraryBook delete error:", e.message);
    }
  }
  res.json({ success: true });
});

// ── API: Past Papers ───────────────────────────────────────────────────────
app.post("/api/past-papers", async (req, res) => {
  const p = req.body;
  if (!p || !p.id || !p.title) {
    return res
      .status(400)
      .json({ success: false, error: "Missing required fields" });
  }

  memoUpdate(() => { memoPastPapers = memoPastPapers.filter((x: any) => x.id !== p.id); });
  memoUpdate(() => { memoPastPapers.push(p); });

  const hasFile = p.fileUrl && p.fileUrl !== "#" && p.fileUrl.length > 10;
  console.log(
    `📄 Past paper save: "${p.title}" | file=${hasFile ? `${Math.round((p.fileUrl?.length || 0) / 1024)}KB base64` : "none"}`,
  );

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(PastPaper).save({
        schoolId: getSchoolId(req),
        id: p.id,
        title: p.title,
        subject: p.subject,
        examType: p.examType,
        year: String(p.year),
        term: p.term || null,
        gradeClass: p.class || null,
        fileUrl: p.fileUrl || null,
        fileSize: Number(p.fileSize) || 0,
        uploadedBy: p.uploadedBy || null,
        uploadedAt: p.uploadedAt ? new Date(p.uploadedAt) : new Date(),
        downloads: Number(p.downloads) || 0,
      });
      console.log(`✅ Past paper saved to DB: "${p.title}"`);
    } catch (e: any) {
      console.error("❌ PastPaper save error:", e.message);
      return res.status(500).json({ success: false, error: e.message });
    }
  } else {
    console.warn(
      `⚠️ DB not ready — past paper stored in memory only: "${p.title}"`,
    );
  }
  res.json({ success: true, item: p });
});

app.delete("/api/past-papers/:id", async (req, res) => {
  const { id } = req.params;
  memoUpdate(() => { memoPastPapers = memoPastPapers.filter((x: any) => x.id !== id); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(PastPaper).delete({ id });
    } catch (e: any) {
      console.error("❌ PastPaper delete error:", e.message);
    }
  }
  res.json({ success: true });
});

// ── API: Practice Questions ────────────────────────────────────────────────
app.post("/api/practice-questions", async (req, res) => {
  const q = req.body;
  memoUpdate(() => { memoPracticeQuestions = memoPracticeQuestions.filter( (x: any) => x.id !== q.id, ); });
  memoUpdate(() => { memoPracticeQuestions.push(q); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(PracticeQuestion).save({
        schoolId: getSchoolId(req),
        id: q.id,
        subject: q.subject,
        topic: q.topic,
        difficulty: q.difficulty,
        question: q.question,
        options: JSON.stringify(q.options),
        correctAnswer: q.correctAnswer,
        explanation: q.explanation || null,
        createdBy: q.createdBy || null,
        createdAt: q.createdAt ? new Date(q.createdAt) : new Date(),
      });
    } catch (e: any) {
      console.error("❌ PracticeQuestion save error:", e.message);
    }
  }
  res.json({ success: true, item: q });
});

app.delete("/api/practice-questions/:id", async (req, res) => {
  const { id } = req.params;
  memoUpdate(() => { memoPracticeQuestions = memoPracticeQuestions.filter((x: any) => x.id !== id); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(PracticeQuestion).delete({ id });
    } catch (e: any) {
      console.error("❌ PracticeQuestion delete error:", e.message);
    }
  }
  res.json({ success: true });
});

// ── API: Lesson Plans ──────────────────────────────────────────────────────
app.post("/api/lesson-plans", async (req, res) => {
  const l = req.body;
  memoUpdate(() => { memoLessonPlans = memoLessonPlans.filter((x: any) => x.id !== l.id); });
  memoUpdate(() => { memoLessonPlans.push(l); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(LessonPlan).save({
        schoolId: getSchoolId(req),
        id: l.id,
        subject: l.subject,
        topic: l.topic,
        gradeLevel: l.gradeLevel,
        objectives: l.objectives,
        materials: l.materials || null,
        activities: l.activities,
        assessment: l.assessment || null,
        duration: Number(l.duration) || 60,
        createdBy: l.createdBy || null,
        createdAt: l.createdAt ? new Date(l.createdAt) : new Date(),
      });
    } catch (e: any) {
      console.error("❌ LessonPlan save error:", e.message);
    }
  }
  res.json({ success: true, item: l });
});

app.delete("/api/lesson-plans/:id", async (req, res) => {
  const { id } = req.params;
  memoUpdate(() => { memoLessonPlans = memoLessonPlans.filter((x: any) => x.id !== id); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(LessonPlan).delete({ id });
    } catch (e: any) {
      console.error("❌ LessonPlan delete error:", e.message);
    }
  }
  res.json({ success: true });
});

// ── API: Notices ───────────────────────────────────────────────────────────
app.post("/api/notices", async (req, res) => {
  const n = req.body;
  memoUpdate(() => { memoNotices = memoNotices.filter((x: any) => x.id !== n.id); memoNotices.push(n); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(Notice).save({
        schoolId: getSchoolId(req),
        id: n.id,
        title: n.title,
        body: n.body,
        category: n.category,
        targetAudience: n.targetAudience,
        targetGrade: n.targetGrade || null,
        startDate: new Date(n.startDate),
        endDate: new Date(n.endDate),
        priority: n.priority || "Normal",
        pinned: n.pinned ? 1 : 0,
        createdBy: n.createdBy || null,
        createdAt: n.createdAt ? new Date(n.createdAt) : new Date(),
      });
      console.log(`✅ Notice saved: "${n.title}"`);
    } catch (e: any) {
      console.error("❌ Notice save error:", e.message);
    }
  }
  res.json({ success: true, item: n });
});

app.delete("/api/notices/:id", async (req, res) => {
  const { id } = req.params;
  memoUpdate(() => { memoNotices = memoNotices.filter((x: any) => x.id !== id); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(Notice).delete({ id });
    } catch (e: any) {
      console.error("❌ Notice delete error:", e.message);
    }
  }
  res.json({ success: true });
});

// ── API: Payroll Records ───────────────────────────────────────────────────
app.post("/api/payroll-records", async (req, res) => {
  const p = req.body;
  memoUpdate(() => { memoPayrollRecords = memoPayrollRecords.filter((x: any) => x.id !== p.id); memoPayrollRecords.push(p); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(PayrollRecord).save({
        schoolId: getSchoolId(req),
        id: p.id,
        employeeId: p.employeeId,
        employeeName: p.employeeName,
        period: p.period,
        amount: Number(p.amount),
        paymentDate: new Date(p.paymentDate),
        status: p.status,
        method: p.method || null,
        notes: p.notes || null,
      });
    } catch (e: any) {
      console.error("❌ PayrollRecord save error:", e.message);
    }
  }
  res.json({ success: true, item: p });
});

app.delete("/api/payroll-records/:id", async (req, res) => {
  const { id } = req.params;
  memoUpdate(() => { memoPayrollRecords = memoPayrollRecords.filter((x: any) => x.id !== id); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(PayrollRecord).delete({ id });
    } catch (e: any) {
      console.error("❌ PayrollRecord delete error:", e.message);
    }
  }
  res.json({ success: true });
});

// ── API: Notification Templates ────────────────────────────────────────────
app.post("/api/notification-templates", async (req, res) => {
  const t = req.body;
  memoUpdate(() => { memoNotificationTemplates = memoNotificationTemplates.filter((x: any) => x.id !== t.id); memoNotificationTemplates.push(t); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(NotificationTemplate).save({
        schoolId: getSchoolId(req),
        id: t.id,
        name: t.name,
        type: t.type,
        subject: t.subject || null,
        message: t.message,
        targetAudience: t.targetAudience,
      });
    } catch (e: any) {
      console.error("❌ NotificationTemplate save error:", e.message);
    }
  }
  res.json({ success: true, item: t });
});

app.delete("/api/notification-templates/:id", async (req, res) => {
  const { id } = req.params;
  memoUpdate(() => { memoNotificationTemplates = memoNotificationTemplates.filter( (x: any) => x.id !== id, ); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(NotificationTemplate).delete({ id });
    } catch (e: any) {
      console.error("❌ NotificationTemplate delete error:", e.message);
    }
  }
  res.json({ success: true });
});

// ── API: Notification Logs ─────────────────────────────────────────────────
app.post("/api/notification-logs", async (req, res) => {
  const l = req.body;
  memoUpdate(() => { memoNotificationLogs = memoNotificationLogs.filter((x: any) => x.id !== l.id); memoNotificationLogs.unshift(l); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(NotificationLog).save({
        schoolId: getSchoolId(req),
        id: l.id,
        templateId: l.templateId,
        templateName: l.templateName,
        recipient: l.recipient,
        channel: l.channel,
        sentAt: l.sentAt ? new Date(l.sentAt) : new Date(),
        status: l.status,
        error: l.error || null,
      });
    } catch (e: any) {
      console.error("❌ NotificationLog save error:", e.message);
    }
  }
  res.json({ success: true, item: l });
});

// ── API: Biometric Enrollments ─────────────────────────────────────────────
app.post("/api/biometric-enrollments", async (req, res) => {
  const enr = req.body;
  if (!enr || !enr.personId) {
    return res.status(400).json({ success: false, error: "Missing personId" });
  }

  const schoolId = getSchoolId(req);

  // Use personId as the primary key (one enrollment record per person)
  const id = `bio_enr_${enr.personId}`;
  memoUpdate(() => { memoBiometricEnrollments = memoBiometricEnrollments.filter( (x: any) => x.personId !== enr.personId, ); });
  memoUpdate(() => { memoBiometricEnrollments.push({ ...enr, schoolId }); });

  console.log(
    `📝 Enrollment request: ${enr.personName} | school=${schoolId} | photo=${enr.facePhoto ? Math.round(enr.facePhoto.length / 1024) + "KB" : "none"} | descriptor=${enr.faceDescriptor ? "yes" : "no"}`,
  );

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(BiometricEnrollmentEntity).save({
        id,
        schoolId,
        personId: enr.personId,
        personName: enr.personName,
        personType: enr.personType,
        gradeOrDepartment: enr.gradeOrDepartment || null,
        enrolledModes: JSON.stringify(enr.enrolledModes || []),
        enrolledAt: enr.enrolledAt || null,
        enrolledBy: enr.enrolledBy || null,
        active: enr.active ? 1 : 0,
        notes: enr.notes || null,
        facePhoto: enr.facePhoto || null,
        faceDescriptor: enr.faceDescriptor
          ? JSON.stringify(enr.faceDescriptor)
          : null,
      });
      console.log(
        `✅ Biometric enrollment saved to DB: ${enr.personName} (school=${schoolId})${enr.faceDescriptor ? " (with 128D descriptor)" : ""}`,
      );
    } catch (e: any) {
      console.error("❌ BiometricEnrollment DB save error:", e.message);
      return res.status(500).json({ success: false, error: e.message });
    }
  } else {
    console.warn(
      `⚠️ DB not ready — enrollment stored in memory only: ${enr.personName}`,
    );
  }
  res.json({ success: true, item: enr });
});

app.delete("/api/biometric-enrollments/:personId", async (req, res) => {
  const { personId } = req.params;
  const schoolId = getSchoolId(req);
  memoUpdate(() => { memoBiometricEnrollments = memoBiometricEnrollments.filter( (x: any) => !(x.personId === personId && x.schoolId === schoolId), ); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(BiometricEnrollmentEntity).delete({
        personId,
        schoolId,
      });
      console.log(`✅ Biometric enrollment deleted: ${personId} (school=${schoolId})`);
    } catch (e: any) {
      console.error("❌ BiometricEnrollment delete error:", e.message);
    }
  }
  res.json({ success: true });
});

// ── API: AI Homework Help ──────────────────────────────────────────────────
// ── Gemini model list with automatic fallback ──────────────────────────────
const GEMINI_MODELS = [
  "gemini-2.0-flash",
  "gemini-2.5-flash",
  "gemini-2.5-pro",
];

async function generateWithFallback(
  prompt: string,
  config = {},
): Promise<string> {
  const client = getGeminiClient();
  let lastError: any;

  for (const model of GEMINI_MODELS) {
    try {
      const response = await client.models.generateContent({
        model,
        contents: prompt,
        config: { temperature: 0.65, maxOutputTokens: 1024, ...config },
      });
      console.log(`✅ Gemini response from model: ${model}`);
      return response.text ?? "";
    } catch (err: any) {
      const msg = String(err?.message ?? "");
      const is503 = msg.includes("503") || msg.includes("UNAVAILABLE");
      const isQuota =
        msg.includes("429") ||
        msg.includes("RESOURCE_EXHAUSTED") ||
        msg.includes("quota");

      console.warn(`⚠️ Model ${model} failed: ${msg.slice(0, 100)}`);
      lastError = err;

      if (is503 || isQuota) continue; // try next model
      // 404 = model not available for this API key/version — try next
      if (msg.includes("404") || msg.includes("NOT_FOUND")) continue;
      throw err; // auth/bad-request — no point retrying
    }
  }

  // All models failed — give a clear user-facing message
  const msg = String(lastError?.message ?? "");
  if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED") || msg.includes("quota")) {
    throw new Error("AI quota reached for today. A template draft will be used instead.");
  }
  if (msg.includes("404") || msg.includes("NOT_FOUND")) {
    throw new Error("AI model not available. A template draft will be used instead.");
  }
  if (msg.includes("403") || msg.includes("API_KEY") || msg.includes("PERMISSION_DENIED")) {
    throw new Error("AI API key invalid or permission denied. Check your GEMINI_API_KEY in .env.");
  }
  // Strip any raw JSON blob from the message before surfacing it
  const cleanMsg = msg.replace(/\{.*\}/s, '').trim() || "AI service unavailable.";
  throw new Error(cleanMsg);
}

// ── API: AI Homework Help ──────────────────────────────────────────────────
app.post("/api/homework-help", async (req, res) => {
  try {
    const { question, subject, grade, history = [] } = req.body;
    if (!question) return res.status(400).json({ error: "Missing question" });

    const subjectLabel = subject || "general";
    const gradeLabel = grade || "Grade 7";

    const historyText = (history as { role: string; content: string }[])
      .map((m) => `${m.role === "user" ? "Student" : "Tutor"}: ${m.content}`)
      .join("\n");

    const systemPrompt = `You are MwanaLearn AI Tutor, a friendly and knowledgeable homework helper for African school students.

Student level: ${gradeLabel}
Subject: ${subjectLabel.charAt(0).toUpperCase() + subjectLabel.slice(1)}

Your teaching style:
- Always encourage and be positive — never make students feel bad for not knowing
- Explain concepts step by step with clear numbered steps
- Use simple language appropriate for ${gradeLabel}
- For maths/science: always show full working with each step labeled
- For essays: give structure (introduction, body, conclusion) with examples
- Use African contexts and examples where relevant (e.g. local currency ZMW/R, local geography, local history)
- End each response with a short encouraging note or a follow-up question to check understanding
- Format responses clearly using **bold** for key terms and numbered lists for steps
- Keep responses focused and not overly long — students need clarity not walls of text`;

    const fullPrompt = historyText
      ? `${systemPrompt}\n\nConversation so far:\n${historyText}\n\nStudent: ${question}\n\nTutor:`
      : `${systemPrompt}\n\nStudent: ${question}\n\nTutor:`;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      return res.json({
        text: `I'd love to help with your ${subjectLabel} question!\n\n**Your question:** ${question}\n\n**Answer:** To give you the best answer, please add your GEMINI_API_KEY to the .env file. Once set up, I can provide full step-by-step explanations!\n\nFor now, here's a tip: Break the problem into smaller parts and tackle each one step by step. You've got this! 💪`,
        mode: "fallback",
      });
    }

    const text = await generateWithFallback(fullPrompt, {
      temperature: 0.65,
      maxOutputTokens: 1024,
    });
    res.json({ text, mode: "ai" });
  } catch (err: any) {
    console.error("Homework help error:", err.message);
    const msg = String(err?.message ?? "");
    const isQuota =
      msg === "QUOTA_EXHAUSTED" ||
      msg.includes("429") ||
      msg.includes("RESOURCE_EXHAUSTED") ||
      msg.includes("quota");
    const is503 = msg.includes("503") || msg.includes("UNAVAILABLE");
    const userMsg = isQuota
      ? "You've reached the daily AI limit. Please try again tomorrow, or ask your admin to upgrade the Gemini API plan. 📅"
      : is503
        ? "The AI is currently busy — please try again in a few seconds. 🙏"
        : `AI error: ${msg}`;
    res.status(isQuota ? 429 : is503 ? 503 : 500).json({ error: userMsg });
  }
});

// ── API: AI Communication Draft ────────────────────────────────────────────
app.post("/api/communications/generate", async (req, res) => {
  try {
    const {
      studentName,
      parentName,
      category,
      tone,
      gradesSummary,
      attendanceSummary,
      teacherNotes,
    } = req.body;
    if (!studentName || !parentName || !category) {
      return res.status(400).json({ error: "Missing required parameters" });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      const fallback = buildFallbackDraft({ studentName, parentName, category, tone, gradesSummary, attendanceSummary, teacherNotes });
      return res.json({ text: fallback, mode: "fallback" });
    }

    try {
      const prompt = `Draft a professional parent email for:\nStudent: ${studentName}\nParent: ${parentName}\nCategory: ${category}\nTone: ${tone || "supportive"}\nGrades: ${gradesSummary}\nAttendance: ${attendanceSummary}\nNotes: ${teacherNotes}\n\nStart with "Subject: " then the body. Sign off as "The Teaching Team".`;
      const text = await generateWithFallback(prompt, { temperature: 0.7 });
      return res.json({ text, mode: "ai" });
    } catch (aiErr: any) {
      const msg = String(aiErr?.message ?? "");
      const isQuota  = msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED") || msg.includes("quota") || msg.includes("QUOTA_EXHAUSTED") || msg.includes("quota reached");
      const is503    = msg.includes("503") || msg.includes("UNAVAILABLE") || msg.includes("temporarily busy");
      const is404    = msg.includes("404") || msg.includes("NOT_FOUND") || msg.includes("not available");
      const isSoftFail = isQuota || is503 || is404;

      if (isSoftFail) {
        // AI unavailable — return a structured fallback draft so the user still gets a usable email
        const fallback = buildFallbackDraft({ studentName, parentName, category, tone, gradesSummary, attendanceSummary, teacherNotes });
        const warning = isQuota
          ? "AI quota reached for today. A template draft has been generated instead. Your Gemini API free-tier limit is exhausted — upgrade at https://ai.google.dev or try again tomorrow."
          : is404
            ? "AI model temporarily unavailable. A template draft has been generated instead."
            : "AI service is temporarily busy. A template draft has been generated instead.";
        return res.json({ text: fallback, mode: "fallback", warning });
      }
      throw aiErr; // unexpected error — rethrow to outer handler
    }
  } catch (err: any) {
    console.error("❌ communications/generate error:", err.message);
    // Strip any raw JSON blob — never expose internal API error bodies to the client
    const rawMsg = String(err?.message ?? "Draft generation failed.");
    const cleanMsg = rawMsg.replace(/\{[\s\S]*\}/g, '').trim() || "Draft generation failed. Please try again.";
    res.status(500).json({ error: cleanMsg });
  }
});

function buildFallbackDraft({ studentName, parentName, category, tone, gradesSummary, attendanceSummary, teacherNotes }: {
  studentName: string; parentName: string; category: string;
  tone?: string; gradesSummary?: string; attendanceSummary?: string; teacherNotes?: string;
}): string {
  const greeting = tone?.toLowerCase().includes("formal") ? "Dear" : "Dear";
  return `Subject: ${category} Update — ${studentName}

${greeting} ${parentName},

I hope this message finds you well. I am writing to provide you with an update regarding ${studentName}'s progress at school.

Academic Performance:
${gradesSummary || "Your child is making satisfactory progress across all subjects."}

Attendance:
${attendanceSummary || "Attendance has been consistent and regular."}

${teacherNotes ? `Additional Notes:\n${teacherNotes}\n` : ""}
Please do not hesitate to reach out if you have any questions or would like to schedule a meeting to discuss ${studentName}'s development further.

Warm regards,
The Teaching Team`;
}

// ── API: Hostel Allocations ────────────────────────────────────────────────
app.post("/api/hostel-allocations", async (req, res) => {
  const h = req.body;
  if (!h?.id)
    return res.status(400).json({ success: false, error: "Missing id" });
  memoUpdate(() => { memoHostelAllocations = memoHostelAllocations.filter((x: any) => x.id !== h.id); memoHostelAllocations.push(h); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(HostelAllocation).save({
        schoolId: getSchoolId(req),
        id: h.id,
        studentId: h.studentId,
        studentName: h.studentName,
        hostelName: h.hostelName,
        roomNumber: h.roomNumber,
        bedSlot: h.bedSlot || null,
        term: h.term,
        year: Number(h.year),
        fee: Number(h.fee) || 0,
        status: h.status || "Active",
        notes: h.notes || null,
        allocatedAt: h.allocatedAt ? new Date(h.allocatedAt) : new Date(),
        allocatedBy: h.allocatedBy || null,
      });
      console.log(
        `✅ Hostel allocation saved: ${h.studentName} → ${h.hostelName} ${h.roomNumber}`,
      );
    } catch (e: any) {
      console.error("❌ HostelAllocation save error:", e.message);
      return res.status(500).json({ success: false, error: e.message });
    }
  }
  res.json({ success: true, item: h });
});

app.delete("/api/hostel-allocations/:id", async (req, res) => {
  const { id } = req.params;
  const schoolId = getSchoolId(req);
  memoUpdate(() => { memoHostelAllocations = memoHostelAllocations.filter((x: any) => !(x.id === id && x.schoolId === schoolId)); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(HostelAllocation).delete({ id, schoolId });
    } catch (e: any) {
      console.error("❌ HostelAllocation delete error:", e.message);
    }
  }
  res.json({ success: true });
});

// ── API: Transport Routes ──────────────────────────────────────────────────
app.post("/api/transport-routes", async (req, res) => {
  const r = req.body;
  if (!r?.id)
    return res.status(400).json({ success: false, error: "Missing id" });
  memoUpdate(() => { memoTransportRoutes = memoTransportRoutes.filter((x: any) => x.id !== r.id); memoTransportRoutes.push(r); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(TransportRoute).save({
        schoolId: getSchoolId(req),
        id: r.id,
        routeName: r.routeName,
        driverName: r.driverName || null,
        vehicleReg: r.vehicleReg || null,
        capacity: Number(r.capacity) || 40,
        morningTime: r.morningTime || null,
        afternoonTime: r.afternoonTime || null,
        termFee: Number(r.termFee) || 0,
        status: r.status || "Active",
        stops: r.stops ? JSON.stringify(r.stops) : null,
        studentIds: r.studentIds ? JSON.stringify(r.studentIds) : null,
        notes: r.notes || null,
        createdAt: r.createdAt ? new Date(r.createdAt) : new Date(),
      });
      console.log(`✅ Transport route saved: ${r.routeName}`);
    } catch (e: any) {
      console.error("❌ TransportRoute save error:", e.message);
      return res.status(500).json({ success: false, error: e.message });
    }
  }
  res.json({ success: true, item: r });
});

app.delete("/api/transport-routes/:id", async (req, res) => {
  const { id } = req.params;
  const schoolId = getSchoolId(req);
  memoUpdate(() => { memoTransportRoutes = memoTransportRoutes.filter((x: any) => !(x.id === id && x.schoolId === schoolId)); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(TransportRoute).delete({ id, schoolId });
    } catch (e: any) {
      console.error("❌ TransportRoute delete error:", e.message);
    }
  }
  res.json({ success: true });
});

// ── API: Staff Attendance ──────────────────────────────────────────────────
app.post("/api/staff-attendance", async (req, res) => {
  const a = req.body;
  if (!a?.employeeId || !a?.date || !a?.status)
    return res
      .status(400)
      .json({ success: false, error: "Missing required fields" });
  memoUpdate(() => { memoStaffAttendance = memoStaffAttendance.filter((x: any) => x.id !== a.id); memoStaffAttendance.push(a); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(StaffAttendanceEntity).save({
        schoolId: getSchoolId(req),
        employeeId: a.employeeId,
        date: a.date,
        status: a.status,
        notes: a.notes || null,
      });
      console.log(`✅ Staff attendance saved for: ${a.employeeId}`);
    } catch (e: any) {
      console.error("❌ StaffAttendance save error:", e.message);
      return res.status(500).json({ success: false, error: e.message });
    }
  }
  res.json({ success: true, item: a });
});

app.delete("/api/staff-attendance/:id", async (req, res) => {
  const { id } = req.params;
  memoUpdate(() => { memoStaffAttendance = memoStaffAttendance.filter((x: any) => x.id !== id); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(StaffAttendanceEntity).delete({
        id: Number(id),
      });
    } catch (e: any) {
      console.error("❌ StaffAttendance delete error:", e.message);
    }
  }
  res.json({ success: true });
});

// ── API: Assets ────────────────────────────────────────────────────────────
app.post("/api/assets", async (req, res) => {
  const a = req.body;
  if (!a?.name || !a?.category || !a?.status || !a?.location)
    return res
      .status(400)
      .json({ success: false, error: "Missing required fields" });
  memoUpdate(() => { memoAssets = memoAssets.filter((x: any) => x.id !== a.id); memoAssets.push(a); });
  if (dbReady()) {
    try {
      // The frontend uses string IDs like "asset_1749123456789" for new records
      // and numeric string IDs (e.g. "42") for records that came from the DB.
      // Only pass a numeric id to TypeORM when the value is a valid integer —
      // passing NaN would cause every save to INSERT instead of UPDATE.
      const numericId =
        a.id && /^\d+$/.test(String(a.id)) ? Number(a.id) : undefined;
      const saved = await AppDataSource.getRepository(AssetEntity).save({
        schoolId: getSchoolId(req),
        ...(numericId !== undefined ? { id: numericId } : {}),
        name: a.name,
        category: a.category,
        serialNumber: a.serialNumber || null,
        purchaseDate: a.purchaseDate,
        purchasePrice: Number(a.purchasePrice) || 0,
        currentValue: Number(a.currentValue) || 0,
        status: a.status,
        location: a.location,
        assignedTo: a.assignedTo || null,
        notes: a.notes || null,
      });
      // Sync the in-memory record so its id matches the DB-assigned integer id.
      // This ensures future edits and deletes use the correct numeric id.
      const dbId = String(saved.id);
      if (dbId !== String(a.id)) {
        memoUpdate(() => { memoAssets = memoAssets.map((x: any) => x.id === a.id ? { ...x, id: dbId } : x, ); });
      }
      console.log(`✅ Asset saved: ${a.name} (db id=${saved.id})`);
      return res.json({ success: true, item: { ...a, id: dbId } });
    } catch (e: any) {
      console.error("❌ Asset save error:", e.message);
      return res.status(500).json({ success: false, error: e.message });
    }
  }
  res.json({ success: true, item: a });
});

app.delete("/api/assets/:id", async (req, res) => {
  const { id } = req.params;
  // Remove from in-memory store using string comparison (ids may be "asset_..." or numeric strings)
  memoUpdate(() => { memoAssets = memoAssets.filter((x: any) => String(x.id) !== id); });
  if (dbReady()) {
    // Only attempt DB delete when the id is a valid integer (DB-assigned)
    const numericId = /^\d+$/.test(id) ? Number(id) : null;
    if (numericId !== null) {
      try {
        await AppDataSource.getRepository(AssetEntity).delete({
          id: numericId,
        });
      } catch (e: any) {
        console.error("❌ Asset delete error:", e.message);
      }
    }
  }
  res.json({ success: true });
});

// ── API: Homework Library ──────────────────────────────────────────────────
app.post("/api/homework", async (req, res) => {
  const h = req.body;
  if (
    !h?.title ||
    !h?.subject ||
    !h?.gradeLevel ||
    !h?.teacherId ||
    !h?.dueDate
  ) {
    return res
      .status(400)
      .json({ success: false, error: "Missing required fields." });
  }
  memoUpdate(() => { memoHomework = memoHomework.filter((x: any) => x.id !== h.id); memoHomework.unshift(h); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(HomeworkItemEntity).save({
        schoolId: getSchoolId(req),
        id: h.id,
        title: h.title,
        description: h.description || null,
        subject: h.subject,
        gradeLevel: h.gradeLevel,
        teacherId: h.teacherId,
        teacherName: h.teacherName,
        centralAccountId: h.centralAccountId || null,
        dueDate: h.dueDate,
        fileUrl: h.fileUrl || null,
        fileType: h.fileType || null,
        fileName: h.fileName || null,
      });
      console.log(`✅ Homework saved: ${h.title}`);
    } catch (e: any) {
      console.error("❌ Homework save error:", e.message);
      return res.status(500).json({ success: false, error: e.message });
    }
  }
  res.json({ success: true, item: h });
});

app.delete("/api/homework/:id", async (req, res) => {
  const { id } = req.params;
  memoUpdate(() => { memoHomework = memoHomework.filter((x: any) => x.id !== id); });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(HomeworkItemEntity).delete({ id });
    } catch (e: any) {
      console.error("❌ Homework delete error:", e.message);
    }
  }
  res.json({ success: true });
});

// ── API: Bulk save passwords to school_settings ───────────────────────────
// Used by admin scripts to persist account passwords so they survive across browsers.
app.post('/api/save-passwords', async (req, res) => {
  await initDb();
  const { passwords } = req.body; // { "email": "password", ... }
  if (!passwords || typeof passwords !== 'object') {
    return res.status(400).json({ success: false, error: 'passwords object required' });
  }
  const schoolId = getSchoolId(req);
  if (!dbReady()) return res.json({ success: false, error: 'DB not available' });
  const results: any[] = [];
  for (const [email, password] of Object.entries(passwords)) {
    const pwKey = 'password:' + email.trim().toLowerCase();
    try {
      await AppDataSource.query(
        `INSERT INTO school_settings (schoolid, \`key\`, value, updatedBy) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value), updatedBy = VALUES(updatedBy)`,
        [schoolId, pwKey, password, 'admin-setup']
      );
      results.push({ email, saved: true });
      console.log(`✅ Password saved for ${email} in school ${schoolId}`);
    } catch (e: any) {
      console.error(`❌ Password save error for ${email}:`, e.message);
      results.push({ email, saved: false, error: e.message });
    }
  }
  res.json({ success: true, results });
});

// ── API: Account passwords (for seeding localStorage on any browser) ──────
// Returns a map of email → password for all accounts in this school.
// The frontend calls this on startup and seeds localStorage so login works.
app.get('/api/account-passwords', async (req, res) => {
  await initDb();
  const schoolId = getSchoolId(req);
  if (!dbReady()) return res.json({ success: true, passwords: {} });
  try {
    const rows = await AppDataSource.getRepository(SchoolSettings)
      .createQueryBuilder('s')
      .where('s.schoolid = :schoolId AND s.key LIKE :pattern', {
        schoolId,
        pattern: 'password:%',
      })
      .getMany();
    const passwords: Record<string, string> = {};
    rows.forEach(r => {
      const email = r.key.replace('password:', '');
      passwords[email] = r.value;
    });
    return res.json({ success: true, passwords });
  } catch (e: any) {
    console.error('❌ account-passwords error:', e.message);
    return res.json({ success: true, passwords: {} });
  }
});

// ── API: School identity (public) ──────────────────────────────────────────
// Returns the server's own SCHOOL_ID so single-school deployments
// don't need an explicit login step. The frontend calls this on startup.
app.get('/api/school-identity', (_req, res) => {
  res.json({
    schoolId:   ENV_SCHOOL_ID,
    schoolName: SCHOOL_NAME,
  });
});

// ── API: Schools Registry (platform-level, super admin only) ──────────────

// Helper: verify platform admin key from Authorization header
function isPlatformAdmin(req: any): boolean {
  const key = req.headers['x-platform-key'];
  const expected = process.env.PLATFORM_ADMIN_KEY || 'mwanalearn-platform-admin';
  return key === expected;
}

// GET /api/schools — list all registered schools
app.get('/api/schools', async (req, res) => {
  await initDb();
  if (!isPlatformAdmin(req)) return res.status(403).json({ success: false, error: 'Platform admin access required.' });
  if (dbReady()) {
    try {
      const schools = await AppDataSource.getRepository(SchoolEntity).find({ order: { createdAt: 'DESC' } });
      // Mask passwordHash before sending
      const safe = schools.map(({ passwordHash: _ph, ...s }) => s);
      return res.json({ success: true, schools: safe });
    } catch (e: any) { console.error('❌ Schools list error:', e.message); }
  }
  res.json({ success: true, schools: [] });
});

// POST /api/schools — register a new school
app.post('/api/schools', async (req, res) => {
  await initDb();
  if (!isPlatformAdmin(req)) return res.status(403).json({ success: false, error: 'Platform admin access required.' });
  const { id, name, address, phone, email, principalName, plan, password, createdBy, notes } = req.body;
  if (!id || !name || !password) return res.status(400).json({ success: false, error: 'id, name and password are required.' });
  // id must be a valid slug
  if (!/^[a-z0-9-]+$/.test(id)) return res.status(400).json({ success: false, error: 'id must be lowercase letters, numbers and hyphens only.' });
  if (dbReady()) {
    try {
      const existing = await AppDataSource.getRepository(SchoolEntity).findOneBy({ id });
      if (existing) return res.status(409).json({ success: false, error: `School with id "${id}" already exists.` });
      const school = AppDataSource.getRepository(SchoolEntity).create({
        id, name, address, phone, email, principalName,
        plan: plan || 'trial',
        status: 'active',
        passwordHash: hashPassword(password),
        createdBy: createdBy || 'Platform Admin',
        notes: notes || null,
      });
      await AppDataSource.getRepository(SchoolEntity).save(school);
      const { passwordHash: _ph, ...safe } = school as any;
      console.log(`✅ School registered: ${id} — ${name}`);
      return res.json({ success: true, school: safe });
    } catch (e: any) { console.error('❌ School create error:', e.message); return res.status(500).json({ success: false, error: e.message }); }
  }
  res.status(503).json({ success: false, error: 'Database not available.' });
});

// PATCH /api/schools/:id — update plan / status / details
app.patch('/api/schools/:id', async (req, res) => {
  await initDb();
  if (!isPlatformAdmin(req)) return res.status(403).json({ success: false, error: 'Platform admin access required.' });
  const { id } = req.params;
  if (!dbReady()) return res.status(503).json({ success: false, error: 'Database not available.' });
  try {
    const school = await AppDataSource.getRepository(SchoolEntity).findOneBy({ id });
    if (!school) return res.status(404).json({ success: false, error: 'School not found.' });
    const { name, address, phone, email, principalName, plan, planExpiry, status, password, notes } = req.body;
    if (name)          school.name          = name;
    if (address)       school.address       = address;
    if (phone)         school.phone         = phone;
    if (email)         school.email         = email;
    if (principalName) school.principalName = principalName;
    if (plan)          school.plan          = plan;
    if (planExpiry)    school.planExpiry    = planExpiry;
    if (status)        school.status        = status;
    if (password)      school.passwordHash  = hashPassword(password);
    if (notes)         school.notes         = notes;
    await AppDataSource.getRepository(SchoolEntity).save(school);
    const { passwordHash: _ph, ...safe } = school as any;
    console.log(`✅ School updated: ${id}`);
    return res.json({ success: true, school: safe });
  } catch (e: any) { console.error('❌ School update error:', e.message); return res.status(500).json({ success: false, error: e.message }); }
});

// DELETE /api/schools/:id — remove school (does NOT delete scoped data)
app.delete('/api/schools/:id', async (req, res) => {
  await initDb();
  if (!isPlatformAdmin(req)) return res.status(403).json({ success: false, error: 'Platform admin access required.' });
  const { id } = req.params;
  if (id === 'default' || id === ENV_SCHOOL_ID) return res.status(400).json({ success: false, error: 'Cannot delete the active platform school.' });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(SchoolEntity).delete({ id });
      console.log(`✅ School deleted from registry: ${id}`);
      return res.json({ success: true });
    } catch (e: any) { console.error('❌ School delete error:', e.message); return res.status(500).json({ success: false, error: e.message }); }
  }
  res.status(503).json({ success: false, error: 'Database not available.' });
});

// POST /api/schools/login — school authenticates and receives its schoolId
// The frontend then sends X-School-ID: <id> on all subsequent requests.
app.post('/api/schools/login', async (req, res) => {
  await initDb();
  let { id, password } = req.body;
  if (!id || !password) return res.status(400).json({ success: false, error: 'id and password are required.' });

  // Accept email-format IDs: admin@mufakose1.mwanalearn  →  mufakose1
  // Also accept plain slugs: mufakose1
  if (typeof id === 'string' && id.includes('@')) {
    // Extract the part between @ and the first dot (the school slug)
    const afterAt = id.split('@')[1] || '';
    const slug = afterAt.split('.')[0];
    if (slug) id = slug;
  }
  id = (id as string).toLowerCase().trim();

  if (!dbReady()) {
    // Fallback: allow env-configured school with env password
    if (id === ENV_SCHOOL_ID && password === (process.env.SCHOOL_PASS || 'admin')) {
      return res.json({ success: true, schoolId: id, name: SCHOOL_NAME, plan: 'standard', status: 'active' });
    }
    return res.status(401).json({ success: false, error: 'Invalid credentials or DB not available.' });
  }
  try {
    // Try by slug id first, then by registered email field
    let school = await AppDataSource.getRepository(SchoolEntity).findOneBy({ id });
    if (!school) {
      // Also try matching by the school's registered email (exact match)
      const all = await AppDataSource.getRepository(SchoolEntity).find();
      school = all.find(s => s.email && s.email.toLowerCase() === req.body.id?.toLowerCase()) || null;
    }
    if (!school) return res.status(401).json({ success: false, error: 'School not found. Use your school ID (e.g. mufakose1) or admin email.' });
    if (!checkPassword(password, school.passwordHash)) return res.status(401).json({ success: false, error: 'Incorrect password.' });
    if (school.status !== 'active') return res.status(403).json({ success: false, error: `School account is ${school.status}. Contact the platform administrator.` });
    // Check plan expiry
    if (school.planExpiry && school.planExpiry < new Date().toISOString().slice(0, 10)) {
      return res.status(403).json({ success: false, error: 'Subscription expired. Contact the platform administrator to renew.' });
    }
    console.log(`✅ School login: ${school.id} — ${school.name}`);
    return res.json({
      success: true,
      schoolId: school.id,
      name: school.name,
      plan: school.plan,
      planExpiry: school.planExpiry || null,
      status: school.status,
    });
  } catch (e: any) { console.error('❌ School login error:', e.message); return res.status(500).json({ success: false, error: e.message }); }
});

// GET /api/schools/:id/stats — live student/staff counts for a school
app.get('/api/schools/:id/stats', async (req, res) => {
  await initDb();
  if (!isPlatformAdmin(req)) return res.status(403).json({ success: false, error: 'Platform admin access required.' });
  const { id } = req.params;
  if (!dbReady()) return res.json({ success: true, studentCount: 0, staffCount: 0, source: 'unavailable' });
  try {
    const studentCount = await AppDataSource.getRepository(Student).count({ where: { schoolId: id } });
    const staffCount   = await AppDataSource.getRepository(UserAccount).count({ where: { schoolId: id } });
    // Keep the registry counts in sync
    await AppDataSource.getRepository(SchoolEntity).update(id, { studentCount, staffCount });
    return res.json({ success: true, schoolId: id, studentCount, staffCount, source: 'mysql' });
  } catch (e: any) { return res.status(500).json({ success: false, error: e.message }); }
});

// ── Health check ───────────────────────────────────────────────────────────
app.get("/api/health", (_req, res) =>
  res.json({
    status: "healthy",
    dbConnected: isConnected,
    time: new Date().toISOString(),
  }),
);

// ── API: Database Viewer ────────────────────────────────────────────────────
// Generic helper: query a table with optional search + pagination
async function dbViewQuery(
  tableName: string,
  searchColumns: string[],
  req: any,
  res: any,
  inMemoryFallback: () => any[],
) {
  const page = Math.max(1, parseInt(req.query.page || "1"));
  const limit = Math.min(100, parseInt(req.query.limit || "20"));
  const search = (req.query.search || "").trim();
  const offset = (page - 1) * limit;

  // ── DB path ────────────────────────────────────────────────────────────
  if (dbReady()) {
    try {
      const repo = AppDataSource.query.bind(AppDataSource);

      // Build WHERE clause
      let where = "";
      const params: string[] = [];
      if (search && searchColumns.length) {
        const parts = searchColumns.map((c) => `\`${c}\` LIKE ?`);
        where = "WHERE " + parts.join(" OR ");
        searchColumns.forEach(() => params.push(`%${search}%`));
      }

      const countRows = await AppDataSource.query(
        `SELECT COUNT(*) as cnt FROM \`${tableName}\` ${where}`,
        params,
      );
      const total = parseInt(countRows[0]?.cnt || "0");

      const rows = await AppDataSource.query(
        `SELECT * FROM \`${tableName}\` ${where} LIMIT ? OFFSET ?`,
        [...params, limit, offset],
      );

      // Get column names from information_schema
      const colMeta = await AppDataSource.query(
        `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? ORDER BY ORDINAL_POSITION`,
        [tableName],
      );
      const columns = colMeta.map((c: any) => c.COLUMN_NAME);

      return res.json({ rows, total, columns, source: "mysql" });
    } catch (e: any) {
      // fall through to in-memory
    }
  }

  // ── In-memory fallback ─────────────────────────────────────────────────
  let all = inMemoryFallback();
  if (search) {
    const q = search.toLowerCase();
    all = all.filter((r) =>
      Object.values(r).some((v) =>
        String(v ?? "")
          .toLowerCase()
          .includes(q),
      ),
    );
  }
  const total = all.length;
  const rows = all.slice(offset, offset + limit);
  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
  return res.json({ rows, total, columns, source: "memory" });
}

app.get("/api/db-view/students", (req, res) =>
  dbViewQuery(
    "students",
    ["id", "name", "gradelevel", "gender", "parentname"],
    req,
    res,
    () => memoStudents,
  ),
);

app.get("/api/db-view/attendance", (req, res) =>
  dbViewQuery(
    "attendance",
    ["id", "studentid", "status"],
    req,
    res,
    () => memoAttendance ?? [],
  ),
);

app.get("/api/db-view/biometric_enrollments", (req, res) =>
  dbViewQuery(
    "biometric_enrollments",
    ["personId", "personName", "personType", "gradeOrDepartment", "enrolledBy"],
    req,
    res,
    () => memoBiometricEnrollments,
  ),
);

app.get("/api/db-view/biometric_records", (req, res) =>
  dbViewQuery(
    "biometric_records",
    ["personId", "personName", "status", "mode"],
    req,
    res,
    () =>
      memoBiometricEnrollments.map((e: any) => ({
        personId: e.personId,
        personName: e.personName,
        personType: e.personType,
        enrolledModes: e.enrolledModes,
        enrolledAt: e.enrolledAt,
        active: e.active,
      })),
  ),
);

app.get("/api/db-view/grades", (req, res) =>
  dbViewQuery(
    "grades",
    ["id", "studentid", "subject", "term"],
    req,
    res,
    () => memoGrades ?? [],
  ),
);

app.get("/api/db-view/exam_results", (req, res) =>
  dbViewQuery(
    "exam_results",
    ["id", "studentid", "subject", "grade"],
    req,
    res,
    () => memoExamResults ?? [],
  ),
);

app.get("/api/db-view/users", (req, res) =>
  dbViewQuery("user_accounts", ["id", "name", "role", "email"], req, res, () =>
    (memoAccounts ?? []).map((u: any) => {
      // strip password from viewer
      const { password, ...safe } = u;
      return safe;
    }),
  ),
);

app.get("/api/db-view/payroll", (req, res) =>
  dbViewQuery(
    "payroll_records",
    ["id", "employeeid", "employeename", "month"],
    req,
    res,
    () => memoPayrollRecords ?? [],
  ),
);

app.get("/api/db-view/library", (req, res) =>
  dbViewQuery(
    "library_books",
    ["id", "title", "author", "isbn"],
    req,
    res,
    () => memoLibraryBooks ?? [],
  ),
);

app.get("/api/db-view/notices", (req, res) =>
  dbViewQuery(
    "notices",
    ["id", "title", "category", "author"],
    req,
    res,
    () => memoNotices ?? [],
  ),
);

app.get("/api/db-view/lesson_plans", (req, res) =>
  dbViewQuery(
    "lesson_plans",
    ["id", "subject", "teacher", "gradeLevel"],
    req,
    res,
    () => memoLessonPlans ?? [],
  ),
);

app.get("/api/db-view/notifications", (req, res) =>
  dbViewQuery(
    "notification_logs",
    ["id", "recipientName", "channel", "status"],
    req,
    res,
    () => memoNotificationLogs ?? [],
  ),
);

app.get("/api/db-view/assets", (req, res) =>
  dbViewQuery(
    "assets",
    [
      "id",
      "name",
      "category",
      "serialNumber",
      "status",
      "location",
      "assignedTo",
    ],
    req,
    res,
    () => memoAssets ?? [],
  ),
);

// Schools registry — platform-level table (no per-school scoping needed)
app.get('/api/db-view/schools', async (req, res) => {
  if (dbReady()) {
    try {
      const page   = Math.max(1, parseInt((req.query.page  as string) || '1'));
      const limit  = Math.min(100, parseInt((req.query.limit as string) || '20'));
      const search = ((req.query.search as string) || '').trim();
      const offset = (page - 1) * limit;

      const searchCols = ['id', 'name', 'email', 'principalname', 'plan', 'status'];
      let where = '';
      const params: any[] = [];
      if (search && searchCols.length) {
        const parts = searchCols.map(c => `\`${c}\` LIKE ?`);
        where = 'WHERE ' + parts.join(' OR ');
        searchCols.forEach(() => params.push(`%${search}%`));
      }

      const countRows = await AppDataSource.query(
        `SELECT COUNT(*) as cnt FROM \`schools\` ${where}`, params
      );
      const total = parseInt(countRows[0]?.cnt || '0');

      // Fetch rows but mask passwordHash
      const rows = await AppDataSource.query(
        `SELECT id, name, email, phone, address, principalName, plan, planExpiry, status, studentCount, staffCount, createdAt, createdBy, notes FROM \`schools\` ${where} LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      );

      const columns = ['id','name','email','phone','address','principalName','plan','planExpiry','status','studentCount','staffCount','createdAt','createdBy','notes'];
      return res.json({ rows, total, columns, source: 'mysql' });
    } catch (e: any) {
      console.error('❌ db-view/schools error:', e.message);
    }
  }
  // Fallback: return from in-memory (mask password)
  const safeSchools = await (async () => {
    if (dbReady()) return [];
    // Not DB-ready — can't show much
    return [];
  })();
  res.json({ rows: safeSchools, total: safeSchools.length, columns: ['id','name','plan','status'], source: 'memory' });
});

// ── Vite / Static ──────────────────────────────────────────────────────────
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) =>
      res.sendFile(path.join(distPath, "index.html")),
    );
  }

  // ── Connect to DB BEFORE accepting requests ──────────────────────────────
  await initDb();

  const activePort = await getAvailablePort(PORT || DEFAULT_PORT);
  if (activePort !== PORT) {
    console.warn(
      `Port ${PORT} was in use. Starting server on available port ${activePort} instead.`,
    );
  }

  app.listen(activePort, "0.0.0.0", () => {
    console.log(`MwanaLearn server running on http://localhost:${activePort}`);
    console.log(
      `Database: ${isConnected ? "✅ MySQL (XAMPP) connected" : "⚠️  In-memory fallback"}`,
    );
  });
}

setupVite();
