// db.ts — TypeORM DataSource for MySQL (XAMPP / MariaDB)
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import dotenv from 'dotenv';
import {
  Student, Assignment, Grade, Attendance, Communication, UserAccount, ECDItem,
  ExamResult, TimetablePeriod, LibraryBook, PastPaper, PracticeQuestion,
  LessonPlan, Notice, PayrollRecord, NotificationTemplate, NotificationLog,
  BiometricEnrollment, SchoolSettings, HostelAllocation, TransportRoute,
  StaffAttendance, Asset, HomeworkItem, PaymentRequest,
  School,
} from './src/entities';

dotenv.config();

export const AppDataSource = new DataSource({
  type:      'mysql',
  host:      process.env.DB_HOST     || 'localhost',
  port:      parseInt(process.env.DB_PORT || '3306'),
  username:  process.env.DB_USER     || 'root',
  password:  process.env.DB_PASS     || '',
  database:  process.env.DB_NAME     || 'mwanalearn',
  synchronize: true,   // auto-creates / updates tables on connect — safe for XAMPP dev
  logging:   process.env.NODE_ENV !== 'production',
  charset:   'utf8mb4',
  entities:  [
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
    BiometricEnrollment,
    SchoolSettings,
    HostelAllocation,
    TransportRoute,
    StaffAttendance,
    Asset,
    HomeworkItem,
    PaymentRequest,
    School,
  ],
  subscribers: [],
  migrations:  [],
});

let isInitialized = false;

export async function initializeDatabase(): Promise<boolean> {
  if (isInitialized && AppDataSource.isInitialized) return true;

  try {
    await AppDataSource.initialize();
    isInitialized = true;
    console.log('✅ TypeORM connected to MySQL (XAMPP):', process.env.DB_NAME || 'mwanalearn');
    return true;
  } catch (error: any) {
    console.warn('⚠️ MySQL connection failed, using in-memory fallback:', error.message);
    return false;
  }
}

export async function closeDatabase(): Promise<void> {
  if (AppDataSource.isInitialized) {
    await AppDataSource.destroy();
    isInitialized = false;
  }
}

export default AppDataSource;
