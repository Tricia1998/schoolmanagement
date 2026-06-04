# Database Linking Plan

## Currently Connected Tables ✅

The following data structures are already connected to the database:

1. **Students** - `Student` entity
2. **Assignments** - `Assignment` entity
3. **Grades** - `Grade` entity
4. **Attendance** - `Attendance` entity
5. **Communications** - `Communication` entity
6. **User Accounts** - `UserAccount` entity
7. **ECD Items** - `ECDItem` entity

## Tables That Need Database Connection

### High Priority (Core Academic Data)

1. **Exam Results**
   - Module: `ExamResultsModule.tsx`
   - Interface: `ExamResult`
   - Fields: id, studentId, term, year, examType, subject, score, maxScore, grade, points, remarks, teacherName
   - Entity needed: `ExamResult.ts`

2. **Timetable Periods**
   - Module: `TimetableModule.tsx`
   - Interface: `Period`
   - Fields: id, day, period, subject, teacher, room, startTime, endTime, gradeLevel
   - Entity needed: `TimetablePeriod.ts`

3. **Library Books**
   - Module: `LibraryModule.tsx`
   - Interface: `Book`
   - Fields: id, title, author, isbn, category, copies, available, borrower, dueDate
   - Entity needed: `LibraryBook.ts`

### Medium Priority (Learning Resources)

4. **Past Papers**
   - Module: `PastPapersModule.tsx`
   - Interface: `PastPaper`
   - Fields: id, title, subject, examType, year, term, fileUrl, uploadedBy, uploadedAt, downloads
   - Entity needed: `PastPaper.ts`

5. **Practice Questions**
   - Module: `PracticeQuestionsModule.tsx`
   - Interface: `PracticeQuestion`
   - Fields: id, subject, topic, difficulty, question, options, correctAnswer, explanation, createdBy
   - Entity needed: `PracticeQuestion.ts`

6. **Lesson Plans**
   - Module: `LessonPlanModule.tsx`
   - Interface: `LessonPlan`
   - Fields: id, subject, topic, gradeLevel, objectives, materials, activities, assessment, duration, createdBy, createdAt
   - Entity needed: `LessonPlan.ts`

### Low Priority (Administrative)

7. **Notices**
   - Module: `NoticesModule.tsx`
   - Interface: `Notice`
   - Fields: id, title, body, category, targetAudience, targetGrade, startDate, endDate, createdBy, createdAt
   - Entity needed: `Notice.ts`

8. **Payroll Records**
   - Module: `PayrollModule.tsx`
   - Interface: `PayrollRecord`
   - Fields: id, employeeId, employeeName, period, amount, paymentDate, status, method, notes
   - Entity needed: `PayrollRecord.ts`

9. **Notification Templates**
   - Module: `NotificationSystem.tsx`
   - Interface: `NotificationTemplate`
   - Fields: id, name, type, subject, message, targetAudience
   - Entity needed: `NotificationTemplate.ts`

10. **Notification Logs**
    - Module: `NotificationSystem.tsx`
    - Interface: `NotificationLog`
    - Fields: id, templateId, templateName, recipient, channel, sentAt, status, error
    - Entity needed: `NotificationLog.ts`

## Implementation Steps

For each table, we need to:

1. **Create Entity** (`src/entities/[Name].ts`)
   - Define TypeORM entity with @Entity, @Column decorators
   - Set primary keys, data types, nullable fields

2. **Update Database Connection** (`db.ts`)
   - Import and register the entity in AppDataSource

3. **Create API Endpoints** (`server.ts`)
   - POST `/api/[resource]` - Create/Update
   - GET `/api/[resource]` - List all (handled in /api/load-all)
   - DELETE `/api/[resource]/:id` - Delete

4. **Add Frontend Integration** (`src/App.tsx`)
   - Create save/delete functions
   - Call functions when data changes
   - Load data from `/api/load-all`

5. **Update Load-All Endpoint** (`server.ts`)
   - Add repository query
   - Map DB data to frontend format
   - Return in response object

## Estimated Implementation Time

- High Priority (3 tables): ~2-3 hours
- Medium Priority (3 tables): ~2-3 hours  
- Low Priority (4 tables): ~2-3 hours
- **Total**: ~6-9 hours for complete database linking

## Current Status

**Connected**: 7/17 tables (41%)  
**Remaining**: 10/17 tables (59%)

Would you like me to proceed with implementing these database connections?
