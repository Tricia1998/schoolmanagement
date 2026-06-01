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

export interface UserAccount {
  id: string;
  name: string;
  role: 'Super Admin' | 'Administrator' | 'Teacher' | 'Student' | 'Accountant' | 'Parent' | 'Librarian';
  initials: string;
  avatarColor: string;
  email: string;
  linkedStudentId?: string;
  subjectArea?: string;
  employeeProfile?: EmployeeProfile;
}

