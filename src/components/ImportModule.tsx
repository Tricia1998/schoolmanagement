import React, { useState, useRef } from "react";
import {
  Upload,
  FileText,
  CheckCircle,
  AlertCircle,
  X,
  Download,
  RefreshCw,
} from "lucide-react";

// ── Types ──────────────────────────────────────────────────────────────────
type ImportType =
  | "students"
  | "accounts"
  | "grades"
  | "attendance"
  | "exam_results"
  | "timetable_periods"
  | "library_books"
  | "past_papers"
  | "practice_questions"
  | "lesson_plans"
  | "notices"
  | "payroll_records"
  | "notification_templates"
  | "notification_logs"
  | "communications"
  | "assignments"
  | "ecd_items";

interface ImportResult {
  total: number;
  imported: number;
  errors: string[];
}
interface TemplateField {
  key: string;
  label: string;
  required: boolean;
  example: string;
}

type TemplateGroup = {
  label: string;
  icon: string;
  color: string;
  fields: TemplateField[];
};

const TEMPLATES: Record<ImportType, TemplateGroup> = {
  // ── Core / Originally Connected ───────────────────────────────────────────
  students: {
    label: "Students",
    icon: "🎓",
    color: "bg-indigo-50 border-indigo-200 text-indigo-700",
    fields: [
      { key: "id", label: "ID", required: true, example: "std100" },
      {
        key: "name",
        label: "Full Name",
        required: true,
        example: "Amara Osei",
      },
      {
        key: "gradeLevel",
        label: "Grade Level",
        required: true,
        example: "Form 3",
      },
      { key: "gender", label: "Gender", required: true, example: "Female" },
      {
        key: "parentName",
        label: "Parent Name",
        required: true,
        example: "Kwame Osei",
      },
      {
        key: "parentEmail",
        label: "Parent Email",
        required: true,
        example: "kwame@example.com",
      },
      {
        key: "parentPhone",
        label: "Parent Phone",
        required: false,
        example: "+12635550123",
      },
      {
        key: "totalFees",
        label: "Total Fees (USD)",
        required: false,
        example: "1200",
      },
      {
        key: "paidFees",
        label: "Paid Fees (USD)",
        required: false,
        example: "600",
      },
      { key: "status", label: "Status", required: false, example: "Active" },
    ],
  },
  accounts: {
    label: "User Accounts",
    icon: "👤",
    color: "bg-emerald-50 border-emerald-200 text-emerald-700",
    fields: [
      { key: "id", label: "ID", required: true, example: "acc100" },
      {
        key: "name",
        label: "Full Name",
        required: true,
        example: "Ms. Fatima Diallo",
      },
      {
        key: "email",
        label: "Email",
        required: true,
        example: "fatima@school.edu",
      },
      { key: "role", label: "Role", required: true, example: "Teacher" },
      {
        key: "subjectArea",
        label: "Subject Area",
        required: false,
        example: "Mathematics",
      },
      {
        key: "linkedStudentId",
        label: "Linked Student ID",
        required: false,
        example: "std001",
      },
    ],
  },
  grades: {
    label: "Grades",
    icon: "📊",
    color: "bg-amber-50 border-amber-200 text-amber-700",
    fields: [
      {
        key: "studentId",
        label: "Student ID",
        required: true,
        example: "std001",
      },
      {
        key: "assignmentId",
        label: "Assignment ID",
        required: true,
        example: "asg001",
      },
      { key: "score", label: "Score", required: true, example: "78" },
    ],
  },
  attendance: {
    label: "Attendance",
    icon: "📅",
    color: "bg-rose-50 border-rose-200 text-rose-700",
    fields: [
      { key: "id", label: "Record ID", required: true, example: "att100" },
      {
        key: "studentId",
        label: "Student ID",
        required: true,
        example: "std001",
      },
      { key: "date", label: "Date", required: true, example: "2026-06-01" },
      { key: "status", label: "Status", required: true, example: "Present" },
      {
        key: "notes",
        label: "Notes",
        required: false,
        example: "Late arrival",
      },
    ],
  },
  assignments: {
    label: "Assignments",
    icon: "📝",
    color: "bg-purple-50 border-purple-200 text-purple-700",
    fields: [
      { key: "id", label: "ID", required: true, example: "asg100" },
      {
        key: "subject",
        label: "Subject",
        required: true,
        example: "Mathematics",
      },
      {
        key: "title",
        label: "Title",
        required: true,
        example: "Algebra Quiz 1",
      },
      {
        key: "dueDate",
        label: "Due Date",
        required: true,
        example: "2026-06-15",
      },
      { key: "maxPoints", label: "Max Points", required: true, example: "100" },
    ],
  },
  communications: {
    label: "Communications",
    icon: "✉️",
    color: "bg-sky-50 border-sky-200 text-sky-700",
    fields: [
      { key: "id", label: "ID", required: true, example: "com100" },
      {
        key: "studentId",
        label: "Student ID",
        required: true,
        example: "std001",
      },
      {
        key: "studentName",
        label: "Student Name",
        required: true,
        example: "Amara Osei",
      },
      {
        key: "recipientName",
        label: "Recipient Name",
        required: true,
        example: "Kwame Osei",
      },
      {
        key: "recipientEmail",
        label: "Recipient Email",
        required: true,
        example: "kwame@example.com",
      },
      {
        key: "subject",
        label: "Subject",
        required: true,
        example: "Term Progress Update",
      },
      {
        key: "body",
        label: "Body",
        required: true,
        example: "Dear Parent, ...",
      },
      {
        key: "sentAt",
        label: "Sent At (ISO)",
        required: true,
        example: "2026-06-01T08:00:00Z",
      },
      {
        key: "category",
        label: "Category",
        required: true,
        example: "performance",
      },
      { key: "tone", label: "Tone", required: true, example: "encouraging" },
    ],
  },
  ecd_items: {
    label: "ECD Items",
    icon: "🧒",
    color: "bg-pink-50 border-pink-200 text-pink-700",
    fields: [
      { key: "id", label: "ID", required: true, example: "ecd100" },
      { key: "name", label: "Name", required: true, example: "Elephant" },
      {
        key: "category",
        label: "Category",
        required: true,
        example: "Animals",
      },
      { key: "imageUrl", label: "Emoji/URL", required: true, example: "🐘" },
      {
        key: "description",
        label: "Description",
        required: true,
        example: "A large land animal.",
      },
      {
        key: "funFact",
        label: "Fun Fact",
        required: false,
        example: "Elephants never forget!",
      },
    ],
  },
  // ── New Tables ────────────────────────────────────────────────────────────
  exam_results: {
    label: "Exam Results",
    icon: "🏆",
    color: "bg-indigo-50 border-indigo-300 text-indigo-800",
    fields: [
      { key: "id", label: "ID", required: true, example: "er100" },
      {
        key: "studentId",
        label: "Student ID",
        required: true,
        example: "std001",
      },
      { key: "term", label: "Term", required: true, example: "Term 1" },
      { key: "year", label: "Year", required: true, example: "2026" },
      {
        key: "examType",
        label: "Exam Type",
        required: true,
        example: "End of Term",
      },
      {
        key: "subject",
        label: "Subject",
        required: true,
        example: "Mathematics",
      },
      { key: "score", label: "Score", required: true, example: "85" },
      { key: "maxScore", label: "Max Score", required: true, example: "100" },
      { key: "grade", label: "Grade", required: true, example: "A" },
      { key: "points", label: "Points", required: true, example: "12" },
      {
        key: "remarks",
        label: "Remarks",
        required: false,
        example: "Excellent",
      },
      {
        key: "teacherName",
        label: "Teacher",
        required: false,
        example: "Mr. Osei",
      },
    ],
  },
  timetable_periods: {
    label: "Timetable",
    icon: "🗓️",
    color: "bg-teal-50 border-teal-200 text-teal-700",
    fields: [
      { key: "id", label: "ID", required: true, example: "tp100" },
      { key: "day", label: "Day", required: true, example: "Monday" },
      { key: "period", label: "Period No.", required: true, example: "1" },
      {
        key: "subject",
        label: "Subject",
        required: true,
        example: "Mathematics",
      },
      { key: "teacher", label: "Teacher", required: true, example: "Mr. Osei" },
      { key: "room", label: "Room", required: true, example: "Room 101" },
      {
        key: "startTime",
        label: "Start Time",
        required: true,
        example: "07:00",
      },
      { key: "endTime", label: "End Time", required: true, example: "07:45" },
      {
        key: "gradeLevel",
        label: "Grade Level",
        required: true,
        example: "Form 3",
      },
    ],
  },
  library_books: {
    label: "Library Books",
    icon: "📚",
    color: "bg-orange-50 border-orange-200 text-orange-700",
    fields: [
      { key: "id", label: "ID", required: true, example: "bk100" },
      {
        key: "title",
        label: "Title",
        required: true,
        example: "New General Mathematics",
      },
      {
        key: "author",
        label: "Author",
        required: true,
        example: "J.B. Channon",
      },
      {
        key: "isbn",
        label: "ISBN",
        required: false,
        example: "978-0-582-60338-3",
      },
      {
        key: "category",
        label: "Category/Subject",
        required: true,
        example: "Mathematics",
      },
      { key: "copies", label: "Total Copies", required: true, example: "25" },
      { key: "available", label: "Available", required: true, example: "20" },
      {
        key: "borrowerId",
        label: "Borrower ID",
        required: false,
        example: "std001",
      },
      {
        key: "borrowerName",
        label: "Borrower Name",
        required: false,
        example: "Amara Osei",
      },
      {
        key: "borrowDate",
        label: "Borrow Date",
        required: false,
        example: "2026-06-01",
      },
      {
        key: "dueDate",
        label: "Due Date",
        required: false,
        example: "2026-06-15",
      },
    ],
  },
  past_papers: {
    label: "Past Papers",
    icon: "🗒️",
    color: "bg-red-50 border-red-200 text-red-700",
    fields: [
      { key: "id", label: "ID", required: true, example: "pp100" },
      {
        key: "title",
        label: "Title",
        required: true,
        example: "ZIMSEC Maths Paper 1 2025",
      },
      {
        key: "subject",
        label: "Subject",
        required: true,
        example: "Mathematics",
      },
      { key: "examType", label: "Exam Type", required: true, example: "KCSE" },
      { key: "year", label: "Year", required: true, example: "2025" },
      { key: "term", label: "Term", required: false, example: "Term 1" },
      {
        key: "uploadedBy",
        label: "Uploaded By",
        required: false,
        example: "Mr. Kamau",
      },
      {
        key: "fileUrl",
        label: "File URL",
        required: false,
        example: "https://...",
      },
      { key: "downloads", label: "Downloads", required: false, example: "0" },
    ],
  },
  practice_questions: {
    label: "Practice Questions",
    icon: "❓",
    color: "bg-lime-50 border-lime-200 text-lime-700",
    fields: [
      { key: "id", label: "ID", required: true, example: "pq100" },
      {
        key: "subject",
        label: "Subject",
        required: true,
        example: "Mathematics",
      },
      {
        key: "topic",
        label: "Topic",
        required: true,
        example: "Quadratic Equations",
      },
      {
        key: "difficulty",
        label: "Difficulty",
        required: true,
        example: "Medium",
      },
      {
        key: "question",
        label: "Question",
        required: true,
        example: "Solve x²-5x+6=0",
      },
      {
        key: "options",
        label: "Options (JSON)",
        required: true,
        example: '["x=2,x=3","x=1,x=6"]',
      },
      {
        key: "correctAnswer",
        label: "Correct Answer",
        required: true,
        example: "x=2,x=3",
      },
      {
        key: "explanation",
        label: "Explanation",
        required: false,
        example: "Factor: (x-2)(x-3)=0",
      },
      {
        key: "createdBy",
        label: "Created By",
        required: false,
        example: "Dr. Kamau",
      },
    ],
  },
  lesson_plans: {
    label: "Lesson Plans",
    icon: "🗃️",
    color: "bg-violet-50 border-violet-200 text-violet-700",
    fields: [
      { key: "id", label: "ID", required: true, example: "lp100" },
      {
        key: "subject",
        label: "Subject",
        required: true,
        example: "Mathematics",
      },
      {
        key: "topic",
        label: "Topic",
        required: true,
        example: "Quadratic Equations",
      },
      {
        key: "gradeLevel",
        label: "Grade Level",
        required: true,
        example: "Form 3",
      },
      {
        key: "objectives",
        label: "Objectives",
        required: true,
        example: "Define quadratic equations",
      },
      {
        key: "materials",
        label: "Materials",
        required: false,
        example: "Whiteboard|Markers|Textbook",
      },
      {
        key: "activities",
        label: "Activities",
        required: true,
        example: "Group work on factorisation",
      },
      {
        key: "assessment",
        label: "Assessment",
        required: false,
        example: "Exit ticket: solve 2 equations",
      },
      {
        key: "duration",
        label: "Duration (min)",
        required: true,
        example: "80",
      },
      {
        key: "createdBy",
        label: "Created By",
        required: false,
        example: "Dr. Kamau",
      },
    ],
  },
  notices: {
    label: "Notices",
    icon: "📢",
    color: "bg-yellow-50 border-yellow-300 text-yellow-800",
    fields: [
      { key: "id", label: "ID", required: true, example: "ntc100" },
      {
        key: "title",
        label: "Title",
        required: true,
        example: "End of Term Exams",
      },
      {
        key: "body",
        label: "Body",
        required: true,
        example: "Exams begin Monday...",
      },
      { key: "category", label: "Category", required: true, example: "Exam" },
      {
        key: "targetAudience",
        label: "Target Audience",
        required: true,
        example: "All",
      },
      {
        key: "targetGrade",
        label: "Target Grade",
        required: false,
        example: "Form 4",
      },
      {
        key: "startDate",
        label: "Start Date",
        required: true,
        example: "2026-06-01",
      },
      {
        key: "endDate",
        label: "End Date",
        required: true,
        example: "2026-06-09",
      },
      {
        key: "createdBy",
        label: "Created By",
        required: false,
        example: "Administration",
      },
    ],
  },
  payroll_records: {
    label: "Payroll Records",
    icon: "💰",
    color: "bg-emerald-50 border-emerald-300 text-emerald-800",
    fields: [
      { key: "id", label: "ID", required: true, example: "pr100" },
      {
        key: "employeeId",
        label: "Employee ID",
        required: true,
        example: "acc001",
      },
      {
        key: "employeeName",
        label: "Employee Name",
        required: true,
        example: "Ms. Fatima Diallo",
      },
      {
        key: "period",
        label: "Period (YYYY-MM)",
        required: true,
        example: "2026-06",
      },
      {
        key: "amount",
        label: "Net Amount (USD)",
        required: true,
        example: "3200.00",
      },
      {
        key: "paymentDate",
        label: "Payment Date",
        required: true,
        example: "2026-06-28",
      },
      { key: "status", label: "Status", required: true, example: "Paid" },
      {
        key: "method",
        label: "Payment Method",
        required: false,
        example: "Bank Transfer",
      },
      { key: "notes", label: "Notes", required: false, example: "June salary" },
    ],
  },
  notification_templates: {
    label: "Notification Templates",
    icon: "📩",
    color: "bg-cyan-50 border-cyan-200 text-cyan-700",
    fields: [
      { key: "id", label: "ID", required: true, example: "nt100" },
      {
        key: "name",
        label: "Template Name",
        required: true,
        example: "Monthly Fee Reminder",
      },
      { key: "type", label: "Type", required: true, example: "both" },
      {
        key: "subject",
        label: "Email Subject",
        required: false,
        example: "Fee Balance Reminder",
      },
      {
        key: "message",
        label: "Message Body",
        required: true,
        example: "Dear {parentName},...",
      },
      {
        key: "targetAudience",
        label: "Target Audience",
        required: true,
        example: "Parents",
      },
    ],
  },
  notification_logs: {
    label: "Notification Logs",
    icon: "🪵",
    color: "bg-slate-50 border-slate-300 text-slate-700",
    fields: [
      { key: "id", label: "ID", required: true, example: "nl100" },
      {
        key: "templateId",
        label: "Template ID",
        required: true,
        example: "nt100",
      },
      {
        key: "templateName",
        label: "Template Name",
        required: true,
        example: "Monthly Fee Reminder",
      },
      {
        key: "recipient",
        label: "Recipient",
        required: true,
        example: "parent@example.com",
      },
      { key: "channel", label: "Channel", required: true, example: "email" },
      {
        key: "sentAt",
        label: "Sent At (ISO)",
        required: true,
        example: "2026-06-28T08:00:00Z",
      },
      { key: "status", label: "Status", required: true, example: "sent" },
      { key: "error", label: "Error", required: false, example: "" },
    ],
  },
};

// ── Group definitions for the UI grid ─────────────────────────────────────
const IMPORT_GROUPS: { label: string; types: ImportType[] }[] = [
  {
    label: "Core School Data",
    types: [
      "students",
      "accounts",
      "grades",
      "attendance",
      "assignments",
      "communications",
    ],
  },
  {
    label: "Academics",
    types: [
      "exam_results",
      "timetable_periods",
      "past_papers",
      "practice_questions",
      "lesson_plans",
    ],
  },
  {
    label: "Administration",
    types: ["library_books", "notices", "payroll_records", "ecd_items"],
  },
  {
    label: "Notifications",
    types: ["notification_templates", "notification_logs"],
  },
];

// ── CSV parser ─────────────────────────────────────────────────────────────
function parseCSV(text: string): Record<string, string>[] {
  const lines = text
    .trim()
    .split("\n")
    .filter((l) => l.trim());
  if (lines.length < 2) return [];
  const headers = lines[0]
    .split(",")
    .map((h) => h.trim().replace(/^"|"$/g, ""));
  return lines.slice(1).map((line) => {
    // handle quoted fields that may contain commas
    const values: string[] = [];
    let cur = "";
    let inQ = false;
    for (const ch of line) {
      if (ch === '"') {
        inQ = !inQ;
      } else if (ch === "," && !inQ) {
        values.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    values.push(cur.trim());
    const row: Record<string, string> = {};
    headers.forEach((h, i) => {
      row[h] = values[i] ?? "";
    });
    return row;
  });
}

// ── CSV / JSON template generator ─────────────────────────────────────────
function generateCSVTemplate(type: ImportType): string {
  const { fields } = TEMPLATES[type];
  const header = fields.map((f) => f.key).join(",");
  const example = fields.map((f) => `"${f.example}"`).join(",");
  return `${header}\n${example}`;
}

function downloadTemplate(type: ImportType) {
  const csv = generateCSVTemplate(type);
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `mwanalearn_${type}_template.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ── Download ALL templates as one ZIP-like batch ───────────────────────────
function downloadAllTemplates() {
  const all = Object.keys(TEMPLATES) as ImportType[];
  all.forEach((type, idx) => {
    setTimeout(() => downloadTemplate(type), idx * 150);
  });
}

// ── Component ──────────────────────────────────────────────────────────────
interface Props {
  currentUserRole: string;
  currentUserCentralAccountId?: string;
  currentUserName?: string;
  currentUserSchoolName?: string;
  onImportComplete?: (type: string, count: number) => void;
}

export default function ImportModule({
  currentUserRole,
  currentUserCentralAccountId,
  currentUserName,
  currentUserSchoolName,
  onImportComplete,
}: Props) {
  const [activeType, setActiveType] = useState<ImportType>("students");
  const [preview, setPreview] = useState<Record<string, string>[]>([]);
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState<ImportResult | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [parseError, setParseError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const canImport = ["Super Admin", "Administrator", "School Admin"].includes(
    currentUserRole,
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setResult(null);
    setParseError("");

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      try {
        let records: Record<string, string>[] = [];
        if (file.name.endsWith(".json")) {
          records = JSON.parse(text);
          if (!Array.isArray(records))
            throw new Error("JSON must be an array of objects");
        } else {
          records = parseCSV(text);
        }
        if (records.length === 0) throw new Error("No data rows found in file");
        setPreview(
          records.map((r) => ({
            ...r,
            importedBy: r.importedBy || "",
            importedByRole: r.importedByRole || "",
            centralAccountId: r.centralAccountId || "",
            schoolName: r.schoolName || currentUserSchoolName || "",
          })),
        );
      } catch (err: any) {
        setParseError(err.message);
        setPreview([]);
      }
    };
    reader.readAsText(file);
  };

  const handleImport = async () => {
    if (preview.length === 0) return;
    setIsImporting(true);
    setResult(null);
    try {
      const enriched = preview.map((record) => ({
        ...record,
        importedBy: currentUserName || "Unknown",
        importedByRole: currentUserRole,
        centralAccountId: currentUserCentralAccountId || undefined,
        schoolName: currentUserSchoolName || "",
      }));
      const response = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: activeType, records: enriched }),
      });
      const data: ImportResult = await response.json();
      setResult(data);
      if (data.imported > 0) onImportComplete?.(activeType, data.imported);
    } catch (err: any) {
      setResult({ total: preview.length, imported: 0, errors: [err.message] });
    } finally {
      setIsImporting(false);
    }
  };

  const handleReset = () => {
    setPreview([]);
    setFileName("");
    setResult(null);
    setParseError("");
    if (fileRef.current) fileRef.current.value = "";
  };

  const template = TEMPLATES[activeType];
  const previewCols = template.fields.map((f) => f.key);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-slate-900">
            Data Import
          </h2>
          <p className="text-slate-500 mt-1">
            Bulk-import data into all 17 tables from CSV or JSON files.
          </p>
          {currentUserSchoolName && (
            <p className="text-slate-400 text-sm mt-2">
              Importing as school: <strong>{currentUserSchoolName}</strong>
            </p>
          )}
        </div>
        <div className="flex gap-2 flex-wrap">
          {!canImport && (
            <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl px-4 py-2 text-xs font-black text-amber-800">
              ⚠️ Super Admin or Administrator access required
            </div>
          )}
          <button
            onClick={downloadAllTemplates}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-700 text-white font-black text-xs uppercase tracking-widest rounded-2xl border-2 border-slate-900 shadow-[3px_3px_0px_#64748b] hover:-translate-y-0.5 transition-all"
          >
            <Download className="w-4 h-4" /> Download All Templates
          </button>
        </div>
      </div>

      {/* Type selector — grouped */}
      <div className="space-y-4">
        {IMPORT_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">
              {group.label}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {group.types.map((type) => {
                const t = TEMPLATES[type];
                const isActive = activeType === type;
                return (
                  <button
                    key={type}
                    onClick={() => {
                      setActiveType(type);
                      handleReset();
                    }}
                    className={`rounded-2xl border-2 p-3 text-left transition-all hover:-translate-y-0.5 ${
                      isActive
                        ? "bg-indigo-600 text-white border-slate-900 shadow-[3px_3px_0px_#0f172a]"
                        : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
                    }`}
                  >
                    <div className="text-xl mb-1">{t.icon}</div>
                    <div
                      className={`text-[9px] font-black uppercase tracking-widest leading-tight ${isActive ? "text-indigo-200" : "text-slate-400"}`}
                    >
                      {t.label}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Field reference + download */}
        <div className="space-y-4">
          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[3px_3px_0px_#0f172a] overflow-hidden">
            <div className="bg-slate-900 px-5 py-3 flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-widest text-white">
                {template.icon} {template.label}
              </span>
              <span className="text-[9px] text-slate-400 font-mono">
                {template.fields.length} fields
              </span>
            </div>
            <div className="divide-y divide-slate-50 max-h-96 overflow-y-auto">
              {template.fields.map((f) => (
                <div
                  key={f.key}
                  className="px-4 py-2 flex items-start justify-between gap-2"
                >
                  <div>
                    <span className="text-xs font-black text-slate-900 font-mono">
                      {f.key}
                    </span>
                    <span className="text-[10px] text-slate-400 block">
                      {f.label}
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    {f.required ? (
                      <span className="text-[9px] font-black bg-red-100 text-red-700 px-1.5 py-0.5 rounded uppercase">
                        Required
                      </span>
                    ) : (
                      <span className="text-[9px] font-black bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded uppercase">
                        Optional
                      </span>
                    )}
                    <span className="text-[9px] text-slate-400 font-mono block mt-0.5 truncate max-w-[100px]">
                      {f.example}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={() => downloadTemplate(activeType)}
            className="w-full flex items-center justify-center gap-2 py-3 bg-white border-2 border-slate-900 rounded-2xl text-xs font-black uppercase tracking-widest text-slate-700 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all"
          >
            <Download className="w-4 h-4" />
            Download {template.label} Template
          </button>
        </div>

        {/* Right: Upload + preview + import */}
        <div className="lg:col-span-2 space-y-4">
          {/* Upload zone */}
          <div
            onClick={() => canImport && fileRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all ${
              canImport
                ? "border-slate-300 hover:border-indigo-400 hover:bg-indigo-50/30 cursor-pointer"
                : "border-slate-200 bg-slate-50 cursor-not-allowed opacity-60"
            }`}
          >
            <Upload className="w-10 h-10 mx-auto text-slate-300 mb-3" />
            <p className="text-sm font-black text-slate-700">
              {fileName
                ? fileName
                : `Click to upload ${template.label} CSV or JSON`}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Supports .csv and .json formats
            </p>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.json"
              className="hidden"
              onChange={handleFileChange}
              disabled={!canImport}
            />
          </div>

          {/* Parse error */}
          {parseError && (
            <div className="bg-red-50 border-2 border-red-300 rounded-2xl px-5 py-3 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-black text-red-800">
                  File parse error
                </p>
                <p className="text-xs text-red-600 mt-0.5">{parseError}</p>
              </div>
            </div>
          )}

          {/* Preview table */}
          {preview.length > 0 && !result && (
            <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[3px_3px_0px_#0f172a] overflow-hidden">
              <div className="bg-slate-900 px-5 py-3 flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-widest text-white">
                  Preview — {preview.length} row
                  {preview.length !== 1 ? "s" : ""} detected
                </span>
                <button
                  onClick={handleReset}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="overflow-x-auto max-h-64">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
                    <tr>
                      {previewCols.map((col) => (
                        <th
                          key={col}
                          className="px-3 py-2 text-left font-black text-slate-500 uppercase tracking-wider whitespace-nowrap"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {preview.slice(0, 20).map((row, i) => (
                      <tr key={i} className="hover:bg-slate-50/50">
                        {previewCols.map((col) => (
                          <td
                            key={col}
                            className="px-3 py-2 text-slate-700 font-mono whitespace-nowrap max-w-[140px] truncate"
                          >
                            {row[col] || (
                              <span className="text-slate-300">—</span>
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {preview.length > 20 && (
                <div className="px-5 py-2 bg-slate-50 border-t border-slate-100 text-xs text-slate-400 font-semibold">
                  Showing first 20 of {preview.length} rows
                </div>
              )}
              <div className="px-5 py-4 border-t border-slate-100 flex gap-3">
                <button
                  onClick={handleImport}
                  disabled={isImporting || !canImport}
                  className="flex-1 flex items-center justify-center gap-2 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-black text-xs uppercase tracking-widest rounded-xl border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] transition-all"
                >
                  {isImporting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />{" "}
                      Importing...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" /> Import {preview.length}{" "}
                      Records
                    </>
                  )}
                </button>
                <button
                  onClick={handleReset}
                  className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-xs uppercase tracking-widest rounded-xl border-2 border-slate-200 transition-all"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Result */}
          {result && (
            <div
              className={`border-2 rounded-2xl overflow-hidden shadow-[3px_3px_0px_#0f172a] ${result.errors.length === 0 ? "border-emerald-400" : "border-amber-400"}`}
            >
              <div
                className={`px-5 py-3 flex items-center gap-3 ${result.errors.length === 0 ? "bg-emerald-600" : "bg-amber-500"}`}
              >
                {result.errors.length === 0 ? (
                  <CheckCircle className="w-5 h-5 text-white" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-white" />
                )}
                <span className="text-xs font-black uppercase tracking-widest text-white">
                  {result.errors.length === 0
                    ? "Import Successful"
                    : "Import Completed with Warnings"}
                </span>
              </div>
              <div className="bg-white p-5 space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  {[
                    {
                      label: "Total Rows",
                      value: result.total,
                      color: "text-slate-700",
                    },
                    {
                      label: "Imported",
                      value: result.imported,
                      color: "text-emerald-700",
                    },
                    {
                      label: "Errors",
                      value: result.errors.length,
                      color:
                        result.errors.length > 0
                          ? "text-red-700"
                          : "text-slate-400",
                    },
                  ].map((s) => (
                    <div key={s.label} className="text-center">
                      <div className={`text-2xl font-black ${s.color}`}>
                        {s.value}
                      </div>
                      <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">
                        {s.label}
                      </div>
                    </div>
                  ))}
                </div>
                {result.errors.length > 0 && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-3 space-y-1 max-h-32 overflow-y-auto">
                    {result.errors.map((err, i) => (
                      <p key={i} className="text-xs text-red-700 font-mono">
                        {err}
                      </p>
                    ))}
                  </div>
                )}
                <button
                  onClick={handleReset}
                  className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-xs uppercase tracking-widest rounded-xl border-2 border-slate-200 transition-all"
                >
                  Import Another File
                </button>
              </div>
            </div>
          )}

          {/* Empty state */}
          {preview.length === 0 && !parseError && !result && (
            <div className="bg-white border-2 border-slate-200 rounded-2xl p-8 text-center text-slate-400 space-y-2">
              <FileText className="w-10 h-10 mx-auto opacity-30" />
              <p className="font-black text-sm">No file loaded yet</p>
              <p className="text-xs">
                Download the CSV template, fill it in, then upload it here.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Instructions */}
      <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-6">
        <h4 className="text-sm font-black text-slate-900 mb-3">
          📋 How to Import
        </h4>
        <ol className="text-xs text-slate-600 space-y-1.5 list-decimal pl-4">
          <li>
            Select the data type from the groups above — 17 tables supported.
          </li>
          <li>
            Click <strong>Download Template</strong> to get a pre-formatted CSV
            with correct column headers and one example row.
          </li>
          <li>
            Fill in your data —{" "}
            <span className="text-red-600 font-black">Required</span> fields
            must not be empty.
          </li>
          <li>
            Save the file as <strong>.csv</strong> (comma-separated) or{" "}
            <strong>.json</strong> (array of objects).
          </li>
          <li>
            Upload the file — review the data preview table before committing.
          </li>
          <li>
            Click <strong>Import Records</strong> — saved to MySQL if connected,
            or in-memory store as fallback.
          </li>
          <li>
            Existing records with the same ID are <strong>updated</strong>; new
            IDs are <strong>inserted</strong>.
          </li>
          <li>
            Use <strong>Download All Templates</strong> to get all 17 CSV
            templates at once.
          </li>
        </ol>

        {/* All templates quick-download grid */}
        <div className="mt-4 pt-4 border-t border-slate-200">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3">
            Quick Download — Individual Templates
          </p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(TEMPLATES) as ImportType[]).map((type) => (
              <button
                key={type}
                onClick={() => downloadTemplate(type)}
                className="flex items-center gap-1 text-[10px] font-black bg-white border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50 text-slate-700 px-2.5 py-1.5 rounded-lg transition-all"
              >
                {TEMPLATES[type].icon} {TEMPLATES[type].label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
