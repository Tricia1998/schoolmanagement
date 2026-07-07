# Unified Attendance & Timetable Module

## Overview

The **Unified Attendance Module** combines the previously separate components:
- **Biometric Attendance** (Student check-in/check-out tracking)
- **Staff Attendance Register** (Staff management and leave tracking)
- **Timetable Module** (Class schedule management)

This unified approach provides a comprehensive attendance tracking system that integrates with school timetables and allows administrators to manage student and staff attendance efficiently.

## Features

### 1. **Timetable View**
- Display class schedules by day and grade level
- View period details (time, subject, teacher, room)
- Quick attendance summary for each period
- Add new timetable periods (admin only)
- Filter by grade level and day of week

### 2. **Student Attendance Tracking**
- Mark student attendance for specific dates
- Quick status indicators (Present, Absent, Late, Excused)
- Add notes for each attendance record
- Edit existing attendance records
- Delete attendance records
- Biometric mode selection (Fingerprint, Face Recognition, RFID, Manual)
- Search and filter students by name
- Automatic grade filtering

### 3. **Staff Attendance Management**
- Track staff/employee attendance daily
- Status options: Present, Absent, On Leave, Remote
- Add notes for attendance records
- Edit and delete functionality
- Search by staff name
- Summary statistics (Present, Absent, On Leave, Remote counts)

### 4. **Analytics Dashboard**
- Student presence rate calculation
- Staff presence rate calculation
- Attendance breakdown by date
- Visual KPI cards showing key metrics
- Grade-level filtering

## Component Structure

### UnifiedAttendanceModule Component

Located at: `src/components/UnifiedAttendanceModule.tsx`

#### Props

```typescript
interface Props {
  students: Student[];
  accounts: UserAccount[];
  currentUserRole: string;
  currentUserCentralAccountId?: string;
  attendanceRecords?: AttendanceRecord[];
  setAttendanceRecords?: React.Dispatch<React.SetStateAction<AttendanceRecord[]>>;
  staffAttendance?: StaffAttendanceRecord[];
  setStaffAttendance?: React.Dispatch<React.SetStateAction<StaffAttendanceRecord[]>>;
  periods?: Period[];
  setPeriods?: React.Dispatch<React.SetStateAction<Period[]>>;
  biometricRecords?: BiometricRecord[];
  setBiometricRecords?: React.Dispatch<React.SetStateAction<BiometricRecord[]>>;
}
```

#### Key Types

```typescript
type ViewMode = 'timetable' | 'students' | 'staff' | 'analytics';
type BiometricMode = 'fingerprint' | 'face' | 'rfid' | 'manual';
type Day = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';

interface Period {
  id: string;
  day: Day;
  period: number;
  subject: string;
  teacher: string;
  room: string;
  startTime: string;
  endTime: string;
  gradeLevel: string;
}

interface BiometricRecord {
  id: string;
  personId: string;
  personName: string;
  personType: 'student' | 'staff';
  gradeOrDepartment: string;
  date: string;
  checkIn?: string;
  checkOut?: string;
  status: AttendanceStatus | 'On Leave' | 'Remote';
  mode: BiometricMode;
  notes: string;
  verified: boolean;
  periodId?: string;
}
```

## Usage

### Basic Implementation

```tsx
import UnifiedAttendanceModule from './components/UnifiedAttendanceModule';

export default function App() {
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [staffAttendance, setStaffAttendance] = useState<StaffAttendanceRecord[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);

  return (
    <UnifiedAttendanceModule
      students={students}
      accounts={accounts}
      currentUserRole={currentUser.role}
      currentUserCentralAccountId={currentUser.centralAccountId}
      attendanceRecords={attendance}
      setAttendanceRecords={setAttendance}
      staffAttendance={staffAttendance}
      setStaffAttendance={setStaffAttendance}
      periods={periods}
      setPeriods={setPeriods}
    />
  );
}
```

### In App.tsx

The module is integrated into the main App component and accessible through:
- **attendance** tab - Shows unified attendance module for admin/teachers
- **biometric** tab - Alias for the unified module (backwards compatibility)
- **staff-attendance** tab - Shows staff-focused view in the unified module

## Admin Capabilities

School admins can:
1. **Mark Attendance**
   - Mark student attendance for each day
   - Select attendance status (Present, Absent, Late, Excused)
   - Add notes for each record

2. **Edit Records**
   - Click edit button to modify existing records
   - Change status and notes
   - Save changes

3. **Delete Records**
   - Remove incorrect attendance records
   - Confirm deletion to prevent accidents

4. **Add Timetable Periods**
   - Create new class periods
   - Specify day, time, subject, teacher
   - Assign to grade levels

5. **Biometric Configuration**
   - Switch between different attendance modes
   - Support for Fingerprint, Face, RFID, or Manual entry

6. **Manage Staff**
   - Track staff attendance
   - Mark on leave, remote work
   - Add notes for absences

## Data Flow

```
UnifiedAttendanceModule
├── Timetable View
│   └── Displays periods filtered by day/grade
├── Student Attendance
│   ├── Shows student list by grade
│   ├── Displays attendance status
│   └── Allows edit/delete operations
├── Staff Attendance
│   ├── Shows all staff members
│   ├── Tracks attendance status
│   └── Allows edit/delete operations
└── Analytics
    ├── Presence rates
    ├── Attendance breakdown
    └── KPI calculations
```

## Status Colors & Indicators

### Student/Staff Attendance Status
- **Present** - Green (emerald-500)
- **Absent** - Red (red-500)
- **Late** - Amber (amber-500)
- **Excused** - Indigo (indigo-500)
- **On Leave** (Staff) - Purple (purple-500)
- **Remote** (Staff) - Sky (sky-500)

## Integration with Existing Components

The module replaces:
- `BiometricAttendance.tsx` - for timetable-aware attendance tracking
- `StaffAttendanceRegister.tsx` - for unified staff management

Existing functionality is preserved while adding new features for:
- Timetable visualization
- Period-based attendance marking
- Enhanced analytics

## Features for Future Enhancement

1. **Biometric Integration**
   - Real face recognition API integration
   - Fingerprint scanner support
   - RFID card readers

2. **Attendance Reports**
   - CSV export of attendance records
   - Monthly/term reports
   - Absence alerts

3. **Leave Management**
   - Automated leave balance calculation
   - Leave approval workflow
   - Leave history tracking

4. **Notifications**
   - Automated alerts for absenteeism
   - Parent notifications
   - Staff alerts

5. **Mobile App Integration**
   - QR code scanning
   - Mobile attendance marking
   - Offline support

## Database Persistence

Attendance records are automatically synchronized with:
- `attendance` table for student records
- `staff_attendance` table for staff records
- `periods` table for timetable periods (future)

All changes are persisted through:
- `setAttendance()` for student records
- `setStaffAttendance()` for staff records
- `setPeriods()` for timetable periods

## Permissions

| Role | Biometric | Staff Att | Edit | Delete | Timetable |
|------|-----------|-----------|------|--------|-----------|
| Super Admin | ✓ | ✓ | ✓ | ✓ | ✓ |
| Administrator | ✓ | ✓ | ✓ | ✓ | ✓ |
| School Admin | ✓ | ✓ | ✓ | ✓ | ✓ |
| Teacher | ✓ | ✗ | ✓ | ✗ | ✗ |
| Student | ✓ | ✗ | ✗ | ✗ | ✗ |
| Parent | ✗ | ✗ | ✗ | ✗ | ✗ |

## Troubleshooting

### Issue: No periods showing in timetable
- **Solution**: Add periods using the "Add Period" button in the Timetable view
- Ensure periods are created for the selected grade and day

### Issue: Attendance not saving
- **Solution**: Check if you have edit permissions (must be Super Admin, Administrator, or School Admin)
- Verify the student/staff exists in the system

### Issue: Can't find student in attendance
- **Solution**: Ensure student is assigned to the correct grade
- Check if student status is "Active"

## Code Locations

| Component | Location |
|-----------|----------|
| Unified Module | `src/components/UnifiedAttendanceModule.tsx` |
| Types | `src/types.ts` (AttendanceRecord, StaffAttendanceRecord) |
| App Integration | `src/App.tsx` (lines ~4497, ~4867, ~7753) |
| Initial Data | `src/data.ts` (INITIAL_ATTENDANCE, INITIAL_STAFF_ATTENDANCE) |

## Summary

The Unified Attendance Module provides a comprehensive solution for managing school attendance by:
- **Combining** separate attendance tracking systems
- **Integrating** with school timetables
- **Enabling** admin controls for attendance marking and editing
- **Providing** analytics and insights into attendance patterns
- **Supporting** multiple biometric modes for flexible check-in/check-out

This system streamlines the attendance tracking process and provides administrators with the tools needed to efficiently manage both student and staff attendance at a glance.
