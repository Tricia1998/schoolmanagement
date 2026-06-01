import { Student, Assignment, Grade, AttendanceRecord, CommunicationLog } from './types';

export const INITIAL_STUDENTS: Student[] = [
  {
    id: 'std001',
    name: 'Emma Chen',
    gradeLevel: '10th Grade',
    gender: 'Female',
    parentName: 'Ying Chen',
    parentEmail: 'ying.chen@example.com',
    parentPhone: '(555) 012-3456',
    totalFees: 3200,
    paidFees: 3200
  },
  {
    id: 'std002',
    name: 'Liam Carter',
    gradeLevel: '10th Grade',
    gender: 'Male',
    parentName: 'Marcus Carter',
    parentEmail: 'm.carter@example.com',
    parentPhone: '(555) 012-3457',
    totalFees: 3200,
    paidFees: 2100
  },
  {
    id: 'std003',
    name: 'Sophia Martinez',
    gradeLevel: '10th Grade',
    gender: 'Female',
    parentName: 'Elena Martinez',
    parentEmail: 'elena.m@example.com',
    parentPhone: '(555) 012-3458',
    totalFees: 3200,
    paidFees: 1500
  },
  {
    id: 'std004',
    name: 'Jackson Reed',
    gradeLevel: '10th Grade',
    gender: 'Male',
    parentName: 'Sarah Reed',
    parentEmail: 'sarah.reed@example.com',
    parentPhone: '(555) 012-3459',
    totalFees: 3200,
    paidFees: 3200
  },
  {
    id: 'std005',
    name: 'Noah Thompson',
    gradeLevel: '10th Grade',
    gender: 'Male',
    parentName: 'David Thompson',
    parentEmail: 'd.thompson@example.com',
    parentPhone: '(555) 012-3460',
    totalFees: 3200,
    paidFees: 1200
  },
  {
    id: 'std006',
    name: 'Olivia Davis',
    gradeLevel: '10th Grade',
    gender: 'Female',
    parentName: 'Robert Davis',
    parentEmail: 'rob.davis@example.com',
    parentPhone: '(555) 012-3461',
    totalFees: 3200,
    paidFees: 3200
  },
  {
    id: 'std007',
    name: 'Ethan Wilson',
    gradeLevel: '10th Grade',
    gender: 'Male',
    parentName: 'Amanda Wilson',
    parentEmail: 'amanda.w@example.com',
    parentPhone: '(555) 012-3462',
    totalFees: 3200,
    paidFees: 2800
  },
  {
    id: 'std008',
    name: 'Isabella Taylor',
    gradeLevel: '10th Grade',
    gender: 'Female',
    parentName: 'Jennifer Taylor',
    parentEmail: 'jenn.taylor@example.com',
    parentPhone: '(555) 012-3463',
    totalFees: 3200,
    paidFees: 3200
  }
];

export const INITIAL_ASSIGNMENTS: Assignment[] = [
  {
    id: 'asg001',
    subject: 'Mathematics',
    title: 'Algebra Quiz 1',
    dueDate: '2026-05-15',
    maxPoints: 100
  },
  {
    id: 'asg002',
    subject: 'Mathematics',
    title: 'Quadratic Functions Test',
    dueDate: '2026-05-22',
    maxPoints: 150
  },
  {
    id: 'asg003',
    subject: 'Science',
    title: 'Cellular Biology Lab',
    dueDate: '2026-05-12',
    maxPoints: 100
  },
  {
    id: 'asg004',
    subject: 'Science',
    title: 'Photosynthesis Quiz',
    dueDate: '2026-05-20',
    maxPoints: 50
  },
  {
    id: 'asg005',
    subject: 'English Literature',
    title: 'Macbeth Character Study Essay',
    dueDate: '2026-05-18',
    maxPoints: 100
  },
  {
    id: 'asg006',
    subject: 'English Literature',
    title: 'Vocabulary Quiz 4',
    dueDate: '2026-05-25',
    maxPoints: 50
  },
  {
    id: 'asg007',
    subject: 'History',
    title: 'American Revolution Presentation',
    dueDate: '2026-05-14',
    maxPoints: 100
  },
  {
    id: 'asg008',
    subject: 'History',
    title: 'Civil War Chronology',
    dueDate: '2026-05-26',
    maxPoints: 80
  },
  {
    id: 'asg009',
    subject: 'Art & Design',
    title: 'Color Theory Watercolor',
    dueDate: '2026-05-19',
    maxPoints: 150
  }
];

// Seed standard grades
export const INITIAL_GRADES: Grade[] = [
  // Emma Chen
  { studentId: 'std001', assignmentId: 'asg001', score: 95 },
  { studentId: 'std001', assignmentId: 'asg002', score: 142 },
  { studentId: 'std001', assignmentId: 'asg003', score: 98 },
  { studentId: 'std001', assignmentId: 'asg004', score: 48 },
  { studentId: 'std001', assignmentId: 'asg005', score: 92 },
  { studentId: 'std001', assignmentId: 'asg006', score: 47 },
  { studentId: 'std001', assignmentId: 'asg007', score: 96 },
  { studentId: 'std001', assignmentId: 'asg008', score: 78 },
  { studentId: 'std001', assignmentId: 'asg009', score: 145 },

  // Liam Carter
  { studentId: 'std002', assignmentId: 'asg001', score: 88 },
  { studentId: 'std002', assignmentId: 'asg002', score: 125 },
  { studentId: 'std002', assignmentId: 'asg003', score: 84 },
  { studentId: 'std002', assignmentId: 'asg004', score: 41 },
  { studentId: 'std002', assignmentId: 'asg005', score: 85 },
  { studentId: 'std002', assignmentId: 'asg006', score: 42 },
  { studentId: 'std002', assignmentId: 'asg007', score: 90 },
  { studentId: 'std002', assignmentId: 'asg008', score: 68 },
  { studentId: 'std002', assignmentId: 'asg009', score: 130 },

  // Sophia Martinez
  { studentId: 'std003', assignmentId: 'asg001', score: 74 },
  { studentId: 'std003', assignmentId: 'asg002', score: 108 },
  { studentId: 'std003', assignmentId: 'asg003', score: 91 },
  { studentId: 'std003', assignmentId: 'asg004', score: 44 },
  { studentId: 'std003', assignmentId: 'asg005', score: 72 },
  { studentId: 'std003', assignmentId: 'asg006', score: 38 },
  { studentId: 'std003', assignmentId: 'asg007', score: 82 },
  { studentId: 'std003', assignmentId: 'asg008', score: 62 },
  { studentId: 'std003', assignmentId: 'asg009', score: 110 },

  // Jackson Reed
  { studentId: 'std004', assignmentId: 'asg001', score: 62 },
  { studentId: 'std004', assignmentId: 'asg002', score: 92 },
  { studentId: 'std004', assignmentId: 'asg003', score: 70 },
  { studentId: 'std004', assignmentId: 'asg004', score: 32 },
  { studentId: 'std004', assignmentId: 'asg005', score: 65 },
  { studentId: 'std004', assignmentId: 'asg006', score: 30 },
  { studentId: 'std004', assignmentId: 'asg007', score: 71 },
  { studentId: 'std004', assignmentId: 'asg008', score: 55 },
  { studentId: 'std004', assignmentId: 'asg009', score: 95 },

  // Noah Thompson
  { studentId: 'std005', assignmentId: 'asg001', score: 81 },
  { studentId: 'std005', assignmentId: 'asg002', score: 115 },
  { studentId: 'std005', assignmentId: 'asg003', score: 88 },
  { studentId: 'std005', assignmentId: 'asg004', score: 40 },
  { studentId: 'std005', assignmentId: 'asg005', score: 80 },
  { studentId: 'std005', assignmentId: 'asg006', score: 39 },
  { studentId: 'std005', assignmentId: 'asg007', score: 85 },
  { studentId: 'std005', assignmentId: 'asg008', score: 69 },
  { studentId: 'std005', assignmentId: 'asg009', score: 120 },

  // Olivia Davis
  { studentId: 'std006', assignmentId: 'asg001', score: 99 },
  { studentId: 'std006', assignmentId: 'asg002', score: 148 },
  { studentId: 'std006', assignmentId: 'asg003', score: 96 },
  { studentId: 'std006', assignmentId: 'asg004', score: 49 },
  { studentId: 'std006', assignmentId: 'asg005', score: 98 },
  { studentId: 'std006', assignmentId: 'asg006', score: 49 },
  { studentId: 'std006', assignmentId: 'asg007', score: 98 },
  { studentId: 'std006', assignmentId: 'asg008', score: 79 },
  { studentId: 'std006', assignmentId: 'asg009', score: 150 },

  // Ethan Wilson
  { studentId: 'std007', assignmentId: 'asg001', score: 75 },
  { studentId: 'std007', assignmentId: 'asg002', score: 110 },
  { studentId: 'std007', assignmentId: 'asg003', score: 68 },
  { studentId: 'std007', assignmentId: 'asg004', score: 35 },
  { studentId: 'std007', assignmentId: 'asg005', score: 76 },
  { studentId: 'std007', assignmentId: 'asg006', score: 37 },
  { studentId: 'std007', assignmentId: 'asg007', score: 80 },
  { studentId: 'std007', assignmentId: 'asg008', score: 60 },
  { studentId: 'std007', assignmentId: 'asg009', score: 115 },

  // Isabella Taylor
  { studentId: 'std008', assignmentId: 'asg001', score: 92 },
  { studentId: 'std008', assignmentId: 'asg002', score: 138 },
  { studentId: 'std008', assignmentId: 'asg003', score: 94 },
  { studentId: 'std008', assignmentId: 'asg004', score: 46 },
  { studentId: 'std008', assignmentId: 'asg005', score: 89 },
  { studentId: 'std008', assignmentId: 'asg006', score: 45 },
  { studentId: 'std008', assignmentId: 'asg007', score: 92 },
  { studentId: 'std008', assignmentId: 'asg008', score: 74 },
  { studentId: 'std008', assignmentId: 'asg009', score: 140 }
];

// Seed 5 days of attendance history (May 24 to May 28, 2026)
export const INITIAL_ATTENDANCE: AttendanceRecord[] = [
  // Emma Chen
  { id: 'att001', studentId: 'std001', date: '2026-05-24', status: 'Present' },
  { id: 'att002', studentId: 'std001', date: '2026-05-25', status: 'Present' },
  { id: 'att003', studentId: 'std001', date: '2026-05-26', status: 'Present' },
  { id: 'att004', studentId: 'std001', date: '2026-05-27', status: 'Present' },
  { id: 'att005', studentId: 'std001', date: '2026-05-28', status: 'Present' },

  // Liam Carter
  { id: 'att006', studentId: 'std002', date: '2026-05-24', status: 'Present' },
  { id: 'att007', studentId: 'std002', date: '2026-05-25', status: 'Late', notes: 'Car breakdown' },
  { id: 'att008', studentId: 'std002', date: '2026-05-26', status: 'Present' },
  { id: 'att009', studentId: 'std002', date: '2026-05-27', status: 'Present' },
  { id: 'att010', studentId: 'std002', date: '2026-05-28', status: 'Present' },

  // Sophia Martinez
  { id: 'att011', studentId: 'std003', date: '2026-05-24', status: 'Absent', notes: 'Doctor appointment' },
  { id: 'att012', studentId: 'std003', date: '2026-05-25', status: 'Present' },
  { id: 'att013', studentId: 'std003', date: '2026-05-26', status: 'Present' },
  { id: 'att014', studentId: 'std003', date: '2026-05-27', status: 'Present' },
  { id: 'att015', studentId: 'std003', date: '2026-05-28', status: 'Present' },

  // Jackson Reed
  { id: 'att016', studentId: 'std004', date: '2026-05-24', status: 'Present' },
  { id: 'att017', studentId: 'std004', date: '2026-05-25', status: 'Present' },
  { id: 'att018', studentId: 'std004', date: '2026-05-26', status: 'Absent', notes: 'Unexcused' },
  { id: 'att019', studentId: 'std004', date: '2026-05-27', status: 'Late', notes: 'Overslept' },
  { id: 'att020', studentId: 'std004', date: '2026-05-28', status: 'Present' },

  // Noah Thompson
  { id: 'att021', studentId: 'std005', date: '2026-05-24', status: 'Present' },
  { id: 'att022', studentId: 'std005', date: '2026-05-25', status: 'Present' },
  { id: 'att023', studentId: 'std005', date: '2026-05-26', status: 'Present' },
  { id: 'att024', studentId: 'std005', date: '2026-05-27', status: 'Present' },
  { id: 'att025', studentId: 'std005', date: '2026-05-28', status: 'Present' },

  // Olivia Davis
  { id: 'att026', studentId: 'std006', date: '2026-05-24', status: 'Present' },
  { id: 'att027', studentId: 'std006', date: '2026-05-25', status: 'Present' },
  { id: 'att028', studentId: 'std006', date: '2026-05-26', status: 'Present' },
  { id: 'att029', studentId: 'std006', date: '2026-05-27', status: 'Present' },
  { id: 'att030', studentId: 'std006', date: '2026-05-28', status: 'Present' },

  // Ethan Wilson
  { id: 'att031', studentId: 'std007', date: '2026-05-24', status: 'Present' },
  { id: 'att032', studentId: 'std007', date: '2026-05-25', status: 'Present' },
  { id: 'att033', studentId: 'std007', date: '2026-05-26', status: 'Present' },
  { id: 'att034', studentId: 'std007', date: '2026-05-27', status: 'Present' },
  { id: 'att035', studentId: 'std007', date: '2026-05-28', status: 'Absent', notes: 'Flu' },

  // Isabella Taylor
  { id: 'att036', studentId: 'std008', date: '2026-05-24', status: 'Present' },
  { id: 'att037', studentId: 'std008', date: '2026-05-25', status: 'Present' },
  { id: 'att038', studentId: 'std008', date: '2026-05-26', status: 'Present' },
  { id: 'att039', studentId: 'std008', date: '2026-05-27', status: 'Present' },
  { id: 'att040', studentId: 'std008', date: '2026-05-28', status: 'Present' }
];

export const INITIAL_COMMUNICATIONS: CommunicationLog[] = [
  {
    id: 'com001',
    studentId: 'std004',
    studentName: 'Jackson Reed',
    recipientName: 'Sarah Reed',
    recipientEmail: 'sarah.reed@example.com',
    subject: 'Attendance Concern - Jackson Reed',
    body: 'Dear Ms. Reed, this is an automated alert to notify you that Jackson was absent from homeroom today (May 26) without prior excusal. Please coordinate with the admin desk to resolve this. Warm regards.',
    sentAt: '2026-05-26T14:30:00.000Z',
    category: 'attendance',
    tone: 'firm'
  },
  {
    id: 'com002',
    studentId: 'std006',
    studentName: 'Olivia Davis',
    recipientName: 'Robert Davis',
    recipientEmail: 'rob.davis@example.com',
    subject: 'Outstanding Academic Performance - Biology',
    body: 'Hello Robert, Olivia achieved a perfect score of 49/50 on her Photosynthesis Quiz and has been demonstrating outstanding classroom focus in Biology. Keep up the amazing work! Best, Science Department.',
    sentAt: '2026-05-20T16:15:00.000Z',
    category: 'performance',
    tone: 'celebratory'
  }
];
