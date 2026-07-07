# Quick Reference - Unified Attendance Module

## Accessing the Module

### Navigation
1. Go to **Attendance** tab in main menu (for admin/teachers)
2. Or use **Biometric** tab (same functionality)
3. Or use **Staff Attendance** tab (staff-focused view)

## Main Views

### 1️⃣ Timetable View
**What**: View class schedule and attendance summary per period

**How to Use**:
- Select **Grade** level from dropdown
- Select **Day** of week
- Select **Date** for attendance
- Each period shows present count and student list
- **[+ Add Period]** button to create new periods (admin only)

**Edit Period**:
- Click edit icon on a period
- Modify subject, time, teacher, room
- Save changes

---

### 2️⃣ Students View
**What**: Mark and manage student attendance for a specific date

**How to Use**:
1. Select **Grade** from dropdown
2. Select **Date** for attendance
3. (Optional) Search student by name
4. See all students with attendance status

**Mark Attendance**:
- View **Status** column (Present/Absent/Late/Excused)
- Click **Edit** (pencil icon) to change status
- Type **Notes** if needed
- Click **Save** (checkmark icon) to confirm
- Click **Delete** (trash icon) to remove record

**Biometric Mode**:
- Change from "Manual Entry" to "Fingerprint", "Face", or "RFID"
- Click **[Start Scan]** to begin scanning
- Click **[Stop Scan]** to end scanning

**Stats**:
- See summary cards: Present, Absent, Late, Excused counts

---

### 3️⃣ Staff View
**What**: Track staff/employee attendance

**How to Use**:
1. Select **Date** for attendance
2. (Optional) Search staff by name
3. See all staff with status: Present, Absent, On Leave, Remote

**Mark Attendance**:
- Same as Students: Edit → Change Status → Save/Delete

**Stats**:
- Summary cards show: Present, Absent, On Leave, Remote counts

---

### 4️⃣ Analytics View
**What**: View attendance insights and statistics

**Shows**:
- Student Presence Rate (%) for selected grade
- Staff Presence Rate (%)
- Detailed breakdown of attendance by status
- KPI cards with visual indicators

---

## Common Tasks

### ✅ Mark Student as Present
1. Go to **Students** view
2. Select grade and date
3. Find student in table
4. Click **Edit** button (pencil)
5. Select "Present" from dropdown
6. Click **Save** (checkmark)

### ❌ Mark Student as Absent
1. Go to **Students** view
2. Select grade and date
3. Find student
4. Click **Edit** button
5. Select "Absent" from dropdown
6. Add notes (optional): "Sick leave", "Doctor's appointment", etc.
7. Click **Save**

### ⏰ Mark Student as Late
1. Go to **Students** view
2. Select grade and date
3. Find student
4. Click **Edit** button
5. Select "Late" from dropdown
6. (Optional) Add notes: "Arrived at 8:30 AM"
7. Click **Save**

### 📋 Create New Timetable Period
1. Go to **Timetable** view
2. Click **[+ Add Period]** button
3. Fill in:
   - Day (Monday, Tuesday, etc.)
   - Period number (1-8)
   - Subject (Math, English, etc.)
   - Teacher name
   - Room number
   - Grade level
4. Click **Save**

### 🔄 Edit Existing Record
1. Find the record (Student/Staff row)
2. Click **Edit** button (blue pencil icon)
3. Modify status and notes
4. Click **Save** button (green checkmark)
5. Or click **Cancel** (gray X) to discard changes

### 🗑️ Delete Record
1. Find the record
2. Click **Delete** button (red trash icon)
3. Record is immediately removed

### 🔍 Search
1. Use **Search** input field
2. Type student/staff name
3. List automatically filters
4. Clear search to see all

### 📊 Check Statistics
- **Timetable View**: Shows "Present" count per period
- **Students View**: Summary cards show: Present, Absent, Late, Excused
- **Staff View**: Summary cards show: Present, Absent, On Leave, Remote
- **Analytics View**: Full statistics and KPI cards

---

## Status Indicators

| Status | Color | Meaning |
|--------|-------|---------|
| **Present** | 🟢 Green | Student/Staff present |
| **Absent** | 🔴 Red | Not present |
| **Late** | 🟡 Amber | Arrived after start time |
| **Excused** | 🔵 Indigo | Absence with valid reason |
| **On Leave** | 🟣 Purple | Approved leave (Staff) |
| **Remote** | 🔷 Sky | Working remotely (Staff) |

---

## Keyboard Shortcuts
- **Enter** after typing notes: Save changes
- **Escape**: Cancel editing
- **Tab**: Navigate between fields

---

## Tips & Tricks

1. **Batch Operations**
   - Use **Biometric Mode** for quick scanning
   - Manual entry is fastest for marking absences

2. **Date Navigation**
   - Use date picker for historical data
   - Current date defaults to today

3. **Grade Filtering**
   - Select same grade to see all students
   - Quick view of specific grade attendance

4. **Notes Best Practices**
   - Add reason for absences: "Sick", "Doctor", "Travel"
   - Add time for late: "Arrived 8:30 AM"
   - Use for follow-up: "Parent call needed"

5. **Performance**
   - Search helps narrow down large lists
   - Filters reduce data load
   - Analytics calculate in real-time

---

## Permissions

| Action | Super Admin | Administrator | School Admin | Teacher | Student |
|--------|:-----------:|:-------------:|:------------:|:-------:|:-------:|
| View attendance | ✓ | ✓ | ✓ | ✓ | ✗ |
| Mark attendance | ✓ | ✓ | ✓ | ✓ | ✗ |
| Edit records | ✓ | ✓ | ✓ | ✓ | ✗ |
| Delete records | ✓ | ✓ | ✓ | ✓ | ✗ |
| Add periods | ✓ | ✓ | ✓ | ✗ | ✗ |
| View analytics | ✓ | ✓ | ✓ | ✓ | ✗ |

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Can't see **[+ Add Period]** button | You need Super Admin, Administrator, or School Admin role |
| Can't edit attendance | Check if you have edit permissions or if date is locked |
| Search not working | Check spelling, search is case-insensitive |
| Student not in list | Verify student is assigned to the selected grade |
| Can't delete record | Only admins and teachers can delete records |
| Timetable shows empty | Add periods using **[+ Add Period]** button |
| Analytics not calculating | Ensure attendance records exist for selected date |

---

## Video Guide
[Link to training video]

## Contact Support
Email: support@school.edu
Phone: +1-800-SCHOOL

---

**Last Updated**: June 2026
**Module Version**: 1.0
**Status**: Active ✅
