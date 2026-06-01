import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import oracledb from "oracledb";
import {
  INITIAL_STUDENTS,
  INITIAL_ASSIGNMENTS,
  INITIAL_GRADES,
  INITIAL_ATTENDANCE,
  INITIAL_COMMUNICATIONS,
} from "./src/data";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// ── Oracle connection state ────────────────────────────────────────────────
let pool: oracledb.Pool | null = null;
let isConnected = false;
let connErrorMsg = "";

let currentDbConfig = {
  host:     process.env.DB_HOST     || "localhost:1521/XEPDB1",
  user:     process.env.DB_USER     || "system",
  password: process.env.DB_PASS     || "",
  database: process.env.DB_NAME     || "XEPDB1",
};

// oracledb global settings
oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;
oracledb.autoCommit = true;

async function initDb(forceConfig?: Partial<typeof currentDbConfig>) {
  if (forceConfig) {
    if (pool) { try { await pool.close(0); } catch (_) {} pool = null; }
    currentDbConfig = { ...currentDbConfig, ...forceConfig };
  }
  if (pool) return;

  try {
    pool = await oracledb.createPool({
      user:          currentDbConfig.user,
      password:      currentDbConfig.password,
      connectString: currentDbConfig.host,
      poolMin:       2,
      poolMax:       10,
      poolIncrement: 1,
    });

    // Verify connectivity
    const conn = await pool.getConnection();
    await conn.close();

    isConnected = true;
    connErrorMsg = "";
    console.log("✅ Connected to Oracle Database:", currentDbConfig.host);
  } catch (err: any) {
    pool = null;
    isConnected = false;
    connErrorMsg = err.message;
    console.warn("⚠️ Oracle connection failed, using in-memory fallback:", err.message);
  }
}

// ── Helper: run a parameterised statement ─────────────────────────────────
async function dbRun(sql: string, binds: oracledb.BindParameters = []): Promise<void> {
  if (!pool) return;
  const conn = await pool.getConnection();
  try {
    await conn.execute(sql, binds);
  } finally {
    await conn.close();
  }
}

async function dbQuery<T = any>(sql: string, binds: oracledb.BindParameters = []): Promise<T[]> {
  if (!pool) return [];
  const conn = await pool.getConnection();
  try {
    const result = await conn.execute<T>(sql, binds);
    return (result.rows as T[]) ?? [];
  } finally {
    await conn.close();
  }
}

// ── In-memory fallback store ───────────────────────────────────────────────
let memoStudents       = [...INITIAL_STUDENTS];
let memoAssignments    = [...INITIAL_ASSIGNMENTS];
let memoGrades         = [...INITIAL_GRADES];
let memoAttendance     = [...INITIAL_ATTENDANCE];
let memoCommunications = [...INITIAL_COMMUNICATIONS];
let memoAccounts: any[] = [
  { id: "acc001", name: "Dr. Helena Vance",   role: "Administrator", initials: "HV", avatarColor: "bg-indigo-600 text-white ring-2 ring-indigo-300",  email: "helena.vance@lyceum.edu" },
  { id: "acc002", name: "Mr. Marcus Brody",   role: "Teacher",       initials: "MB", avatarColor: "bg-emerald-600 text-white ring-2 ring-emerald-300", email: "marcus.brody@lyceum.edu",  subjectArea: "Mathematics" },
  { id: "acc003", name: "Jennifer Taylor",    role: "Parent",        initials: "JT", avatarColor: "bg-amber-600 text-white ring-2 ring-amber-300",    email: "jenn.taylor@example.com",  linkedStudentId: "std008" },
  { id: "acc004", name: "Sarah Reed",         role: "Parent",        initials: "SR", avatarColor: "bg-rose-600 text-white ring-2 ring-rose-300",      email: "sarah.reed@example.com",   linkedStudentId: "std004" },
  { id: "acc005", name: "Arthur Pendelton",   role: "Super Admin",   initials: "AP", avatarColor: "bg-fuchsia-700 text-white ring-2 ring-fuchsia-300", email: "arthur.pendelton@lyceum.edu" },
  { id: "acc006", name: "Emma Chen",          role: "Student",       initials: "EC", avatarColor: "bg-indigo-500 text-white ring-2 ring-indigo-200",  email: "emma.chen@lyceum.edu",     linkedStudentId: "std001" },
  { id: "acc007", name: "Thomas Sterling",    role: "Accountant",    initials: "TS", avatarColor: "bg-teal-600 text-white ring-2 ring-teal-300",      email: "thomas.sterling@lyceum.edu" },
];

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

// ── API: DB status ─────────────────────────────────────────────────────────
app.get("/api/db-status", async (_req, res) => {
  await initDb();
  res.json({ connected: isConnected, host: currentDbConfig.host, database: currentDbConfig.database, error: connErrorMsg || null });
});

// ── API: Configure DB ──────────────────────────────────────────────────────
app.post("/api/config-db", async (req, res) => {
  try {
    const { host, user, password, database } = req.body;
    await initDb({ host: host || currentDbConfig.host, user: user || currentDbConfig.user, password: password ?? currentDbConfig.password, database: database || currentDbConfig.database });
    res.json({ success: isConnected, connected: isConnected, host: currentDbConfig.host, database: currentDbConfig.database, error: connErrorMsg || null });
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

  if (isConnected && pool) {
    try {
      const sRows  = await dbQuery("SELECT * FROM students");
      const aRows  = await dbQuery("SELECT * FROM assignments");
      const gRows  = await dbQuery("SELECT * FROM grades");
      const atRows = await dbQuery("SELECT * FROM attendance");
      const cRows  = await dbQuery("SELECT * FROM communications");
      const acRows = await dbQuery("SELECT * FROM user_accounts");

      if (sRows.length)  students       = sRows;
      if (aRows.length)  assignments    = aRows.map((r: any) => ({ ...r, dueDate: r.DUEDATE instanceof Date ? r.DUEDATE.toISOString().slice(0, 10) : String(r.DUEDATE) }));
      if (gRows.length)  grades         = gRows;
      if (atRows.length) attendance     = atRows.map((r: any) => ({ ...r, date: r.DATE instanceof Date ? r.DATE.toISOString().slice(0, 10) : String(r.DATE) }));
      if (cRows.length)  communications = cRows.map((r: any) => ({ ...r, sentAt: r.SENTAT instanceof Date ? r.SENTAT.toISOString() : String(r.SENTAT) }));
      if (acRows.length) accounts       = acRows.map((r: any) => ({ id: r.ID, name: r.NAME, role: r.ROLE, initials: r.INITIALS, avatarColor: r.AVATARCOLOR, email: r.EMAIL, linkedStudentId: r.LINKEDSTUDENTID || undefined, subjectArea: r.SUBJECTAREA || undefined }));
    } catch (dbErr: any) {
      console.error("Oracle query error on load-all, using fallback:", dbErr.message);
    }
  }

  res.json({ connected: isConnected, host: currentDbConfig.host, database: currentDbConfig.database, students, assignments, grades, attendance, communications, accounts });
});

// ── API: Students ──────────────────────────────────────────────────────────
app.post("/api/students", async (req, res) => {
  const s = req.body;
  const totalFees = s.totalFees !== undefined ? Number(s.totalFees) : 3200;
  const paidFees  = s.paidFees  !== undefined ? Number(s.paidFees)  : 1500;
  const item = { ...s, totalFees, paidFees };

  memoStudents = memoStudents.filter(x => x.id !== s.id);
  memoStudents.push(item);

  if (isConnected && pool) {
    try {
      await dbRun(
        `MERGE INTO students t
         USING (SELECT :id AS id FROM dual) src ON (t.id = src.id)
         WHEN MATCHED THEN UPDATE SET
           name=:name, gradelevel=:gradeLevel, gender=:gender,
           parentname=:parentName, parentemail=:parentEmail, parentphone=:parentPhone,
           totalfees=:totalFees, paidfees=:paidFees
         WHEN NOT MATCHED THEN INSERT
           (id, name, gradelevel, gender, parentname, parentemail, parentphone, totalfees, paidfees)
         VALUES
           (:id, :name, :gradeLevel, :gender, :parentName, :parentEmail, :parentPhone, :totalFees, :paidFees)`,
        { id: s.id, name: s.name, gradeLevel: s.gradeLevel, gender: s.gender, parentName: s.parentName, parentEmail: s.parentEmail, parentPhone: s.parentPhone || null, totalFees, paidFees }
      );
    } catch (e: any) { console.error("Oracle student upsert:", e.message); }
  }
  res.json({ success: true, item });
});

app.delete("/api/students/:id", async (req, res) => {
  const { id } = req.params;
  memoStudents = memoStudents.filter(x => x.id !== id);
  if (isConnected && pool) {
    try { await dbRun("DELETE FROM students WHERE id = :id", { id }); } catch (e: any) { console.error(e.message); }
  }
  res.json({ success: true });
});

// ── API: Assignments ───────────────────────────────────────────────────────
app.post("/api/assignments", async (req, res) => {
  const a = req.body;
  memoAssignments = memoAssignments.filter(x => x.id !== a.id);
  memoAssignments.push(a);

  if (isConnected && pool) {
    try {
      await dbRun(
        `MERGE INTO assignments t
         USING (SELECT :id AS id FROM dual) src ON (t.id = src.id)
         WHEN MATCHED THEN UPDATE SET subject=:subject, title=:title, duedate=:dueDate, maxpoints=:maxPoints
         WHEN NOT MATCHED THEN INSERT (id, subject, title, duedate, maxpoints)
         VALUES (:id, :subject, :title, :dueDate, :maxPoints)`,
        { id: a.id, subject: a.subject, title: a.title, dueDate: a.dueDate, maxPoints: a.maxPoints }
      );
    } catch (e: any) { console.error("Oracle assignment upsert:", e.message); }
  }
  res.json({ success: true, item: a });
});

app.delete("/api/assignments/:id", async (req, res) => {
  const { id } = req.params;
  memoAssignments = memoAssignments.filter(x => x.id !== id);
  if (isConnected && pool) {
    try { await dbRun("DELETE FROM assignments WHERE id = :id", { id }); } catch (e: any) { console.error(e.message); }
  }
  res.json({ success: true });
});

// ── API: Grades ────────────────────────────────────────────────────────────
app.post("/api/grades", async (req, res) => {
  const g = req.body;
  memoGrades = memoGrades.filter(x => !(x.studentId === g.studentId && x.assignmentId === g.assignmentId));
  memoGrades.push(g);

  if (isConnected && pool) {
    try {
      await dbRun(
        `MERGE INTO grades t
         USING (SELECT :studentId AS studentid, :assignmentId AS assignmentid FROM dual) src
           ON (t.studentid = src.studentid AND t.assignmentid = src.assignmentid)
         WHEN MATCHED THEN UPDATE SET score=:score
         WHEN NOT MATCHED THEN INSERT (studentid, assignmentid, score) VALUES (:studentId, :assignmentId, :score)`,
        { studentId: g.studentId, assignmentId: g.assignmentId, score: g.score }
      );
    } catch (e: any) { console.error("Oracle grade upsert:", e.message); }
  }
  res.json({ success: true, item: g });
});

app.post("/api/grades/delete", async (req, res) => {
  const { studentId, assignmentId } = req.body;
  memoGrades = memoGrades.filter(x => !(x.studentId === studentId && x.assignmentId === assignmentId));
  if (isConnected && pool) {
    try { await dbRun("DELETE FROM grades WHERE studentid = :studentId AND assignmentid = :assignmentId", { studentId, assignmentId }); } catch (e: any) { console.error(e.message); }
  }
  res.json({ success: true });
});

// ── API: Attendance ────────────────────────────────────────────────────────
app.post("/api/attendance", async (req, res) => {
  const att = req.body;
  memoAttendance = memoAttendance.filter(x => x.id !== att.id);
  memoAttendance.push(att);

  if (isConnected && pool) {
    try {
      await dbRun(
        `MERGE INTO attendance t
         USING (SELECT :id AS id FROM dual) src ON (t.id = src.id)
         WHEN MATCHED THEN UPDATE SET studentid=:studentId, attdate=:date, status=:status, notes=:notes
         WHEN NOT MATCHED THEN INSERT (id, studentid, attdate, status, notes)
         VALUES (:id, :studentId, :date, :status, :notes)`,
        { id: att.id, studentId: att.studentId, date: att.date, status: att.status, notes: att.notes || null }
      );
    } catch (e: any) { console.error("Oracle attendance upsert:", e.message); }
  }
  res.json({ success: true, item: att });
});

app.delete("/api/attendance/:id", async (req, res) => {
  const { id } = req.params;
  memoAttendance = memoAttendance.filter(x => x.id !== id);
  if (isConnected && pool) {
    try { await dbRun("DELETE FROM attendance WHERE id = :id", { id }); } catch (e: any) { console.error(e.message); }
  }
  res.json({ success: true });
});

// ── API: Communications ────────────────────────────────────────────────────
app.post("/api/communications", async (req, res) => {
  const com = req.body;
  memoCommunications = memoCommunications.filter(x => x.id !== com.id);
  memoCommunications.unshift(com);

  if (isConnected && pool) {
    try {
      const sentAt = com.sentAt ? new Date(com.sentAt) : new Date();
      await dbRun(
        `MERGE INTO communications t
         USING (SELECT :id AS id FROM dual) src ON (t.id = src.id)
         WHEN MATCHED THEN UPDATE SET
           studentid=:studentId, studentname=:studentName, recipientname=:recipientName,
           recipientemail=:recipientEmail, subject=:subject, body=:body,
           sentat=:sentAt, category=:category, tone=:tone
         WHEN NOT MATCHED THEN INSERT
           (id, studentid, studentname, recipientname, recipientemail, subject, body, sentat, category, tone)
         VALUES
           (:id, :studentId, :studentName, :recipientName, :recipientEmail, :subject, :body, :sentAt, :category, :tone)`,
        { id: com.id, studentId: com.studentId, studentName: com.studentName, recipientName: com.recipientName, recipientEmail: com.recipientEmail, subject: com.subject, body: com.body, sentAt, category: com.category, tone: com.tone }
      );
    } catch (e: any) { console.error("Oracle communication upsert:", e.message); }
  }
  res.json({ success: true, item: com });
});

app.delete("/api/communications/:id", async (req, res) => {
  const { id } = req.params;
  memoCommunications = memoCommunications.filter(x => x.id !== id);
  if (isConnected && pool) {
    try { await dbRun("DELETE FROM communications WHERE id = :id", { id }); } catch (e: any) { console.error(e.message); }
  }
  res.json({ success: true });
});

// ── API: Accounts ──────────────────────────────────────────────────────────
app.post("/api/accounts", async (req, res) => {
  const acc = req.body;
  memoAccounts = memoAccounts.filter(x => x.id !== acc.id);
  memoAccounts.push(acc);

  if (isConnected && pool) {
    try {
      await dbRun(
        `MERGE INTO user_accounts t
         USING (SELECT :id AS id FROM dual) src ON (t.id = src.id)
         WHEN MATCHED THEN UPDATE SET
           name=:name, role=:role, initials=:initials, avatarcolor=:avatarColor,
           email=:email, linkedstudentid=:linkedStudentId, subjectarea=:subjectArea
         WHEN NOT MATCHED THEN INSERT
           (id, name, role, initials, avatarcolor, email, linkedstudentid, subjectarea)
         VALUES
           (:id, :name, :role, :initials, :avatarColor, :email, :linkedStudentId, :subjectArea)`,
        { id: acc.id, name: acc.name, role: acc.role, initials: acc.initials, avatarColor: acc.avatarColor, email: acc.email, linkedStudentId: acc.linkedStudentId || null, subjectArea: acc.subjectArea || null }
      );
    } catch (e: any) { console.error("Oracle account upsert:", e.message); }
  }
  res.json({ success: true, item: acc });
});

app.delete("/api/accounts/:id", async (req, res) => {
  const { id } = req.params;
  memoAccounts = memoAccounts.filter(x => x.id !== id);
  if (isConnected && pool) {
    try { await dbRun("DELETE FROM user_accounts WHERE id = :id", { id }); } catch (e: any) { console.error(e.message); }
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
  let errors: string[] = [];

  for (const record of records) {
    try {
      if (type === "students") {
        const totalFees = record.totalFees !== undefined ? Number(record.totalFees) : 3200;
        const paidFees  = record.paidFees  !== undefined ? Number(record.paidFees)  : 0;
        const item = { ...record, totalFees, paidFees };
        memoStudents = memoStudents.filter(x => x.id !== record.id);
        memoStudents.push(item);
        if (isConnected && pool) {
          await dbRun(
            `MERGE INTO students t USING (SELECT :id AS id FROM dual) src ON (t.id = src.id)
             WHEN MATCHED THEN UPDATE SET name=:name, gradelevel=:gradeLevel, gender=:gender, parentname=:parentName, parentemail=:parentEmail, parentphone=:parentPhone, totalfees=:totalFees, paidfees=:paidFees
             WHEN NOT MATCHED THEN INSERT (id, name, gradelevel, gender, parentname, parentemail, parentphone, totalfees, paidfees) VALUES (:id, :name, :gradeLevel, :gender, :parentName, :parentEmail, :parentPhone, :totalFees, :paidFees)`,
            { id: record.id, name: record.name, gradeLevel: record.gradeLevel, gender: record.gender || "Unknown", parentName: record.parentName || "", parentEmail: record.parentEmail || "", parentPhone: record.parentPhone || null, totalFees, paidFees }
          );
        }
      } else if (type === "accounts") {
        memoAccounts = memoAccounts.filter(x => x.id !== record.id);
        memoAccounts.push(record);
        if (isConnected && pool) {
          await dbRun(
            `MERGE INTO user_accounts t USING (SELECT :id AS id FROM dual) src ON (t.id = src.id)
             WHEN MATCHED THEN UPDATE SET name=:name, role=:role, initials=:initials, avatarcolor=:avatarColor, email=:email, linkedstudentid=:linkedStudentId, subjectarea=:subjectArea
             WHEN NOT MATCHED THEN INSERT (id, name, role, initials, avatarcolor, email, linkedstudentid, subjectarea) VALUES (:id, :name, :role, :initials, :avatarColor, :email, :linkedStudentId, :subjectArea)`,
            { id: record.id, name: record.name, role: record.role, initials: record.initials || record.name.slice(0, 2).toUpperCase(), avatarColor: record.avatarColor || "bg-slate-600 text-white", email: record.email, linkedStudentId: record.linkedStudentId || null, subjectArea: record.subjectArea || null }
          );
        }
      } else if (type === "grades") {
        memoGrades = memoGrades.filter(x => !(x.studentId === record.studentId && x.assignmentId === record.assignmentId));
        memoGrades.push(record);
        if (isConnected && pool) {
          await dbRun(
            `MERGE INTO grades t USING (SELECT :studentId AS studentid, :assignmentId AS assignmentid FROM dual) src ON (t.studentid = src.studentid AND t.assignmentid = src.assignmentid)
             WHEN MATCHED THEN UPDATE SET score=:score
             WHEN NOT MATCHED THEN INSERT (studentid, assignmentid, score) VALUES (:studentId, :assignmentId, :score)`,
            { studentId: record.studentId, assignmentId: record.assignmentId, score: Number(record.score) }
          );
        }
      } else if (type === "attendance") {
        memoAttendance = memoAttendance.filter(x => x.id !== record.id);
        memoAttendance.push(record);
        if (isConnected && pool) {
          await dbRun(
            `MERGE INTO attendance t USING (SELECT :id AS id FROM dual) src ON (t.id = src.id)
             WHEN MATCHED THEN UPDATE SET studentid=:studentId, attdate=:date, status=:status, notes=:notes
             WHEN NOT MATCHED THEN INSERT (id, studentid, attdate, status, notes) VALUES (:id, :studentId, :date, :status, :notes)`,
            { id: record.id, studentId: record.studentId, date: record.date, status: record.status, notes: record.notes || null }
          );
        }
      }
      imported++;
    } catch (e: any) {
      errors.push(`Row ${imported + errors.length + 1}: ${e.message}`);
    }
  }

  res.json({ success: true, imported, errors, total: records.length });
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

    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: { temperature: 0.7 },
    });

    res.json({ text: response.text, mode: "ai" });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ── Health check ───────────────────────────────────────────────────────────
app.get("/api/health", (_req, res) => res.json({ status: "healthy", time: new Date().toISOString() }));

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
  app.listen(PORT, "0.0.0.0", () => console.log(`MwanaLearn server running on port ${PORT}`));
}

setupVite();
