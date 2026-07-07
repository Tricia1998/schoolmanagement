export interface MedicalInfo {
  allergies?: string;
  conditions?: string;
  emergencyContact?: string;
  notes?: string;
}

export interface DisciplineRecord {
  id: string;
  date: string; // YYYY-MM-DD
  incident: string;
  actionTaken: string;
  reportedBy: string;
  notes?: string;
}

export interface Student {
  id: string;
  name: string;
  gradeLevel: string;
  gender: string;
  parentName: string;
  parentEmail: string;
  parentPhone: string;
  totalFees?: number;
  paidFees?: number;
  status?: 'Active' | 'Transferred' | 'Graduated' | 'Withdrawn';
  transferDate?: string;
  graduationDate?: string;
  medicalInfo?: MedicalInfo;
  disciplineRecords?: DisciplineRecord[];
  centralAccountId?: string;
  importedBy?: string;
  importedByRole?: string;
  /** School isolation — matches the schoolId column on the students table */
  schoolId?: string;
  schoolName?: string;
}

export type Subject = 'Mathematics' | 'Science' | 'English Literature' | 'History' | 'Art & Design';

export interface Assignment {
  id: string;
  subject: Subject;
  title: string;
  dueDate: string;
  maxPoints: number;
}

export interface Grade {
  studentId: string;
  assignmentId: string;
  score: number;
}

export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Excused';

export interface AttendanceRecord {
  id: string;
  studentId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  notes?: string;
}

export interface CommunicationLog {
  id: string;
  studentId: string;
  studentName: string;
  recipientName: string;
  recipientEmail: string;
  subject: string;
  body: string;
  sentAt: string; // ISO String
  category: 'performance' | 'attendance' | 'behavior' | 'announcement';
  tone: 'encouraging' | 'firm' | 'informative' | 'celebratory';
}

export type StaffAttendanceStatus = 'Present' | 'Absent' | 'On Leave' | 'Remote';
export type LeaveType = 'Vacation' | 'Sick' | 'Personal' | 'Professional Development';
export type LeaveStatus = 'Pending' | 'Approved' | 'Declined';
export type PayFrequency = 'Monthly' | 'Bi-Weekly' | 'Weekly';
export type TimetableDay = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';

export interface StaffAttendanceRecord {
  id: string;
  employeeId: string;
  date: string; // YYYY-MM-DD
  status: StaffAttendanceStatus;
  notes?: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  startDate: string;
  endDate: string;
  type: LeaveType;
  status: LeaveStatus;
  reason: string;
  submittedAt: string;
}

export type PaymentRequestStatus = 'Pending' | 'Approved' | 'Declined';

export interface PaymentRequest {
  id: string;
  studentId: string;
  submittedBy: string;
  submittedByName: string;
  amount: number;
  receiptFileName?: string;
  receiptMimeType?: string;
  receiptDataUrl?: string;
  note?: string;
  status: PaymentRequestStatus;
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewNote?: string;
}

export interface TimetableSlot {
  id: string;
  employeeId: string;
  subject: string;
  day: TimetableDay;
  startTime: string;
  endTime: string;
  room?: string;
}

export interface EmployeeProfile {
  employeeNumber: string;
  position: string;
  department: string;
  hireDate: string;
  salary: number;
  payFrequency: PayFrequency;
  leaveBalance: number;
  performanceRating: number;
  performanceNotes?: string;
  timetable?: TimetableSlot[];
  attendanceRecords?: StaffAttendanceRecord[];
  leaveRequests?: LeaveRequest[];
}

export type SubscriptionPlan = 'demo' | 'basic' | 'standard' | 'premium';
export type AccountType = 'staff' | 'parent' | 'student' | 'school' | 'demo';

export interface UserAccount {
  id: string;
  name: string;
  role: 'Super Admin' | 'School' | 'School Admin' | 'Administrator' | 'Teacher' | 'Student' | 'Accountant' | 'Parent' | 'Librarian';
  initials: string;
  avatarColor: string;
  email: string;
  centralAccountId?: string;
  linkedStudentId?: string;
  subjectArea?: string;
  employeeProfile?: EmployeeProfile;
  /** School isolation — matches the schoolId column on user_accounts table */
  schoolId?: string;
  // Subscription / expiry fields
  accountType?: AccountType;           // 'demo' | 'parent' | 'student' | 'staff' | 'school'
  subscriptionPlan?: SubscriptionPlan; // 'demo' | 'basic' | 'standard' | 'premium'
  subscriptionExpiry?: string;         // ISO date string YYYY-MM-DD or null = never expires
  registeredAt?: string;               // ISO timestamp when account was created
  isExpired?: boolean;                 // computed client-side convenience flag
}

export type AssetCategory = 'Furniture' | 'Technology' | 'Sports Equipment' | 'Library' | 'Laboratory' | 'Transport' | 'Other';
export type AssetStatus = 'Available' | 'In Use' | 'Maintenance' | 'Retired' | 'Lost';

export interface Asset {
  id: string;
  name: string;
  category: AssetCategory;
  serialNumber?: string;
  purchaseDate: string;
  purchasePrice: number;
  currentValue: number;
  status: AssetStatus;
  location: string;
  assignedTo?: string;
  notes?: string;
}

