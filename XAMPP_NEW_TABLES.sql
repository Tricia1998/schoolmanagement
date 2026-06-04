-- ============================================================
-- MwanaLearn — New Tables (auto-created by TypeORM synchronize)
-- Run this in phpMyAdmin ONLY if tables were NOT auto-created.
-- ============================================================

USE mwanalearn;

-- 1. Exam Results
CREATE TABLE IF NOT EXISTS exam_results (
  id           VARCHAR(255) NOT NULL PRIMARY KEY,
  studentId    VARCHAR(255) NOT NULL,
  term         VARCHAR(50)  NOT NULL,
  year         INT          NOT NULL,
  examType     VARCHAR(100) NOT NULL,
  subject      VARCHAR(255) NOT NULL,
  score        DECIMAL(5,2) NOT NULL,
  maxScore     DECIMAL(5,2) NOT NULL,
  grade        VARCHAR(10)  NOT NULL,
  points       INT          NOT NULL,
  remarks      TEXT,
  teacherName  VARCHAR(255)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Timetable Periods
CREATE TABLE IF NOT EXISTS timetable_periods (
  id         VARCHAR(255) NOT NULL PRIMARY KEY,
  day        VARCHAR(50)  NOT NULL,
  period     INT          NOT NULL,
  subject    VARCHAR(255) NOT NULL,
  teacher    VARCHAR(255) NOT NULL,
  room       VARCHAR(100) NOT NULL,
  startTime  VARCHAR(10)  NOT NULL,
  endTime    VARCHAR(10)  NOT NULL,
  gradeLevel VARCHAR(50)  NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Library Books
CREATE TABLE IF NOT EXISTS library_books (
  id           VARCHAR(255) NOT NULL PRIMARY KEY,
  title        VARCHAR(500) NOT NULL,
  author       VARCHAR(255) NOT NULL,
  isbn         VARCHAR(50),
  category     VARCHAR(100) NOT NULL,
  copies       INT          NOT NULL DEFAULT 1,
  available    INT          NOT NULL DEFAULT 1,
  borrowerId   VARCHAR(255),
  borrowerName VARCHAR(255),
  borrowDate   DATE,
  dueDate      DATE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Past Papers
CREATE TABLE IF NOT EXISTS past_papers (
  id          VARCHAR(255) NOT NULL PRIMARY KEY,
  title       VARCHAR(500) NOT NULL,
  subject     VARCHAR(255) NOT NULL,
  examType    VARCHAR(100) NOT NULL,
  year        VARCHAR(20)  NOT NULL,
  term        VARCHAR(50),
  fileUrl     TEXT,
  uploadedBy  VARCHAR(255),
  uploadedAt  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  downloads   INT          NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. Practice Questions
CREATE TABLE IF NOT EXISTS practice_questions (
  id            VARCHAR(255) NOT NULL PRIMARY KEY,
  subject       VARCHAR(255) NOT NULL,
  topic         VARCHAR(255) NOT NULL,
  difficulty    VARCHAR(50)  NOT NULL,
  question      TEXT         NOT NULL,
  options       JSON         NOT NULL,
  correctAnswer VARCHAR(10)  NOT NULL,
  explanation   TEXT,
  createdBy     VARCHAR(255),
  createdAt     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 6. Lesson Plans
CREATE TABLE IF NOT EXISTS lesson_plans (
  id         VARCHAR(255) NOT NULL PRIMARY KEY,
  subject    VARCHAR(255) NOT NULL,
  topic      VARCHAR(500) NOT NULL,
  gradeLevel VARCHAR(50)  NOT NULL,
  objectives TEXT         NOT NULL,
  materials  TEXT,
  activities TEXT         NOT NULL,
  assessment TEXT,
  duration   INT          NOT NULL DEFAULT 60,
  createdBy  VARCHAR(255),
  createdAt  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 7. Notices
CREATE TABLE IF NOT EXISTS notices (
  id             VARCHAR(255) NOT NULL PRIMARY KEY,
  title          VARCHAR(500) NOT NULL,
  body           TEXT         NOT NULL,
  category       VARCHAR(100) NOT NULL,
  targetAudience VARCHAR(100) NOT NULL,
  targetGrade    VARCHAR(50),
  startDate      DATE         NOT NULL,
  endDate        DATE         NOT NULL,
  createdBy      VARCHAR(255),
  createdAt      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 8. Payroll Records
CREATE TABLE IF NOT EXISTS payroll_records (
  id           VARCHAR(255)   NOT NULL PRIMARY KEY,
  employeeId   VARCHAR(255)   NOT NULL,
  employeeName VARCHAR(255)   NOT NULL,
  period       VARCHAR(100)   NOT NULL,
  amount       DECIMAL(10,2)  NOT NULL,
  paymentDate  DATE           NOT NULL,
  status       VARCHAR(50)    NOT NULL,
  method       VARCHAR(100),
  notes        TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 9. Notification Templates
CREATE TABLE IF NOT EXISTS notification_templates (
  id             VARCHAR(255) NOT NULL PRIMARY KEY,
  name           VARCHAR(255) NOT NULL,
  type           VARCHAR(50)  NOT NULL,
  subject        VARCHAR(500),
  message        TEXT         NOT NULL,
  targetAudience VARCHAR(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 10. Notification Logs
CREATE TABLE IF NOT EXISTS notification_logs (
  id           VARCHAR(255) NOT NULL PRIMARY KEY,
  templateId   VARCHAR(255) NOT NULL,
  templateName VARCHAR(255) NOT NULL,
  recipient    VARCHAR(500) NOT NULL,
  channel      VARCHAR(50)  NOT NULL,
  sentAt       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status       VARCHAR(50)  NOT NULL,
  error        TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- Verify all 17 tables exist:
-- ============================================================
SHOW TABLES;
-- Expected output:
--   assignments
--   attendance
--   communications
--   ecd_items
--   exam_results           ← NEW
--   grades
--   lesson_plans           ← NEW
--   library_books          ← NEW
--   notification_logs      ← NEW
--   notification_templates ← NEW
--   notices                ← NEW
--   past_papers            ← NEW
--   payroll_records        ← NEW
--   practice_questions     ← NEW
--   students
--   timetable_periods      ← NEW
--   user_accounts
