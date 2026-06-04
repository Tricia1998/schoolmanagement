# MwanaLearn - Quick Start Guide

Get up and running in 5 minutes! 🚀

---

## ⚡ Fast Track Setup

### Step 1: Install Dependencies (30 seconds)
```bash
npm install
```

### Step 2: Configure Environment (1 minute)
```bash
# Copy the example environment file
copy .env.example .env

# Edit .env with your settings
notepad .env
```

**Minimum configuration**:
```env
# For testing without Oracle (uses in-memory storage)
GEMINI_API_KEY="your_gemini_key_here"

# For Oracle Database (optional for initial testing)
DB_HOST="localhost:1521/XEPDB1"
DB_USER="system"
DB_PASS="your_oracle_password"
DB_NAME="XEPDB1"
```

### Step 3: Start Development Server (10 seconds)
```bash
npm run dev
```

### Step 4: Open Application (5 seconds)
Open browser to: **http://localhost:3000**

---

## 🎯 First Login

### Default Admin Account
- **Email**: helena.vance@MwanaLearn.edu
- **Role**: Administrator
- **Access**: Full system access

### Test the System
1. ✅ Dashboard loads with sample data
2. ✅ Navigate through tabs (Students, Grades, etc.)
3. ✅ Switch accounts using dropdown (top-right)
4. ✅ Test Import module (Admin only)

---

## 📥 Test Import Feature (2 minutes)

### Quick Test
1. Navigate to **Import** tab (sidebar)
2. Select **Students** data type
3. Click **Download CSV Template**
4. Open template in Excel/Notepad
5. Add a test student:
   ```csv
   id,name,gradeLevel,gender,parentName,parentEmail,parentPhone,totalFees,paidFees
   std999,Test Student,Form 1,Male,Test Parent,test@example.com,+254700000000,45000,0
   ```
6. Save and upload the file
7. Click **Import Records**
8. Check Students tab - new student appears!

---

## 🗄️ Oracle Database Setup (Optional)

### If You Have Oracle Installed
1. Ensure Oracle is running
2. Run schema creation script (see `ORACLE_SETUP.md`)
3. Update `.env` with your credentials
4. Restart server: `npm run dev`
5. Check console for: `✅ Connected to Oracle Database`

### If You Don't Have Oracle
- **No problem!** The app works with in-memory storage
- All features functional except data persistence across restarts
- Perfect for testing and development

---

## 🔧 Common Issues

### Port 3000 Already in Use
```bash
# Windows: Find and kill process
netstat -ano | findstr :3000
taskkill /PID <process_id> /F

# Or change port in server.ts (line: const PORT = 3000)
```

### Oracle Connection Failed
- Check Oracle is running: `lsnrctl status`
- Verify credentials in `.env`
- App will use in-memory fallback automatically

### Import Not Visible
- Ensure logged in as **Super Admin** or **Administrator**
- Other roles cannot access Import module

---

## 📚 Full Documentation

- **Oracle Setup**: See `ORACLE_SETUP.md`
- **Import Templates**: See `IMPORT_TEMPLATES.md`
- **Task Summary**: See `TASK_12_COMPLETION_SUMMARY.md`

---

## 🎉 You're Ready!

The application is now running with:
- ✅ Modern React UI with Tailwind CSS
- ✅ Multi-role account system
- ✅ Student management
- ✅ Grade tracking
- ✅ Attendance monitoring
- ✅ Parent communications
- ✅ Fee management
- ✅ Payroll system
- ✅ Bulk import functionality
- ✅ Oracle Database support

**Enjoy using MwanaLearn!** 🎓

---

**Need Help?**
- Check console logs for errors
- Review documentation files
- Verify all dependencies installed
- Ensure Node.js v16+ is installed

**Last Updated**: June 1, 2026
