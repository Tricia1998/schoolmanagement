import 'reflect-metadata';
import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { AppDataSource, initializeDatabase } from "./db";
import {
  Student, Assignment, Grade, Attendance, Communication, UserAccount, ECDItem,
  ExamResult, TimetablePeriod, LibraryBook, PastPaper, PracticeQuestion,
  LessonPlan, Notice, PayrollRecord, NotificationTemplate, NotificationLog,
  BiometricEnrollment as BiometricEnrollmentEntity,
  SchoolSettings, HostelAllocation, TransportRoute,
  StaffAttendance as StaffAttendanceEntity,
  Asset as AssetEntity,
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
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

const PORT = parseInt(process.env.PORT || '3000');

// ── Database connection state ──────────────────────────────────────────────
let isConnected = false;
let connErrorMsg = "";

// ── In-memory fallback store ───────────────────────────────────────────────
let memoStudents       = [...INITIAL_STUDENTS];
let memoAssignments    = [...INITIAL_ASSIGNMENTS];
let memoGrades         = [...INITIAL_GRADES];
let memoAttendance     = [...INITIAL_ATTENDANCE];
let memoCommunications = [...INITIAL_COMMUNICATIONS];

// Only the Super Admin account is seeded — all other accounts are created by admins
let memoAccounts: any[] = [
  {
    id: 'acc_superadmin',
    name: 'Super Admin',
    role: 'Super Admin',
    initials: 'SA',
    avatarColor: 'bg-fuchsia-700 text-white ring-2 ring-fuchsia-300',
    email: 'admin@admin.com',
  },
];

// ECD Items in-memory store
let memoECDItems: any[] = [];

// New module in-memory stores
let memoExamResults: any[]           = [];
let memoTimetablePeriods: any[]      = [];
let memoLibraryBooks: any[]          = [];
let memoPastPapers: any[]            = [];
let memoPracticeQuestions: any[]     = [];
let memoLessonPlans: any[]           = [];
let memoNotices: any[]               = [];
let memoPayrollRecords: any[]        = [];
let memoNotificationTemplates: any[] = [];
let memoNotificationLogs: any[]      = [];
let memoBiometricEnrollments: any[]  = [];
let memoHostelAllocations: any[]     = [];
let memoTransportRoutes: any[]       = [];
let memoStaffAttendance: any[]       = [];
let memoAssets: any[]                = [];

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
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'mwanalearn',
    error: connErrorMsg || null,
  });
});

// ── API: Configure DB ──────────────────────────────────────────────────────
app.post("/api/config-db", async (req, res) => {
  try {
    const { host, port, user, password, database } = req.body;
    if (host)     process.env.DB_HOST = host;
    if (port)     process.env.DB_PORT = String(port);
    if (user)     process.env.DB_USER = user;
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
app.get("/api/load-all", async (_req, res) => {
  await initDb();

  let students       = memoStudents;
  let assignments    = memoAssignments;
  let grades         = memoGrades;
  let attendance     = memoAttendance;
  let communications = memoCommunications;
  let accounts       = memoAccounts;
  let ecdItems       = memoECDItems;

  if (dbReady()) {
    try {
      const dbStudents       = await AppDataSource.getRepository(Student).find();
      const dbAssignments    = await AppDataSource.getRepository(Assignment).find();
      const dbGrades         = await AppDataSource.getRepository(Grade).find();
      const dbAttendance     = await AppDataSource.getRepository(Attendance).find();
      const dbCommunications = await AppDataSource.getRepository(Communication).find();
      const dbAccounts       = await AppDataSource.getRepository(UserAccount).find();
      const dbECDItems       = await AppDataSource.getRepository(ECDItem).find();

      // Always use DB data when connected — even if empty
      students = dbStudents.map(s => ({
        id: s.id,
        name: s.name,
        gradeLevel: s.gradeLevel,
        gender: s.gender,
        parentName: s.parentName || '',
        parentEmail: s.parentEmail || '',
        parentPhone: s.parentPhone || '',
        totalFees: Number(s.totalFees),
        paidFees: Number(s.paidFees),
        status: s.status as any,
        medicalConditions: s.medicalConditions || '',
        allergies: s.allergies || '',
        emergencyContact: s.emergencyContact || '',
      }));

      assignments = dbAssignments.map(a => ({
        id: a.id,
        subject: a.subject as any,
        title: a.title,
        dueDate: a.duedate instanceof Date ? a.duedate.toISOString().slice(0, 10) : String(a.duedate),
        maxPoints: Number(a.maxpoints),
      }));

      grades = dbGrades.map(g => ({
        studentId: g.studentId,
        assignmentId: g.assignmentId,
        score: Number(g.score),
      }));

      attendance = dbAttendance.map(a => ({
        id: a.id,
        studentId: a.studentId,
        date: a.date instanceof Date ? a.date.toISOString().slice(0, 10) : String(a.date),
        status: a.status as any,
        notes: a.notes || '',
      }));

      communications = dbCommunications.map(c => ({
        id: c.id,
        studentId: c.studentId,
        studentName: c.studentName || '',
        recipientName: c.recipientName || '',
        recipientEmail: c.recipientEmail || '',
        subject: c.subject || '',
        body: c.body || '',
        sentAt: c.sentat instanceof Date ? c.sentat.toISOString() : String(c.sentat),
        category: c.category as any,
        tone: c.tone as any,
      }));

      // Always include Super Admin even if DB accounts are empty
      const dbMapped = dbAccounts.map(a => ({
        id: a.id,
        name: a.name,
        role: a.role as any,
        initials: a.initials || '',
        avatarColor: a.avatarColor || '',
        email: a.email,
        linkedStudentId: a.linkedStudentId,
        subjectArea: a.subjectArea,
        employeeProfile: a.employeeProfile ? JSON.parse(a.employeeProfile) : undefined,
        // Subscription fields — must be forwarded so expiry checks work client-side
        accountType: (a as any).accountType || undefined,
        subscriptionPlan: (a as any).subscriptionPlan || undefined,
        subscriptionExpiry: (a as any).subscriptionExpiry
          ? ((a as any).subscriptionExpiry instanceof Date
              ? (a as any).subscriptionExpiry.toISOString().slice(0, 10)
              : String((a as any).subscriptionExpiry).slice(0, 10))
          : undefined,
        registeredAt: (a as any).registeredAt
          ? ((a as any).registeredAt instanceof Date
              ? (a as any).registeredAt.toISOString()
              : String((a as any).registeredAt))
          : undefined,
      }));
      // Merge: DB accounts take priority; ensure Super Admin is always present
      const hasSuperAdmin = dbMapped.some(a => a.id === 'acc_superadmin');
      const merged = hasSuperAdmin ? dbMapped : [...memoAccounts, ...dbMapped];
      // Deduplicate by ID — DB copy always wins (appears later)
      const seenIds = new Set<string>();
      accounts = [...merged].reverse().filter(a => {
        if (seenIds.has(a.id)) return false;
        seenIds.add(a.id);
        return true;
      }).reverse();

      ecdItems = dbECDItems.map(e => ({
        id: e.id,
        name: e.label,
        category: e.category,
        imageUrl: e.emoji,
        description: e.description,
        funFact: e.funFact || '',
      }));

      // ── New tables ───────────────────────────────────────────────────────
      const dbExamResults       = await AppDataSource.getRepository(ExamResult).find();
      const dbTimetablePeriods  = await AppDataSource.getRepository(TimetablePeriod).find();
      const dbLibraryBooks      = await AppDataSource.getRepository(LibraryBook).find();
      const dbPastPapers        = await AppDataSource.getRepository(PastPaper).find();
      const dbPracticeQuestions = await AppDataSource.getRepository(PracticeQuestion).find();
      const dbLessonPlans       = await AppDataSource.getRepository(LessonPlan).find();
      const dbNotices           = await AppDataSource.getRepository(Notice).find();
      const dbPayrollRecords    = await AppDataSource.getRepository(PayrollRecord).find();
      const dbNotifTemplates    = await AppDataSource.getRepository(NotificationTemplate).find();
      const dbNotifLogs         = await AppDataSource.getRepository(NotificationLog).find();

      memoExamResults = dbExamResults.map(r => ({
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
        remarks: r.remarks || '',
        teacherName: r.teacherName || '',
      }));

      memoTimetablePeriods = dbTimetablePeriods.map(p => ({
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

      memoLibraryBooks = dbLibraryBooks.map(b => ({
        id: b.id,
        title: b.title,
        author: b.author,
        isbn: b.isbn || '',
        category: b.category,
        copies: b.copies,
        available: b.available,
        borrowerId: b.borrowerId || '',
        borrowerName: b.borrowerName || '',
        borrowDate: b.borrowDate ? (b.borrowDate instanceof Date ? b.borrowDate.toISOString().slice(0,10) : String(b.borrowDate)) : '',
        dueDate: b.dueDate ? (b.dueDate instanceof Date ? b.dueDate.toISOString().slice(0,10) : String(b.dueDate)) : '',
      }));

      memoPastPapers = dbPastPapers.map(p => ({
        id:          p.id,
        title:       p.title,
        subject:     p.subject,
        examType:    p.examType,
        year:        p.year,
        term:        p.term || '',
        class:       p.gradeClass || '',
        fileUrl:     p.fileUrl || '',
        fileSize:    Number(p.fileSize) || 0,
        uploadedBy:  p.uploadedBy || '',
        uploadedAt:  p.uploadedAt instanceof Date ? p.uploadedAt.toISOString().slice(0,10) : String(p.uploadedAt),
        downloads:   p.downloads,
      }));

      memoPracticeQuestions = dbPracticeQuestions.map(q => ({
        id: q.id,
        subject: q.subject,
        topic: q.topic,
        difficulty: q.difficulty,
        question: q.question,
        options: typeof q.options === 'string' ? JSON.parse(q.options) : q.options,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation || '',
        createdBy: q.createdBy || '',
        createdAt: q.createdAt instanceof Date ? q.createdAt.toISOString() : String(q.createdAt),
      }));

      memoLessonPlans = dbLessonPlans.map(l => ({
        id: l.id,
        subject: l.subject,
        topic: l.topic,
        gradeLevel: l.gradeLevel,
        objectives: l.objectives,
        materials: l.materials || '',
        activities: l.activities,
        assessment: l.assessment || '',
        duration: l.duration,
        createdBy: l.createdBy || '',
        createdAt: l.createdAt instanceof Date ? l.createdAt.toISOString() : String(l.createdAt),
      }));

      memoNotices = dbNotices.map(n => ({
        id:             n.id,
        title:          n.title,
        body:           n.body,
        category:       n.category,
        targetAudience: n.targetAudience,
        targetGrade:    n.targetGrade || '',
        startDate:      n.startDate instanceof Date ? n.startDate.toISOString().slice(0,10) : String(n.startDate),
        endDate:        n.endDate instanceof Date ? n.endDate.toISOString().slice(0,10) : String(n.endDate),
        priority:       n.priority || 'Normal',
        pinned:         n.pinned === 1,
        createdBy:      n.createdBy || '',
        createdAt:      n.createdAt instanceof Date ? n.createdAt.toISOString() : String(n.createdAt),
      }));

      memoPayrollRecords = dbPayrollRecords.map(p => ({
        id: p.id,
        employeeId: p.employeeId,
        employeeName: p.employeeName,
        period: p.period,
        amount: Number(p.amount),
        paymentDate: p.paymentDate instanceof Date ? p.paymentDate.toISOString().slice(0,10) : String(p.paymentDate),
        status: p.status,
        method: p.method || '',
        notes: p.notes || '',
      }));

      memoNotificationTemplates = dbNotifTemplates.map(t => ({
        id: t.id,
        name: t.name,
        type: t.type,
        subject: t.subject || '',
        message: t.message,
        targetAudience: t.targetAudience,
      }));

      memoNotificationLogs = dbNotifLogs.map(l => ({
        id: l.id,
        templateId: l.templateId,
        templateName: l.templateName,
        recipient: l.recipient,
        channel: l.channel,
        sentAt: l.sentAt instanceof Date ? l.sentAt.toISOString() : String(l.sentAt),
        status: l.status,
        error: l.error || '',
      }));

      // Load biometric enrollments
      const dbBiometricEnrollments = await AppDataSource.getRepository(BiometricEnrollmentEntity).find();
      memoBiometricEnrollments = dbBiometricEnrollments.map(e => ({
        personId:           e.personId,
        personName:         e.personName,
        personType:         e.personType,
        gradeOrDepartment:  e.gradeOrDepartment || '',
        enrolledModes:      JSON.parse(e.enrolledModes || '[]'),
        enrolledAt:         e.enrolledAt || '',
        enrolledBy:         e.enrolledBy || '',
        active:             e.active === 1,
        notes:              e.notes || '',
        facePhoto:          e.facePhoto || undefined,
        faceDescriptor:     e.faceDescriptor ? JSON.parse(e.faceDescriptor) : undefined,
      }));

      // Load hostel allocations
      const dbHostel = await AppDataSource.getRepository(HostelAllocation).find();
      memoHostelAllocations = dbHostel.map(h => ({
        id: h.id, studentId: h.studentId, studentName: h.studentName,
        hostelName: h.hostelName, roomNumber: h.roomNumber, bedSlot: h.bedSlot || '',
        term: h.term, year: h.year, fee: Number(h.fee),
        status: h.status, notes: h.notes || '',
        allocatedAt: h.allocatedAt instanceof Date ? h.allocatedAt.toISOString().slice(0,10) : String(h.allocatedAt),
        allocatedBy: h.allocatedBy || '',
      }));

      // Load transport routes
      const dbTransport = await AppDataSource.getRepository(TransportRoute).find();
      memoTransportRoutes = dbTransport.map(r => ({
        id: r.id, routeName: r.routeName, driverName: r.driverName || '',
        vehicleReg: r.vehicleReg || '', capacity: r.capacity,
        morningTime: r.morningTime || '', afternoonTime: r.afternoonTime || '',
        termFee: Number(r.termFee), status: r.status,
        stops: r.stops ? JSON.parse(r.stops) : [],
        studentIds: r.studentIds ? JSON.parse(r.studentIds) : [],
        notes: r.notes || '',
        createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString().slice(0,10) : String(r.createdAt),
      }));
      
      // Load staff attendance
      const dbStaffAttendance = await AppDataSource.getRepository(StaffAttendanceEntity).find();
      memoStaffAttendance = dbStaffAttendance.map(a => ({
        id: String(a.id),
        employeeId: a.employeeId,
        date: a.date instanceof Date ? a.date.toISOString().slice(0,10) : String(a.date),
        status: a.status,
        notes: a.notes || '',
        createdAt: a.createdAt instanceof Date ? a.createdAt.toISOString() : String(a.createdAt),
      }));
      
      // Load assets
      const dbAssets = await AppDataSource.getRepository(AssetEntity).find();
      memoAssets = dbAssets.map(a => ({
        id: String(a.id),
        name: a.name,
        category: a.category,
        serialNumber: a.serialNumber || '',
        purchaseDate: a.purchaseDate instanceof Date ? a.purchaseDate.toISOString().slice(0,10) : String(a.purchaseDate),
        purchasePrice: Number(a.purchasePrice),
        currentValue: Number(a.currentValue),
        status: a.status,
        location: a.location,
        assignedTo: a.assignedTo || '',
        notes: a.notes || '',
        createdAt: a.createdAt instanceof Date ? a.createdAt.toISOString() : String(a.createdAt),
      }));

      // Sync in-memory stores with DB data so writes stay consistent
      memoStudents       = students as any;
      memoAssignments    = assignments as any;
      memoGrades         = grades as any;
      memoAttendance     = attendance as any;
      memoCommunications = communications as any;
      memoAccounts       = accounts;
      memoECDItems       = ecdItems;

    } catch (dbErr: any) {
      console.error("❌ load-all DB query error:", dbErr.message);
    }
  }

  res.json({
    connected: isConnected,
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'mwanalearn',
    students,
    assignments,
    grades,
    attendance,
    communications,
    accounts,
    ecdItems,
    examResults:           memoExamResults,
    timetablePeriods:      memoTimetablePeriods,
    libraryBooks:          memoLibraryBooks,
    pastPapers:            memoPastPapers,
    practiceQuestions:     memoPracticeQuestions,
    lessonPlans:           memoLessonPlans,
    notices:               memoNotices,
    payrollRecords:        memoPayrollRecords,
    notificationTemplates: memoNotificationTemplates,
    notificationLogs:      memoNotificationLogs,
    biometricEnrollments:  memoBiometricEnrollments,
    hostelAllocations:     memoHostelAllocations,
    transportRoutes:       memoTransportRoutes,
    staffAttendance:       memoStaffAttendance,
    assets:                memoAssets,
  });
});

// ── API: Students ──────────────────────────────────────────────────────────
app.post("/api/students", async (req, res) => {
  const s = req.body;
  const totalFees = s.totalFees !== undefined ? Number(s.totalFees) : 0;
  const paidFees  = s.paidFees  !== undefined ? Number(s.paidFees)  : 0;
  const item = { ...s, totalFees, paidFees };

  memoStudents = memoStudents.filter((x: any) => x.id !== s.id);
  memoStudents.push(item);

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(Student).save({
        id: s.id,
        name: s.name,
        gradeLevel: s.gradeLevel,
        gender: s.gender,
        parentName: s.parentName || null,
        parentEmail: s.parentEmail || null,
        parentPhone: s.parentPhone || null,
        totalFees,
        paidFees,
        status: s.status || 'Active',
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
  memoStudents = memoStudents.filter((x: any) => x.id !== id);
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

// ── API: Assignments ───────────────────────────────────────────────────────
app.post("/api/assignments", async (req, res) => {
  const a = req.body;
  memoAssignments = memoAssignments.filter((x: any) => x.id !== a.id);
  memoAssignments.push(a);

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(Assignment).save({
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
  memoAssignments = memoAssignments.filter((x: any) => x.id !== id);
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
  memoGrades = memoGrades.filter((x: any) => !(x.studentId === g.studentId && x.assignmentId === g.assignmentId));
  memoGrades.push(g);

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(Grade).save({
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
  memoGrades = memoGrades.filter((x: any) => !(x.studentId === studentId && x.assignmentId === assignmentId));
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(Grade).delete({ studentId, assignmentId });
    } catch (e: any) {
      console.error("❌ Grade delete error:", e.message);
    }
  }
  res.json({ success: true });
});

// ── API: Attendance ────────────────────────────────────────────────────────
app.post("/api/attendance", async (req, res) => {
  const att = req.body;
  memoAttendance = memoAttendance.filter((x: any) => x.id !== att.id);
  memoAttendance.push(att);

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(Attendance).save({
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
  memoAttendance = memoAttendance.filter((x: any) => x.id !== id);
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(Attendance).delete({ id });
    } catch (e: any) {
      console.error("❌ Attendance delete error:", e.message);
    }
  }
  res.json({ success: true });
});

// ── API: Communications ────────────────────────────────────────────────────
app.post("/api/communications", async (req, res) => {
  const com = req.body;
  memoCommunications = memoCommunications.filter((x: any) => x.id !== com.id);
  memoCommunications.unshift(com);

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(Communication).save({
        id: com.id,
        studentId: com.studentId,
        studentName: com.studentName || null,
        recipientName: com.recipientName || null,
        recipientEmail: com.recipientEmail || null,
        subject: com.subject || null,
        body: com.body || null,
        sentat: com.sentAt ? new Date(com.sentAt) : new Date(),
        category: com.category || null,
        tone: com.tone || null,
      });
      console.log(`✅ Communication saved to MySQL: ${com.id}`);
    } catch (e: any) {
      console.error("❌ Communication save error:", e.message);
    }
  }
  res.json({ success: true, item: com });
});

app.delete("/api/communications/:id", async (req, res) => {
  const { id } = req.params;
  memoCommunications = memoCommunications.filter((x: any) => x.id !== id);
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
  memoAccounts = memoAccounts.filter((x: any) => x.id !== acc.id);
  memoAccounts.push(acc);

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(UserAccount).save({
        id: acc.id,
        name: acc.name,
        role: acc.role,
        initials: acc.initials || null,
        avatarColor: acc.avatarColor || null,
        email: acc.email,
        linkedStudentId: acc.linkedStudentId || null,
        subjectArea: acc.subjectArea || null,
        employeeProfile: acc.employeeProfile ? JSON.stringify(acc.employeeProfile) : null,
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
  res.json({ success: true, item: acc });
});

// ── API: Parent self-registration ──────────────────────────────────────────
// Public endpoint — no auth required. Validates student link & email uniqueness.
app.post("/api/register-parent", async (req, res) => {
  const { name, email, linkedStudentId } = req.body;
  if (!name || !email || !linkedStudentId) {
    return res.status(400).json({ success: false, error: 'name, email and linkedStudentId are required.' });
  }

  // Check email uniqueness in memory + DB
  const emailLower = email.trim().toLowerCase();
  const existsInMemo = memoAccounts.some((a: any) => a.email.trim().toLowerCase() === emailLower);
  if (existsInMemo) return res.status(409).json({ success: false, error: 'An account with this email already exists.' });

  if (dbReady()) {
    try {
      const existing = await AppDataSource.getRepository(UserAccount)
        .createQueryBuilder('u').where('LOWER(u.email) = :email', { email: emailLower }).getOne();
      if (existing) return res.status(409).json({ success: false, error: 'An account with this email already exists.' });
    } catch {}
  }

  // Build account object — 30-day standard subscription from registration date
  const now = new Date();
  const expiry = new Date(now);
  expiry.setDate(expiry.getDate() + 30);

  const newId = 'parent_' + Date.now();
  const parts = name.trim().split(' ');
  const initials = parts.map((p: string) => p[0]).join('').toUpperCase().slice(0, 2) || 'PA';
  const colors = ['bg-amber-600 text-white ring-2 ring-amber-300', 'bg-orange-600 text-white ring-2 ring-orange-300',
                  'bg-yellow-600 text-white ring-2 ring-yellow-300', 'bg-lime-600 text-white ring-2 ring-lime-300'];
  const avatarColor = colors[memoAccounts.length % colors.length];

  const acc: any = {
    id: newId,
    name: name.trim(),
    email: emailLower,
    role: 'Parent',
    initials,
    avatarColor,
    linkedStudentId,
    accountType: 'parent',
    subscriptionPlan: 'basic',
    subscriptionExpiry: expiry.toISOString().slice(0, 10),
    registeredAt: now.toISOString(),
  };

  memoAccounts.push(acc);

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(UserAccount).save({
        id: acc.id, name: acc.name, role: acc.role,
        initials: acc.initials, avatarColor: acc.avatarColor,
        email: acc.email, linkedStudentId: acc.linkedStudentId,
        accountType: acc.accountType, subscriptionPlan: acc.subscriptionPlan,
        subscriptionExpiry: acc.subscriptionExpiry, registeredAt: acc.registeredAt,
      });
      console.log(`✅ Parent registered: ${acc.email} (expires ${acc.subscriptionExpiry})`);
    } catch (e: any) {
      console.error('❌ Parent registration DB error:', e.message);
    }
  }

  res.json({ success: true, account: acc });
});

// ── API: Demo account creation ──────────────────────────────────────────────
// Admin creates a demo account that auto-expires in 24 hours.
app.post("/api/create-demo", async (req, res) => {
  const { name, email, role = 'Teacher' } = req.body;
  if (!name || !email) return res.status(400).json({ success: false, error: 'name and email are required.' });

  const emailLower = email.trim().toLowerCase();
  const existsInMemo = memoAccounts.some((a: any) => a.email.trim().toLowerCase() === emailLower);
  if (existsInMemo) return res.status(409).json({ success: false, error: 'Email already in use.' });

  const now = new Date();
  const expiry = new Date(now.getTime() + 24 * 60 * 60 * 1000); // +1 day exactly

  const newId = 'demo_' + Date.now();
  const parts = name.trim().split(' ');
  const initials = parts.map((p: string) => p[0]).join('').toUpperCase().slice(0, 2) || 'DM';

  const acc: any = {
    id: newId,
    name: name.trim(),
    email: emailLower,
    role,
    initials,
    avatarColor: 'bg-slate-500 text-white ring-2 ring-slate-300',
    accountType: 'demo',
    subscriptionPlan: 'demo',
    subscriptionExpiry: expiry.toISOString().slice(0, 10),
    registeredAt: now.toISOString(),
  };

  memoAccounts.push(acc);

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(UserAccount).save({
        id: acc.id, name: acc.name, role: acc.role,
        initials: acc.initials, avatarColor: acc.avatarColor,
        email: acc.email, accountType: acc.accountType,
        subscriptionPlan: acc.subscriptionPlan,
        subscriptionExpiry: acc.subscriptionExpiry, registeredAt: acc.registeredAt,
      });
      console.log(`✅ Demo account created: ${acc.email} (expires ${acc.subscriptionExpiry})`);
    } catch (e: any) {
      console.error('❌ Demo account DB error:', e.message);
    }
  }

  res.json({ success: true, account: acc });
});

// ── API: Update subscription ────────────────────────────────────────────────
// Admin sets/extends a subscription plan for any account.
app.post("/api/subscription/activate", async (req, res) => {
  const { accountId, plan, days } = req.body;
  if (!accountId || !plan) return res.status(400).json({ success: false, error: 'accountId and plan are required.' });

  const PLAN_DAYS: Record<string, number> = { demo: 1, basic: 30, standard: 90, premium: 365 };
  const durationDays = days ?? PLAN_DAYS[plan] ?? 30;

  const expiry = new Date();
  expiry.setDate(expiry.getDate() + durationDays);
  const expiryStr = expiry.toISOString().slice(0, 10);

  // Update in memory
  const idx = memoAccounts.findIndex((a: any) => a.id === accountId);
  if (idx === -1) return res.status(404).json({ success: false, error: 'Account not found.' });
  memoAccounts[idx] = { ...memoAccounts[idx], subscriptionPlan: plan, subscriptionExpiry: expiryStr };

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(UserAccount).update(accountId, {
        subscriptionPlan: plan,
        subscriptionExpiry: expiryStr,
      });
      console.log(`✅ Subscription activated: ${accountId} → ${plan} until ${expiryStr}`);
    } catch (e: any) {
      console.error('❌ Subscription update error:', e.message);
    }
  }

  res.json({ success: true, accountId, plan, subscriptionExpiry: expiryStr });
});

// ── API: Check account expiry ───────────────────────────────────────────────
app.get("/api/subscription/check/:accountId", (req, res) => {
  const { accountId } = req.params;
  const acc = memoAccounts.find((a: any) => a.id === accountId);
  if (!acc) return res.status(404).json({ success: false, error: 'Account not found.' });

  const today = new Date().toISOString().slice(0, 10);
  const expired = acc.subscriptionExpiry ? acc.subscriptionExpiry < today : false;
  res.json({
    success: true,
    accountId,
    subscriptionPlan: acc.subscriptionPlan || null,
    subscriptionExpiry: acc.subscriptionExpiry || null,
    expired,
    daysRemaining: acc.subscriptionExpiry
      ? Math.max(0, Math.ceil((new Date(acc.subscriptionExpiry).getTime() - Date.now()) / 86400000))
      : null,
  });
});

app.delete("/api/accounts/:id", async (req, res) => {
  const { id } = req.params;
  memoAccounts = memoAccounts.filter((x: any) => x.id !== id);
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
  memoECDItems = memoECDItems.filter((x: any) => x.id !== item.id);
  memoECDItems.push(item);

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(ECDItem).save({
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
  memoECDItems = memoECDItems.filter((x: any) => x.id !== id);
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
        const totalFees = record.totalFees !== undefined ? Number(record.totalFees) : 0;
        const paidFees  = record.paidFees  !== undefined ? Number(record.paidFees)  : 0;
        const item = { ...record, totalFees, paidFees };
        memoStudents = memoStudents.filter((x: any) => x.id !== record.id);
        memoStudents.push(item);
        if (dbReady()) {
          await AppDataSource.getRepository(Student).save({
            id: record.id, name: record.name, gradeLevel: record.gradeLevel,
            gender: record.gender || "Unknown", parentName: record.parentName || null,
            parentEmail: record.parentEmail || null, parentPhone: record.parentPhone || null,
            totalFees, paidFees, status: record.status || 'Active',
          });
        }
      } else if (type === "accounts") {
        memoAccounts = memoAccounts.filter((x: any) => x.id !== record.id);
        memoAccounts.push(record);
        if (dbReady()) {
          await AppDataSource.getRepository(UserAccount).save({
            id: record.id, name: record.name, role: record.role,
            initials: record.initials || record.name.slice(0, 2).toUpperCase(),
            avatarColor: record.avatarColor || "bg-slate-600 text-white",
            email: record.email, linkedStudentId: record.linkedStudentId || null,
            subjectArea: record.subjectArea || null,
          });
        }
      } else if (type === "grades") {
        memoGrades = memoGrades.filter((x: any) => !(x.studentId === record.studentId && x.assignmentId === record.assignmentId));
        memoGrades.push(record);
        if (dbReady()) {
          await AppDataSource.getRepository(Grade).save({
            studentId: record.studentId, assignmentId: record.assignmentId, score: Number(record.score),
          });
        }
      } else if (type === "attendance") {
        memoAttendance = memoAttendance.filter((x: any) => x.id !== record.id);
        memoAttendance.push(record);
        if (dbReady()) {
          await AppDataSource.getRepository(Attendance).save({
            id: record.id, studentId: record.studentId,
            date: new Date(record.date), status: record.status, notes: record.notes || null,
          });
        }
      } else if (type === "assignments") {
        memoAssignments = memoAssignments.filter((x: any) => x.id !== record.id);
        memoAssignments.push(record);
        if (dbReady()) {
          await AppDataSource.getRepository(Assignment).save({
            id: record.id, subject: record.subject, title: record.title,
            duedate: new Date(record.dueDate), maxpoints: Number(record.maxPoints),
          });
        }
      } else if (type === "communications") {
        memoCommunications = memoCommunications.filter((x: any) => x.id !== record.id);
        memoCommunications.push(record);
        if (dbReady()) {
          await AppDataSource.getRepository(Communication).save({
            id: record.id, studentId: record.studentId,
            studentName: record.studentName || null, recipientName: record.recipientName || null,
            recipientEmail: record.recipientEmail || null, subject: record.subject || null,
            body: record.body || null, sentat: record.sentAt ? new Date(record.sentAt) : new Date(),
            category: record.category || null, tone: record.tone || null,
          });
        }
      } else if (type === "ecd_items") {
        memoECDItems = memoECDItems.filter((x: any) => x.id !== record.id);
        memoECDItems.push(record);
        if (dbReady()) {
          await AppDataSource.getRepository(ECDItem).save({
            id: record.id, label: record.name, emoji: record.imageUrl,
            category: record.category, description: record.description,
            funFact: record.funFact || null,
          });
        }
      } else if (type === "exam_results") {
        memoExamResults = memoExamResults.filter((x: any) => x.id !== record.id);
        memoExamResults.push(record);
        if (dbReady()) {
          await AppDataSource.getRepository(ExamResult).save({
            id: record.id, studentId: record.studentId, term: record.term,
            year: Number(record.year), examType: record.examType, subject: record.subject,
            score: Number(record.score), maxScore: Number(record.maxScore),
            grade: record.grade, points: Number(record.points),
            remarks: record.remarks || null, teacherName: record.teacherName || null,
          });
        }
      } else if (type === "timetable_periods") {
        memoTimetablePeriods = memoTimetablePeriods.filter((x: any) => x.id !== record.id);
        memoTimetablePeriods.push(record);
        if (dbReady()) {
          await AppDataSource.getRepository(TimetablePeriod).save({
            id: record.id, day: record.day, period: Number(record.period),
            subject: record.subject, teacher: record.teacher, room: record.room,
            startTime: record.startTime, endTime: record.endTime, gradeLevel: record.gradeLevel,
          });
        }
      } else if (type === "library_books") {
        memoLibraryBooks = memoLibraryBooks.filter((x: any) => x.id !== record.id);
        memoLibraryBooks.push(record);
        if (dbReady()) {
          await AppDataSource.getRepository(LibraryBook).save({
            id: record.id, title: record.title, author: record.author,
            isbn: record.isbn || null, category: record.category,
            copies: Number(record.copies), available: Number(record.available),
            borrowerId: record.borrowerId || null, borrowerName: record.borrowerName || null,
            borrowDate: record.borrowDate ? new Date(record.borrowDate) : null,
            dueDate: record.dueDate ? new Date(record.dueDate) : null,
          });
        }
      } else if (type === "past_papers") {
        memoPastPapers = memoPastPapers.filter((x: any) => x.id !== record.id);
        memoPastPapers.push(record);
        if (dbReady()) {
          await AppDataSource.getRepository(PastPaper).save({
            id: record.id, title: record.title, subject: record.subject,
            examType: record.examType, year: String(record.year),
            term: record.term || null, fileUrl: record.fileUrl || null,
            uploadedBy: record.uploadedBy || null,
            uploadedAt: new Date(), downloads: Number(record.downloads) || 0,
          });
        }
      } else if (type === "practice_questions") {
        memoPracticeQuestions = memoPracticeQuestions.filter((x: any) => x.id !== record.id);
        memoPracticeQuestions.push(record);
        if (dbReady()) {
          const opts = typeof record.options === 'string' ? record.options : JSON.stringify(record.options);
          await AppDataSource.getRepository(PracticeQuestion).save({
            id: record.id, subject: record.subject, topic: record.topic,
            difficulty: record.difficulty, question: record.question,
            options: opts, correctAnswer: record.correctAnswer,
            explanation: record.explanation || null, createdBy: record.createdBy || null,
            createdAt: new Date(),
          });
        }
      } else if (type === "lesson_plans") {
        memoLessonPlans = memoLessonPlans.filter((x: any) => x.id !== record.id);
        memoLessonPlans.push(record);
        if (dbReady()) {
          await AppDataSource.getRepository(LessonPlan).save({
            id: record.id, subject: record.subject, topic: record.topic,
            gradeLevel: record.gradeLevel, objectives: record.objectives,
            materials: record.materials || null, activities: record.activities,
            assessment: record.assessment || null,
            duration: Number(record.duration) || 60,
            createdBy: record.createdBy || null, createdAt: new Date(),
          });
        }
      } else if (type === "notices") {
        memoNotices = memoNotices.filter((x: any) => x.id !== record.id);
        memoNotices.push(record);
        if (dbReady()) {
          await AppDataSource.getRepository(Notice).save({
            id: record.id, title: record.title, body: record.body,
            category: record.category, targetAudience: record.targetAudience,
            targetGrade: record.targetGrade || null,
            startDate: new Date(record.startDate), endDate: new Date(record.endDate),
            createdBy: record.createdBy || null, createdAt: new Date(),
          });
        }
      } else if (type === "payroll_records") {
        memoPayrollRecords = memoPayrollRecords.filter((x: any) => x.id !== record.id);
        memoPayrollRecords.push(record);
        if (dbReady()) {
          await AppDataSource.getRepository(PayrollRecord).save({
            id: record.id, employeeId: record.employeeId, employeeName: record.employeeName,
            period: record.period, amount: Number(record.amount),
            paymentDate: new Date(record.paymentDate), status: record.status,
            method: record.method || null, notes: record.notes || null,
          });
        }
      } else if (type === "notification_templates") {
        memoNotificationTemplates = memoNotificationTemplates.filter((x: any) => x.id !== record.id);
        memoNotificationTemplates.push(record);
        if (dbReady()) {
          await AppDataSource.getRepository(NotificationTemplate).save({
            id: record.id, name: record.name, type: record.type,
            subject: record.subject || null, message: record.message,
            targetAudience: record.targetAudience,
          });
        }
      } else if (type === "notification_logs") {
        memoNotificationLogs = memoNotificationLogs.filter((x: any) => x.id !== record.id);
        memoNotificationLogs.push(record);
        if (dbReady()) {
          await AppDataSource.getRepository(NotificationLog).save({
            id: record.id, templateId: record.templateId, templateName: record.templateName,
            recipient: record.recipient, channel: record.channel,
            sentAt: record.sentAt ? new Date(record.sentAt) : new Date(),
            status: record.status, error: record.error || null,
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
  memoExamResults = memoExamResults.filter((x: any) => x.id !== r.id);
  memoExamResults.push(r);
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(ExamResult).save({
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
    } catch (e: any) { console.error("❌ ExamResult save error:", e.message); }
  }
  res.json({ success: true, item: r });
});

app.delete("/api/exam-results/:id", async (req, res) => {
  const { id } = req.params;
  memoExamResults = memoExamResults.filter((x: any) => x.id !== id);
  if (dbReady()) {
    try { await AppDataSource.getRepository(ExamResult).delete({ id }); }
    catch (e: any) { console.error("❌ ExamResult delete error:", e.message); }
  }
  res.json({ success: true });
});

// ── API: School Settings (key-value store) ────────────────────────────────
app.get("/api/settings", async (_req, res) => {
  await initDb();
  if (dbReady()) {
    try {
      const rows = await AppDataSource.getRepository(SchoolSettings).find();
      const map: Record<string, string> = {};
      rows.forEach(r => { map[r.key] = r.value; });
      return res.json({ success: true, settings: map });
    } catch (e: any) {
      console.error("❌ Settings load error:", e.message);
    }
  }
  res.json({ success: true, settings: {} });
});

app.post("/api/settings", async (req, res) => {
  const { key, value, updatedBy } = req.body;
  if (!key) return res.status(400).json({ success: false, error: 'Missing key' });
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(SchoolSettings).save({
        key,
        value: value ?? '',
        updatedBy: updatedBy || 'Admin',
        updatedAt: new Date(),
      });
      console.log(`✅ Setting saved: ${key} = ${value}`);
      return res.json({ success: true });
    } catch (e: any) {
      console.error("❌ Settings save error:", e.message);
      return res.status(500).json({ success: false, error: e.message });
    }
  }
  res.json({ success: true, note: 'DB not ready — setting not persisted' });
});

// ── API: Timetable Periods ─────────────────────────────────────────────────
app.post("/api/timetable-periods", async (req, res) => {
  const p = req.body;
  if (!p || !p.id) return res.status(400).json({ success: false, error: 'Missing id' });

  memoTimetablePeriods = memoTimetablePeriods.filter((x: any) => x.id !== p.id);
  memoTimetablePeriods.push(p);

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(TimetablePeriod).save({
        id:         p.id,
        day:        p.day,
        period:     Number(p.period),
        subject:    p.subject,
        teacher:    p.teacher,
        room:       p.room,
        startTime:  p.startTime,
        endTime:    p.endTime,
        gradeLevel: p.gradeLevel,
      });
      console.log(`✅ Timetable period saved: ${p.day} P${p.period} ${p.subject} (${p.gradeLevel})`);
    } catch (e: any) {
      console.error("❌ TimetablePeriod save error:", e.message);
      return res.status(500).json({ success: false, error: e.message });
    }
  } else {
    console.warn(`⚠️ DB not ready — timetable period in memory only: ${p.day} P${p.period}`);
  }
  res.json({ success: true, item: p });
});

app.delete("/api/timetable-periods/:id", async (req, res) => {
  const { id } = req.params;
  memoTimetablePeriods = memoTimetablePeriods.filter((x: any) => x.id !== id);
  if (dbReady()) {
    try { await AppDataSource.getRepository(TimetablePeriod).delete({ id }); }
    catch (e: any) { console.error("❌ TimetablePeriod delete error:", e.message); }
  }
  res.json({ success: true });
});

// ── API: Library Books ─────────────────────────────────────────────────────
app.post("/api/library-books", async (req, res) => {
  const b = req.body;
  memoLibraryBooks = memoLibraryBooks.filter((x: any) => x.id !== b.id);
  memoLibraryBooks.push(b);
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(LibraryBook).save({
        id: b.id,
        title: b.title,
        author: b.author,
        isbn: b.isbn || null,
        category: b.category,
        copies: Number(b.copies),
        available: Number(b.available),
        borrowerId: b.borrowerId || null,
        borrowerName: b.borrowerName || null,
        borrowDate: b.borrowDate ? new Date(b.borrowDate) : null,
        dueDate: b.dueDate ? new Date(b.dueDate) : null,
      });
    } catch (e: any) { console.error("❌ LibraryBook save error:", e.message); }
  }
  res.json({ success: true, item: b });
});

app.delete("/api/library-books/:id", async (req, res) => {
  const { id } = req.params;
  memoLibraryBooks = memoLibraryBooks.filter((x: any) => x.id !== id);
  if (dbReady()) {
    try { await AppDataSource.getRepository(LibraryBook).delete({ id }); }
    catch (e: any) { console.error("❌ LibraryBook delete error:", e.message); }
  }
  res.json({ success: true });
});

// ── API: Past Papers ───────────────────────────────────────────────────────
app.post("/api/past-papers", async (req, res) => {
  const p = req.body;
  if (!p || !p.id || !p.title) {
    return res.status(400).json({ success: false, error: 'Missing required fields' });
  }

  memoPastPapers = memoPastPapers.filter((x: any) => x.id !== p.id);
  memoPastPapers.push(p);

  const hasFile = p.fileUrl && p.fileUrl !== '#' && p.fileUrl.length > 10;
  console.log(`📄 Past paper save: "${p.title}" | file=${hasFile ? `${Math.round((p.fileUrl?.length || 0)/1024)}KB base64` : 'none'}`);

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(PastPaper).save({
        id:          p.id,
        title:       p.title,
        subject:     p.subject,
        examType:    p.examType,
        year:        String(p.year),
        term:        p.term   || null,
        gradeClass:  p.class  || null,
        fileUrl:     p.fileUrl || null,
        fileSize:    Number(p.fileSize) || 0,
        uploadedBy:  p.uploadedBy  || null,
        uploadedAt:  p.uploadedAt ? new Date(p.uploadedAt) : new Date(),
        downloads:   Number(p.downloads) || 0,
      });
      console.log(`✅ Past paper saved to DB: "${p.title}"`);
    } catch (e: any) {
      console.error("❌ PastPaper save error:", e.message);
      return res.status(500).json({ success: false, error: e.message });
    }
  } else {
    console.warn(`⚠️ DB not ready — past paper stored in memory only: "${p.title}"`);
  }
  res.json({ success: true, item: p });
});

app.delete("/api/past-papers/:id", async (req, res) => {
  const { id } = req.params;
  memoPastPapers = memoPastPapers.filter((x: any) => x.id !== id);
  if (dbReady()) {
    try { await AppDataSource.getRepository(PastPaper).delete({ id }); }
    catch (e: any) { console.error("❌ PastPaper delete error:", e.message); }
  }
  res.json({ success: true });
});

// ── API: Practice Questions ────────────────────────────────────────────────
app.post("/api/practice-questions", async (req, res) => {
  const q = req.body;
  memoPracticeQuestions = memoPracticeQuestions.filter((x: any) => x.id !== q.id);
  memoPracticeQuestions.push(q);
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(PracticeQuestion).save({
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
    } catch (e: any) { console.error("❌ PracticeQuestion save error:", e.message); }
  }
  res.json({ success: true, item: q });
});

app.delete("/api/practice-questions/:id", async (req, res) => {
  const { id } = req.params;
  memoPracticeQuestions = memoPracticeQuestions.filter((x: any) => x.id !== id);
  if (dbReady()) {
    try { await AppDataSource.getRepository(PracticeQuestion).delete({ id }); }
    catch (e: any) { console.error("❌ PracticeQuestion delete error:", e.message); }
  }
  res.json({ success: true });
});

// ── API: Lesson Plans ──────────────────────────────────────────────────────
app.post("/api/lesson-plans", async (req, res) => {
  const l = req.body;
  memoLessonPlans = memoLessonPlans.filter((x: any) => x.id !== l.id);
  memoLessonPlans.push(l);
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(LessonPlan).save({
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
    } catch (e: any) { console.error("❌ LessonPlan save error:", e.message); }
  }
  res.json({ success: true, item: l });
});

app.delete("/api/lesson-plans/:id", async (req, res) => {
  const { id } = req.params;
  memoLessonPlans = memoLessonPlans.filter((x: any) => x.id !== id);
  if (dbReady()) {
    try { await AppDataSource.getRepository(LessonPlan).delete({ id }); }
    catch (e: any) { console.error("❌ LessonPlan delete error:", e.message); }
  }
  res.json({ success: true });
});

// ── API: Notices ───────────────────────────────────────────────────────────
app.post("/api/notices", async (req, res) => {
  const n = req.body;
  memoNotices = memoNotices.filter((x: any) => x.id !== n.id);
  memoNotices.push(n);
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(Notice).save({
        id: n.id,
        title: n.title,
        body: n.body,
        category: n.category,
        targetAudience: n.targetAudience,
        targetGrade: n.targetGrade || null,
        startDate: new Date(n.startDate),
        endDate: new Date(n.endDate),
        priority: n.priority || 'Normal',
        pinned: n.pinned ? 1 : 0,
        createdBy: n.createdBy || null,
        createdAt: n.createdAt ? new Date(n.createdAt) : new Date(),
      });
      console.log(`✅ Notice saved: "${n.title}"`);
    } catch (e: any) { console.error("❌ Notice save error:", e.message); }
  }
  res.json({ success: true, item: n });
});

app.delete("/api/notices/:id", async (req, res) => {
  const { id } = req.params;
  memoNotices = memoNotices.filter((x: any) => x.id !== id);
  if (dbReady()) {
    try { await AppDataSource.getRepository(Notice).delete({ id }); }
    catch (e: any) { console.error("❌ Notice delete error:", e.message); }
  }
  res.json({ success: true });
});

// ── API: Payroll Records ───────────────────────────────────────────────────
app.post("/api/payroll-records", async (req, res) => {
  const p = req.body;
  memoPayrollRecords = memoPayrollRecords.filter((x: any) => x.id !== p.id);
  memoPayrollRecords.push(p);
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(PayrollRecord).save({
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
    } catch (e: any) { console.error("❌ PayrollRecord save error:", e.message); }
  }
  res.json({ success: true, item: p });
});

app.delete("/api/payroll-records/:id", async (req, res) => {
  const { id } = req.params;
  memoPayrollRecords = memoPayrollRecords.filter((x: any) => x.id !== id);
  if (dbReady()) {
    try { await AppDataSource.getRepository(PayrollRecord).delete({ id }); }
    catch (e: any) { console.error("❌ PayrollRecord delete error:", e.message); }
  }
  res.json({ success: true });
});

// ── API: Notification Templates ────────────────────────────────────────────
app.post("/api/notification-templates", async (req, res) => {
  const t = req.body;
  memoNotificationTemplates = memoNotificationTemplates.filter((x: any) => x.id !== t.id);
  memoNotificationTemplates.push(t);
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(NotificationTemplate).save({
        id: t.id,
        name: t.name,
        type: t.type,
        subject: t.subject || null,
        message: t.message,
        targetAudience: t.targetAudience,
      });
    } catch (e: any) { console.error("❌ NotificationTemplate save error:", e.message); }
  }
  res.json({ success: true, item: t });
});

app.delete("/api/notification-templates/:id", async (req, res) => {
  const { id } = req.params;
  memoNotificationTemplates = memoNotificationTemplates.filter((x: any) => x.id !== id);
  if (dbReady()) {
    try { await AppDataSource.getRepository(NotificationTemplate).delete({ id }); }
    catch (e: any) { console.error("❌ NotificationTemplate delete error:", e.message); }
  }
  res.json({ success: true });
});

// ── API: Notification Logs ─────────────────────────────────────────────────
app.post("/api/notification-logs", async (req, res) => {
  const l = req.body;
  memoNotificationLogs = memoNotificationLogs.filter((x: any) => x.id !== l.id);
  memoNotificationLogs.unshift(l);
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(NotificationLog).save({
        id: l.id,
        templateId: l.templateId,
        templateName: l.templateName,
        recipient: l.recipient,
        channel: l.channel,
        sentAt: l.sentAt ? new Date(l.sentAt) : new Date(),
        status: l.status,
        error: l.error || null,
      });
    } catch (e: any) { console.error("❌ NotificationLog save error:", e.message); }
  }
  res.json({ success: true, item: l });
});

// ── API: Biometric Enrollments ─────────────────────────────────────────────
app.post("/api/biometric-enrollments", async (req, res) => {
  const enr = req.body;
  if (!enr || !enr.personId) {
    return res.status(400).json({ success: false, error: 'Missing personId' });
  }

  // Use personId as the primary key (one enrollment record per person)
  const id = `bio_enr_${enr.personId}`;
  memoBiometricEnrollments = memoBiometricEnrollments.filter((x: any) => x.personId !== enr.personId);
  memoBiometricEnrollments.push(enr);

  console.log(`📝 Enrollment request: ${enr.personName} | photo=${enr.facePhoto ? Math.round(enr.facePhoto.length/1024)+'KB' : 'none'} | descriptor=${enr.faceDescriptor ? 'yes' : 'no'}`);

  if (dbReady()) {
    try {
      await AppDataSource.getRepository(BiometricEnrollmentEntity).save({
        id,
        personId:          enr.personId,
        personName:        enr.personName,
        personType:        enr.personType,
        gradeOrDepartment: enr.gradeOrDepartment || null,
        enrolledModes:     JSON.stringify(enr.enrolledModes || []),
        enrolledAt:        enr.enrolledAt || null,
        enrolledBy:        enr.enrolledBy || null,
        active:            enr.active ? 1 : 0,
        notes:             enr.notes || null,
        facePhoto:         enr.facePhoto || null,
        faceDescriptor:    enr.faceDescriptor ? JSON.stringify(enr.faceDescriptor) : null,
      });
      console.log(`✅ Biometric enrollment saved to DB: ${enr.personName}${enr.faceDescriptor ? ' (with 128D descriptor)' : ''}`);
    } catch (e: any) {
      console.error("❌ BiometricEnrollment DB save error:", e.message);
      return res.status(500).json({ success: false, error: e.message });
    }
  } else {
    console.warn(`⚠️ DB not ready — enrollment stored in memory only: ${enr.personName}`);
  }
  res.json({ success: true, item: enr });
});

app.delete("/api/biometric-enrollments/:personId", async (req, res) => {
  const { personId } = req.params;
  memoBiometricEnrollments = memoBiometricEnrollments.filter((x: any) => x.personId !== personId);
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(BiometricEnrollmentEntity).delete({ personId });
      console.log(`✅ Biometric enrollment deleted: ${personId}`);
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
  "gemini-1.5-flash",
  "gemini-1.5-flash-8b",
  "gemini-1.0-pro",
];

async function generateWithFallback(prompt: string, config = {}): Promise<string> {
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
      return response.text ?? '';
    } catch (err: any) {
      const msg = String(err?.message ?? '');
      const is503     = msg.includes('503') || msg.includes('UNAVAILABLE');
      const isQuota   = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota');

      console.warn(`⚠️ Model ${model} failed: ${msg.slice(0, 100)}`);
      lastError = err;

      if (is503 || isQuota) continue; // try next model
      throw err; // auth/bad-request — no point retrying
    }
  }

  // All models failed — give a clear user-facing message
  const msg = String(lastError?.message ?? '');
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota')) {
    throw new Error('QUOTA_EXHAUSTED');
  }
  throw lastError;
}

// ── API: AI Homework Help ──────────────────────────────────────────────────
app.post("/api/homework-help", async (req, res) => {
  try {
    const { question, subject, grade, history = [] } = req.body;
    if (!question) return res.status(400).json({ error: "Missing question" });

    const subjectLabel = subject || 'general';
    const gradeLabel   = grade   || 'Grade 7';

    const historyText = (history as { role: string; content: string }[])
      .map(m => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.content}`)
      .join('\n');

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

    const text = await generateWithFallback(fullPrompt, { temperature: 0.65, maxOutputTokens: 1024 });
    res.json({ text, mode: "ai" });

  } catch (err: any) {
    console.error("Homework help error:", err.message);
    const msg = String(err?.message ?? '');
    const isQuota = msg === 'QUOTA_EXHAUSTED' || msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota');
    const is503   = msg.includes('503') || msg.includes('UNAVAILABLE');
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
    const { studentName, parentName, category, tone, gradesSummary, attendanceSummary, teacherNotes } = req.body;
    if (!studentName || !parentName || !category) {
      return res.status(400).json({ error: "Missing required parameters" });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      const fallback = `Dear ${parentName},\n\nThis is a draft message regarding ${studentName} for the category of "${category}".\n\n[API Key Needed] Please add GEMINI_API_KEY to your .env file.\n\nGrades: ${gradesSummary || "Satisfactory"}\nAttendance: ${attendanceSummary || "Regular"}\nNote: ${teacherNotes || "Student is responsive in class."}\n\nWarm regards,\nThe Teaching Team`;
      return res.json({ text: fallback, mode: "fallback" });
    }

    const client = getGeminiClient();
    const prompt = `Draft a professional parent email for:\nStudent: ${studentName}\nParent: ${parentName}\nCategory: ${category}\nTone: ${tone || "supportive"}\nGrades: ${gradesSummary}\nAttendance: ${attendanceSummary}\nNotes: ${teacherNotes}\n\nStart with "Subject: " then the body. Sign off as "The Teaching Team".`;

    const text = await generateWithFallback(prompt, { temperature: 0.7 });
    res.json({ text, mode: "ai" });
  } catch (err: any) {
    const is503 = String(err?.message ?? '').includes('503') || String(err?.message ?? '').includes('UNAVAILABLE');
    res.status(is503 ? 503 : 500).json({ error: is503 ? 'AI is busy, please retry in a moment.' : err.message });
  }
});

// ── API: Hostel Allocations ────────────────────────────────────────────────
app.post("/api/hostel-allocations", async (req, res) => {
  const h = req.body;
  if (!h?.id) return res.status(400).json({ success: false, error: 'Missing id' });
  memoHostelAllocations = memoHostelAllocations.filter((x: any) => x.id !== h.id);
  memoHostelAllocations.push(h);
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(HostelAllocation).save({
        id: h.id, studentId: h.studentId, studentName: h.studentName,
        hostelName: h.hostelName, roomNumber: h.roomNumber, bedSlot: h.bedSlot || null,
        term: h.term, year: Number(h.year), fee: Number(h.fee) || 0,
        status: h.status || 'Active', notes: h.notes || null,
        allocatedAt: h.allocatedAt ? new Date(h.allocatedAt) : new Date(),
        allocatedBy: h.allocatedBy || null,
      });
      console.log(`✅ Hostel allocation saved: ${h.studentName} → ${h.hostelName} ${h.roomNumber}`);
    } catch (e: any) { console.error("❌ HostelAllocation save error:", e.message); return res.status(500).json({ success: false, error: e.message }); }
  }
  res.json({ success: true, item: h });
});

app.delete("/api/hostel-allocations/:id", async (req, res) => {
  const { id } = req.params;
  memoHostelAllocations = memoHostelAllocations.filter((x: any) => x.id !== id);
  if (dbReady()) {
    try { await AppDataSource.getRepository(HostelAllocation).delete({ id }); }
    catch (e: any) { console.error("❌ HostelAllocation delete error:", e.message); }
  }
  res.json({ success: true });
});

// ── API: Transport Routes ──────────────────────────────────────────────────
app.post("/api/transport-routes", async (req, res) => {
  const r = req.body;
  if (!r?.id) return res.status(400).json({ success: false, error: 'Missing id' });
  memoTransportRoutes = memoTransportRoutes.filter((x: any) => x.id !== r.id);
  memoTransportRoutes.push(r);
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(TransportRoute).save({
        id: r.id, routeName: r.routeName, driverName: r.driverName || null,
        vehicleReg: r.vehicleReg || null, capacity: Number(r.capacity) || 40,
        morningTime: r.morningTime || null, afternoonTime: r.afternoonTime || null,
        termFee: Number(r.termFee) || 0, status: r.status || 'Active',
        stops: r.stops ? JSON.stringify(r.stops) : null,
        studentIds: r.studentIds ? JSON.stringify(r.studentIds) : null,
        notes: r.notes || null,
        createdAt: r.createdAt ? new Date(r.createdAt) : new Date(),
      });
      console.log(`✅ Transport route saved: ${r.routeName}`);
    } catch (e: any) { console.error("❌ TransportRoute save error:", e.message); return res.status(500).json({ success: false, error: e.message }); }
  }
  res.json({ success: true, item: r });
});

app.delete("/api/transport-routes/:id", async (req, res) => {
  const { id } = req.params;
  memoTransportRoutes = memoTransportRoutes.filter((x: any) => x.id !== id);
  if (dbReady()) {
    try { await AppDataSource.getRepository(TransportRoute).delete({ id }); }
    catch (e: any) { console.error("❌ TransportRoute delete error:", e.message); }
  }
  res.json({ success: true });
});

// ── API: Staff Attendance ──────────────────────────────────────────────────
app.post("/api/staff-attendance", async (req, res) => {
  const a = req.body;
  if (!a?.employeeId || !a?.date || !a?.status) return res.status(400).json({ success: false, error: 'Missing required fields' });
  memoStaffAttendance = memoStaffAttendance.filter((x: any) => x.id !== a.id);
  memoStaffAttendance.push(a);
  if (dbReady()) {
    try {
      await AppDataSource.getRepository(StaffAttendanceEntity).save({
        employeeId: a.employeeId,
        date: a.date,
        status: a.status,
        notes: a.notes || null,
      });
      console.log(`✅ Staff attendance saved for: ${a.employeeId}`);
    } catch (e: any) { console.error("❌ StaffAttendance save error:", e.message); return res.status(500).json({ success: false, error: e.message }); }
  }
  res.json({ success: true, item: a });
});

app.delete("/api/staff-attendance/:id", async (req, res) => {
  const { id } = req.params;
  memoStaffAttendance = memoStaffAttendance.filter((x: any) => x.id !== id);
  if (dbReady()) {
    try { await AppDataSource.getRepository(StaffAttendanceEntity).delete({ id: Number(id) }); }
    catch (e: any) { console.error("❌ StaffAttendance delete error:", e.message); }
  }
  res.json({ success: true });
});

// ── API: Assets ────────────────────────────────────────────────────────────
app.post("/api/assets", async (req, res) => {
  const a = req.body;
  if (!a?.name || !a?.category || !a?.status || !a?.location) return res.status(400).json({ success: false, error: 'Missing required fields' });
  memoAssets = memoAssets.filter((x: any) => x.id !== a.id);
  memoAssets.push(a);
  if (dbReady()) {
    try {
      // The frontend uses string IDs like "asset_1749123456789" for new records
      // and numeric string IDs (e.g. "42") for records that came from the DB.
      // Only pass a numeric id to TypeORM when the value is a valid integer —
      // passing NaN would cause every save to INSERT instead of UPDATE.
      const numericId = a.id && /^\d+$/.test(String(a.id)) ? Number(a.id) : undefined;
      const saved = await AppDataSource.getRepository(AssetEntity).save({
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
        memoAssets = memoAssets.map((x: any) => x.id === a.id ? { ...x, id: dbId } : x);
      }
      console.log(`✅ Asset saved: ${a.name} (db id=${saved.id})`);
      return res.json({ success: true, item: { ...a, id: dbId } });
    } catch (e: any) { console.error("❌ Asset save error:", e.message); return res.status(500).json({ success: false, error: e.message }); }
  }
  res.json({ success: true, item: a });
});

app.delete("/api/assets/:id", async (req, res) => {
  const { id } = req.params;
  // Remove from in-memory store using string comparison (ids may be "asset_..." or numeric strings)
  memoAssets = memoAssets.filter((x: any) => String(x.id) !== id);
  if (dbReady()) {
    // Only attempt DB delete when the id is a valid integer (DB-assigned)
    const numericId = /^\d+$/.test(id) ? Number(id) : null;
    if (numericId !== null) {
      try { await AppDataSource.getRepository(AssetEntity).delete({ id: numericId }); }
      catch (e: any) { console.error("❌ Asset delete error:", e.message); }
    }
  }
  res.json({ success: true });
});

// ── Health check ───────────────────────────────────────────────────────────
app.get("/api/health", (_req, res) => res.json({
  status: "healthy",
  dbConnected: isConnected,
  time: new Date().toISOString(),
}));

// ── API: Database Viewer ────────────────────────────────────────────────────
// Generic helper: query a table with optional search + pagination
async function dbViewQuery(
  tableName: string,
  searchColumns: string[],
  req: any,
  res: any,
  inMemoryFallback: () => any[]
) {
  const page   = Math.max(1, parseInt(req.query.page  || '1'));
  const limit  = Math.min(100, parseInt(req.query.limit || '20'));
  const search = (req.query.search || '').trim();
  const offset = (page - 1) * limit;

  // ── DB path ────────────────────────────────────────────────────────────
  if (dbReady()) {
    try {
      const repo = AppDataSource.query.bind(AppDataSource);

      // Build WHERE clause
      let where = '';
      const params: string[] = [];
      if (search && searchColumns.length) {
        const parts = searchColumns.map(c => `\`${c}\` LIKE ?`);
        where = 'WHERE ' + parts.join(' OR ');
        searchColumns.forEach(() => params.push(`%${search}%`));
      }

      const countRows = await AppDataSource.query(
        `SELECT COUNT(*) as cnt FROM \`${tableName}\` ${where}`, params
      );
      const total = parseInt(countRows[0]?.cnt || '0');

      const rows = await AppDataSource.query(
        `SELECT * FROM \`${tableName}\` ${where} LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      );

      // Get column names from information_schema
      const colMeta = await AppDataSource.query(
        `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? ORDER BY ORDINAL_POSITION`,
        [tableName]
      );
      const columns = colMeta.map((c: any) => c.COLUMN_NAME);

      return res.json({ rows, total, columns, source: 'mysql' });
    } catch (e: any) {
      // fall through to in-memory
    }
  }

  // ── In-memory fallback ─────────────────────────────────────────────────
  let all = inMemoryFallback();
  if (search) {
    const q = search.toLowerCase();
    all = all.filter(r =>
      Object.values(r).some(v => String(v ?? '').toLowerCase().includes(q))
    );
  }
  const total = all.length;
  const rows  = all.slice(offset, offset + limit);
  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
  return res.json({ rows, total, columns, source: 'memory' });
}

app.get("/api/db-view/students", (req, res) =>
  dbViewQuery('students', ['id','name','gradelevel','gender','parentname'], req, res,
    () => memoStudents));

app.get("/api/db-view/attendance", (req, res) =>
  dbViewQuery('attendance', ['id','studentid','status'], req, res,
    () => memoAttendance ?? []));

app.get("/api/db-view/biometric_enrollments", (req, res) =>
  dbViewQuery('biometric_enrollments', ['personId','personName','personType','gradeOrDepartment','enrolledBy'], req, res,
    () => memoBiometricEnrollments));

app.get("/api/db-view/biometric_records", (req, res) =>
  dbViewQuery('biometric_records', ['personId','personName','status','mode'], req, res,
    () => memoBiometricEnrollments.map((e: any) => ({ 
      personId: e.personId, personName: e.personName, personType: e.personType,
      enrolledModes: e.enrolledModes, enrolledAt: e.enrolledAt, active: e.active 
    }))));

app.get("/api/db-view/grades", (req, res) =>
  dbViewQuery('grades', ['id','studentid','subject','term'], req, res,
    () => memoGrades ?? []));

app.get("/api/db-view/exam_results", (req, res) =>
  dbViewQuery('exam_results', ['id','studentid','subject','grade'], req, res,
    () => memoExamResults ?? []));

app.get("/api/db-view/users", (req, res) =>
  dbViewQuery('user_accounts', ['id','name','role','email'], req, res,
    () => (memoAccounts ?? []).map((u: any) => {
      // strip password from viewer
      const { password, ...safe } = u;
      return safe;
    })));

app.get("/api/db-view/payroll", (req, res) =>
  dbViewQuery('payroll_records', ['id','employeeid','employeename','month'], req, res,
    () => memoPayrollRecords ?? []));

app.get("/api/db-view/library", (req, res) =>
  dbViewQuery('library_books', ['id','title','author','isbn'], req, res,
    () => memoLibraryBooks ?? []));

app.get("/api/db-view/notices", (req, res) =>
  dbViewQuery('notices', ['id','title','category','author'], req, res,
    () => memoNotices ?? []));

app.get("/api/db-view/lesson_plans", (req, res) =>
  dbViewQuery('lesson_plans', ['id','subject','teacher','gradeLevel'], req, res,
    () => memoLessonPlans ?? []));

app.get("/api/db-view/notifications", (req, res) =>
  dbViewQuery('notification_logs', ['id','recipientName','channel','status'], req, res,
    () => memoNotificationLogs ?? []));

app.get("/api/db-view/assets", (req, res) =>
  dbViewQuery('assets', ['id','name','category','serialNumber','status','location','assignedTo'], req, res,
    () => memoAssets ?? []));



// ── Vite / Static ──────────────────────────────────────────────────────────
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => res.sendFile(path.join(distPath, "index.html")));
  }

  // ── Connect to DB BEFORE accepting requests ──────────────────────────────
  await initDb();

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`MwanaLearn server running on http://localhost:${PORT}`);
    console.log(`Database: ${isConnected ? '✅ MySQL (XAMPP) connected' : '⚠️  In-memory fallback'}`);
  });
}

setupVite();
