# Import Templates Reference Guide

Quick reference for CSV/JSON import formats in MwanaLearn.

---

## 📋 Students Import Template

### Required Fields
- `id` - Unique student identifier (e.g., std100)
- `name` - Full student name
- `gradeLevel` - Grade/Form level (e.g., Form 3, 10th Grade)
- `gender` - Male, Female, or Other
- `parentName` - Parent/guardian full name
- `parentEmail` - Parent/guardian email address

### Optional Fields
- `parentPhone` - Parent phone number (e.g., +254712345678)
- `totalFees` - Total fees in KES (default: 3200)
- `paidFees` - Amount paid in KES (default: 0)
- `status` - Active, Transferred, Graduated, or Withdrawn (default: Active)

### CSV Example
```csv
id,name,gradeLevel,gender,parentName,parentEmail,parentPhone,totalFees,paidFees,status
std100,Amara Osei,Form 3,Female,Kwame Osei,kwame@example.com,+254712345678,45000,20000,Active
std101,Jabari Mensah,Form 2,Male,Ama Mensah,ama@example.com,+254723456789,45000,45000,Active
std102,Zuri Kamau,Form 4,Female,John Kamau,john.k@example.com,+254734567890,45000,15000,Active
```

### JSON Example
```json
[
  {
    "id": "std100",
    "name": "Amara Osei",
    "gradeLevel": "Form 3",
    "gender": "Female",
    "parentName": "Kwame Osei",
    "parentEmail": "kwame@example.com",
    "parentPhone": "+254712345678",
    "totalFees": 45000,
    "paidFees": 20000,
    "status": "Active"
  }
]
```

---

## 👤 User Accounts Import Template

### Required Fields
- `id` - Unique account identifier (e.g., acc100)
- `name` - Full name of user
- `email` - Login email (must be unique)
- `role` - Super Admin, Administrator, Teacher, Student, Accountant, Parent, or Librarian

### Optional Fields
- `subjectArea` - Subject taught (for Teachers only)
- `linkedStudentId` - Student ID (for Parents and Students)
- `initials` - User initials (auto-generated if not provided)
- `avatarColor` - CSS class for avatar (auto-assigned if not provided)

### CSV Example
```csv
id,name,email,role,subjectArea,linkedStudentId
acc100,Ms. Fatima Diallo,fatima@school.edu,Teacher,Kiswahili,
acc101,Mr. David Ochieng,david@school.edu,Teacher,Mathematics,
acc102,Grace Wanjiru,grace@example.com,Parent,,std100
acc103,Peter Mwangi,peter@school.edu,Accountant,,
```

### JSON Example
```json
[
  {
    "id": "acc100",
    "name": "Ms. Fatima Diallo",
    "email": "fatima@school.edu",
    "role": "Teacher",
    "subjectArea": "Kiswahili"
  },
  {
    "id": "acc102",
    "name": "Grace Wanjiru",
    "email": "grace@example.com",
    "role": "Parent",
    "linkedStudentId": "std100"
  }
]
```

---

## 📊 Grades Import Template

### Required Fields
- `studentId` - Student ID (must exist in students table)
- `assignmentId` - Assignment ID (must exist in assignments table)
- `score` - Numeric score earned

### CSV Example
```csv
studentId,assignmentId,score
std001,asg001,78
std001,asg002,85
std002,asg001,92
std002,asg002,88
std003,asg001,65
```

### JSON Example
```json
[
  {
    "studentId": "std001",
    "assignmentId": "asg001",
    "score": 78
  },
  {
    "studentId": "std001",
    "assignmentId": "asg002",
    "score": 85
  }
]
```

---

## 📅 Attendance Import Template

### Required Fields
- `id` - Unique attendance record ID (e.g., att100)
- `studentId` - Student ID (must exist in students table)
- `date` - Date in YYYY-MM-DD format (e.g., 2026-06-01)
- `status` - Present, Absent, Late, or Excused

### Optional Fields
- `notes` - Additional notes about attendance

### CSV Example
```csv
id,studentId,date,status,notes
att100,std001,2026-06-01,Present,
att101,std001,2026-06-02,Late,Arrived 15 minutes late
att102,std002,2026-06-01,Absent,Medical appointment
att103,std002,2026-06-02,Present,
att104,std003,2026-06-01,Excused,School event
```

### JSON Example
```json
[
  {
    "id": "att100",
    "studentId": "std001",
    "date": "2026-06-01",
    "status": "Present"
  },
  {
    "id": "att101",
    "studentId": "std001",
    "date": "2026-06-02",
    "status": "Late",
    "notes": "Arrived 15 minutes late"
  }
]
```

---

## 💡 Tips & Best Practices

### ID Generation
- **Students**: Use format `std` + number (e.g., std001, std002)
- **Accounts**: Use format `acc` + number (e.g., acc001, acc002)
- **Attendance**: Use format `att` + number (e.g., att001, att002)
- **Assignments**: Use format `asg` + number (e.g., asg001, asg002)

### Data Validation
- Ensure all required fields are filled
- Use consistent date format: YYYY-MM-DD
- Phone numbers should include country code: +254XXXXXXXXX
- Email addresses must be valid format
- IDs must be unique within their table

### CSV Formatting
- Use commas as separators
- Enclose fields with commas in quotes: "Last, First"
- Use UTF-8 encoding for special characters
- Remove empty rows at end of file
- First row must be header row

### JSON Formatting
- Must be valid JSON array
- Use double quotes for strings
- Numbers should not be quoted
- Boolean values: true/false (lowercase)
- Validate JSON before uploading: https://jsonlint.com/

### Bulk Import Strategy
1. **Start Small**: Test with 5-10 records first
2. **Verify**: Check imported data in application
3. **Scale Up**: Import full dataset once verified
4. **Backup**: Keep original CSV/JSON files as backup
5. **Dependencies**: Import in order:
   - Students first
   - Accounts second (can reference students)
   - Assignments third
   - Grades fourth (references students + assignments)
   - Attendance fifth (references students)

### Common Errors

#### "unique constraint violated"
- ID already exists in database
- Change ID to unique value or delete existing record

#### "foreign key constraint violated"
- Referenced ID doesn't exist
- Example: Grade references non-existent student or assignment
- Import parent records first (students, assignments)

#### "invalid date format"
- Use YYYY-MM-DD format only
- Example: 2026-06-01 (not 06/01/2026 or 01-06-2026)

#### "missing required field"
- Check all required fields are present
- Ensure no empty values in required columns

---

## 📥 Download Templates

Templates can be downloaded directly from the Import module:
1. Navigate to **Import** tab
2. Select data type (Students, Accounts, Grades, Attendance)
3. Click **Download CSV Template** button
4. Template includes correct headers and example row

---

## 🔄 Update vs Insert

The import system uses **MERGE** (upsert) operations:
- **Existing ID**: Record is updated with new values
- **New ID**: Record is inserted as new entry

This means you can:
- Re-import same file to update records
- Mix new and existing records in one file
- Use import to bulk-update existing data

---

## 📞 Support

For import issues:
1. Check error messages in import result panel
2. Verify CSV/JSON format matches templates
3. Ensure all required fields are present
4. Check Oracle database is connected
5. Review console logs for detailed errors

---

**Last Updated**: June 1, 2026  
**Version**: 1.0.0
