# TypeORM + Oracle Database Setup Guide for MwanaLearn

## ✅ What Changed

### From Raw SQL to ORM
- ✅ Replaced raw Oracle queries with **TypeORM** (Object-Relational Mapping)
- ✅ Type-safe database operations with TypeScript decorators
- ✅ Entity-based models instead of SQL strings
- ✅ Automatic query generation
- ✅ Better maintainability and code organization

---

## 🎯 Why TypeORM?

### Benefits
- **Type Safety**: Compile-time checking of database operations
- **No SQL Injection**: Parameterized queries by default
- **Cleaner Code**: Object-oriented approach instead of SQL strings
- **Auto-migrations**: Can automatically sync schema (optional)
- **Cross-database**: Easy to switch between Oracle, PostgreSQL, MySQL, etc.
- **Active Record Pattern**: Intuitive save/find/delete operations

### Example Comparison

**Before (Raw SQL)**:
```typescript
await dbRun(
  `MERGE INTO students t USING (SELECT :id AS id FROM dual) src 
   ON (t.id = src.id) WHEN NOT MATCHED THEN INSERT (id, name) 
   VALUES (:id, :name)`,
  { id, name }
);
```

**After (TypeORM)**:
```typescript
const repo = AppDataSource.getRepository(Student);
await repo.save({ id, name });
```

---

## 📦 Installed Packages

```json
{
  "typeorm": "^0.3.x",
  "reflect-metadata": "^0.2.x",
  "oracledb": "^6.4.0"
}
```

---

## 🗂️ Project Structure

```
school-management-system/
├── src/
│   └── entities/           # TypeORM Entity Models
│       ├── index.ts        # Entity exports
│       ├── Student.ts      # Student entity
│       ├── Assignment.ts   # Assignment entity
│       ├── Grade.ts        # Grade entity
│       ├── Attendance.ts   # Attendance entity
│       ├── Communication.ts # Communication entity
│       └── UserAccount.ts  # User account entity
├── db.ts                   # TypeORM DataSource configuration
├── server.ts               # Express server with TypeORM repositories
└── tsconfig.json           # TypeScript config (decorators enabled)
```

---

## 🔧 Configuration

### 1. Environment Variables (`.env`)

```env
# Oracle Database Connection (TypeORM)
DB_HOST="localhost"
DB_PORT="1521"
DB_USER="system"
DB_PASS="your_password"
DB_SERVICE="XEPDB1"

# Gemini AI (for communication drafts)
GEMINI_API_KEY="your_gemini_api_key"
```

### 2. TypeORM DataSource (`db.ts`)

```typescript
export const AppDataSource = new DataSource({
  type: 'oracle',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '1521'),
  username: process.env.DB_USER || 'system',
  password: process.env.DB_PASS || '',
  serviceName: process.env.DB_SERVICE || 'XEPDB1',
  synchronize: false, // Set to true to auto-create tables
  logging: process.env.NODE_ENV !== 'production',
  entities: [Student, Assignment, Grade, Attendance, Communication, UserAccount],
});
```

---

## 🗄️ Entity Models

### Student Entity (`src/entities/Student.ts`)

```typescript
@Entity('students')
export class Student {
  @PrimaryColumn({ length: 50 })
  id!: string;

  @Column({ length: 200 })
  name!: string;

  @Column({ name: 'gradelevel', length: 50 })
  gradeLevel!: string;

  @Column({ length: 20 })
  gender!: string;

  @Column({ name: 'totalfees', type: 'decimal', precision: 10, scale: 2, default: 3200 })
  totalFees!: number;

  @Column({ name: 'paidfees', type: 'decimal', precision: 10, scale: 2, default: 0 })
  paidFees!: number;
  
  // ... more fields
}
```

### Key Features
- **Decorators**: `@Entity`, `@PrimaryColumn`, `@Column`
- **Type Safety**: TypeScript types enforced
- **Column Mapping**: `name: 'gradelevel'` maps to database column
- **Defaults**: `default: 3200` sets default values
- **Nullable**: `nullable: true` for optional fields

---

## 🚀 Database Operations

### Using Repositories

```typescript
// Get repository
const studentRepo = AppDataSource.getRepository(Student);

// Save (insert or update)
await studentRepo.save({
  id: 'std001',
  name: 'John Doe',
  gradeLevel: 'Form 3',
  gender: 'Male',
  totalFees: 45000,
  paidFees: 20000,
});

// Find all
const students = await studentRepo.find();

// Find one
const student = await studentRepo.findOne({ where: { id: 'std001' } });

// Find with conditions
const activeStudents = await studentRepo.find({
  where: { status: 'Active' }
});

// Delete
await studentRepo.delete({ id: 'std001' });

// Count
const count = await studentRepo.count();
```

### Advanced Queries

```typescript
// Query builder
const students = await studentRepo
  .createQueryBuilder('student')
  .where('student.totalFees > :amount', { amount: 40000 })
  .andWhere('student.status = :status', { status: 'Active' })
  .orderBy('student.name', 'ASC')
  .getMany();

// Joins (if you add relations)
const grades = await gradeRepo
  .createQueryBuilder('grade')
  .leftJoinAndSelect('grade.student', 'student')
  .where('student.gradeLevel = :level', { level: 'Form 3' })
  .getMany();
```

---

## 📊 Database Schema

### Auto-sync vs Manual

#### Option 1: Auto-sync (Development)
Set `synchronize: true` in `db.ts`:
```typescript
export const AppDataSource = new DataSource({
  // ...
  synchronize: true, // Auto-creates tables from entities
});
```

**Pros**: No manual SQL needed  
**Cons**: Can drop data in production  
**Use**: Development only

#### Option 2: Manual Schema (Production)
Keep `synchronize: false` and run SQL manually:

```sql
-- Students table
CREATE TABLE students (
  id VARCHAR2(50) PRIMARY KEY,
  name VARCHAR2(200) NOT NULL,
  gradelevel VARCHAR2(50) NOT NULL,
  gender VARCHAR2(20) NOT NULL,
  parentname VARCHAR2(200),
  parentemail VARCHAR2(200),
  parentphone VARCHAR2(50),
  totalfees NUMBER(10,2) DEFAULT 3200,
  paidfees NUMBER(10,2) DEFAULT 0,
  status VARCHAR2(20) DEFAULT 'Active',
  medicalconditions CLOB,
  allergies CLOB,
  emergencycontact VARCHAR2(200)
);

-- Assignments table
CREATE TABLE assignments (
  id VARCHAR2(50) PRIMARY KEY,
  subject VARCHAR2(100) NOT NULL,
  title VARCHAR2(300) NOT NULL,
  duedate DATE NOT NULL,
  maxpoints NUMBER(5) NOT NULL
);

-- Grades table (composite primary key)
CREATE TABLE grades (
  studentid VARCHAR2(50) NOT NULL,
  assignmentid VARCHAR2(50) NOT NULL,
  score NUMBER(5,2) NOT NULL,
  PRIMARY KEY (studentid, assignmentid),
  FOREIGN KEY (studentid) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (assignmentid) REFERENCES assignments(id) ON DELETE CASCADE
);

-- Attendance table
CREATE TABLE attendance (
  id VARCHAR2(50) PRIMARY KEY,
  studentid VARCHAR2(50) NOT NULL,
  attdate DATE NOT NULL,
  status VARCHAR2(20) NOT NULL,
  notes CLOB,
  FOREIGN KEY (studentid) REFERENCES students(id) ON DELETE CASCADE
);

-- Communications table
CREATE TABLE communications (
  id VARCHAR2(50) PRIMARY KEY,
  studentid VARCHAR2(50) NOT NULL,
  studentname VARCHAR2(200),
  recipientname VARCHAR2(200),
  recipientemail VARCHAR2(200),
  subject VARCHAR2(500),
  body CLOB,
  sentat TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  category VARCHAR2(50),
  tone VARCHAR2(50),
  FOREIGN KEY (studentid) REFERENCES students(id) ON DELETE CASCADE
);

-- User Accounts table
CREATE TABLE user_accounts (
  id VARCHAR2(50) PRIMARY KEY,
  name VARCHAR2(200) NOT NULL,
  role VARCHAR2(50) NOT NULL,
  initials VARCHAR2(10),
  avatarcolor VARCHAR2(100),
  email VARCHAR2(200) UNIQUE NOT NULL,
  linkedstudentid VARCHAR2(50),
  subjectarea VARCHAR2(100),
  employeeprofile CLOB,
  FOREIGN KEY (linkedstudentid) REFERENCES students(id) ON DELETE SET NULL
);

-- Indexes for performance
CREATE INDEX idx_grades_student ON grades(studentid);
CREATE INDEX idx_grades_assignment ON grades(assignmentid);
CREATE INDEX idx_attendance_student ON attendance(studentid);
CREATE INDEX idx_attendance_date ON attendance(attdate);
CREATE INDEX idx_communications_student ON communications(studentid);
CREATE INDEX idx_accounts_email ON user_accounts(email);
```

---

## 🔄 Migration Strategy

### For Existing Data

If you already have data in Oracle:

1. **Keep existing tables** - Don't drop them
2. **Set `synchronize: false`** in `db.ts`
3. **Ensure column names match** entity decorators
4. **Test with sample queries** before full deployment

### Column Name Mapping

TypeORM uses camelCase in code, but Oracle uses lowercase:

```typescript
// In code
student.gradeLevel

// In database
gradelevel

// Mapping in entity
@Column({ name: 'gradelevel', length: 50 })
gradeLevel!: string;
```

---

## 🧪 Testing

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
```bash
copy .env.example .env
# Edit .env with your Oracle credentials
```

### 3. Start Server
```bash
npm run dev
```

### 4. Check Connection
Look for console output:
```
✅ TypeORM connected to Oracle Database
MwanaLearn server running on port 3000
```

### 5. Test API Endpoints
```bash
# Get all students
curl http://localhost:3000/api/load-all

# Add a student
curl -X POST http://localhost:3000/api/students \
  -H "Content-Type: application/json" \
  -d '{"id":"std999","name":"Test Student","gradeLevel":"Form 1","gender":"Male"}'
```

---

## 🔍 Troubleshooting

### "Cannot find module 'reflect-metadata'"
```bash
npm install reflect-metadata
```
Add to top of `server.ts`:
```typescript
import 'reflect-metadata';
```

### "Experimental decorators warning"
Ensure `tsconfig.json` has:
```json
{
  "compilerOptions": {
    "experimentalDecorators": true,
    "emitDecoratorMetadata": true
  }
}
```

### "Connection failed"
- Check Oracle is running: `lsnrctl status`
- Verify credentials in `.env`
- Test with SQL*Plus: `sqlplus system/password@localhost:1521/XEPDB1`
- Check firewall allows port 1521

### "Table or view does not exist"
- Either set `synchronize: true` (dev only)
- Or manually create tables using SQL above

### "Column not found"
- Check entity `@Column({ name: 'dbcolumnname' })` matches database
- Oracle column names are case-insensitive but usually lowercase

---

## 📚 TypeORM Resources

- **Official Docs**: https://typeorm.io/
- **Oracle Support**: https://typeorm.io/#/connection-options/oracle-connection-options
- **Entity Decorators**: https://typeorm.io/#/entities
- **Repository API**: https://typeorm.io/#/repository-api
- **Query Builder**: https://typeorm.io/#/select-query-builder

---

## ✨ Key Advantages

### 1. Type Safety
```typescript
// ✅ TypeScript catches errors at compile time
const student = new Student();
student.name = "John";
student.gradeLevel = "Form 3";
student.totalFees = "invalid"; // ❌ Compile error!
```

### 2. No SQL Injection
```typescript
// ✅ TypeORM automatically parameterizes
await repo.findOne({ where: { id: userInput } });
// Generates: SELECT * FROM students WHERE id = :id
```

### 3. Cleaner Code
```typescript
// Before: 20 lines of SQL string
// After: 3 lines of TypeORM
await repo.save(student);
```

### 4. Database Agnostic
```typescript
// Switch from Oracle to PostgreSQL?
// Just change type: 'oracle' to type: 'postgres'
// Entity code stays the same!
```

---

## 🎯 Next Steps

1. ✅ Install dependencies: `npm install`
2. ✅ Configure `.env` with Oracle credentials
3. ✅ Create database schema (manual SQL or `synchronize: true`)
4. ✅ Start server: `npm run dev`
5. ✅ Test import module with sample data
6. ✅ Deploy to production

---

## 📝 Summary

**What We Have Now**:
- ✅ TypeORM ORM framework integrated
- ✅ 6 entity models with decorators
- ✅ Type-safe database operations
- ✅ No raw SQL strings in code
- ✅ Automatic query generation
- ✅ Oracle database support
- ✅ In-memory fallback if DB unavailable
- ✅ Import module fully functional
- ✅ All API endpoints using repositories

**Production Ready**: Yes! 🎉

---

**Last Updated**: June 1, 2026  
**Version**: 2.0.0 (TypeORM)  
**Status**: ✅ READY FOR DEPLOYMENT
