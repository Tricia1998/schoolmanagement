import React, { useState, useEffect, useRef } from 'react';
import * as faceapi from 'face-api.js';
import {
  Users, UserCheck, UserX, Clock, BarChart3, Camera, Scan,
  Search, Download, X, CheckCircle, XCircle, AlertTriangle,
  BadgeCheck, Lock, RotateCcw, RefreshCw, Trash2, Edit2, Save,
  ChevronDown, TrendingUp, Shield, Fingerprint, Calendar, Upload,
  SwitchCamera
} from 'lucide-react';
import {
  Student, UserAccount, AttendanceRecord, AttendanceStatus,
  StaffAttendanceRecord, StaffAttendanceStatus
} from '../types';
import { openCamera, friendlyCameraError, readFileAsDataURL, type CameraFacing } from './CameraUtils';

// ── face-api model loader ──────────────────────────────────────────────────
let _modelsLoaded = false;
async function loadModels() {
  if (_modelsLoaded) return true;
  try {
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
      faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
      faceapi.nets.faceRecognitionNet.loadFromUri('/models'),
    ]);
    _modelsLoaded = true;
    return true;
  } catch { return false; }
}

// ── Types ──────────────────────────────────────────────────────────────────
export type BiometricMode = 'fingerprint' | 'face' | 'rfid' | 'manual';
export type ViewMode = 'students' | 'staff' | 'analytics';
export type Day = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';
export type Period = {
  id: string; day: Day; period: number; subject: string;
  teacher: string; room: string; startTime: string; endTime: string; gradeLevel: string;
};

export interface FaceEnrollment {
  studentId: string; studentName: string; grade: string;
  facePhoto: string; faceDescriptor: number[];
  enrolledAt: string; enrolledBy: string;
}

export interface BiometricRecord {
  id: string; personId: string; personName: string;
  personType: 'student' | 'staff'; gradeOrDepartment: string;
  date: string; checkIn?: string; checkOut?: string;
  status: AttendanceStatus | 'On Leave' | 'Remote';
  mode: BiometricMode; notes: string; verified: boolean; periodId?: string;
}

interface Props {
  students: Student[]; accounts: UserAccount[];
  currentUserRole: string; currentUserCentralAccountId?: string;
  attendanceRecords?: AttendanceRecord[];
  setAttendanceRecords?: React.Dispatch<React.SetStateAction<AttendanceRecord[]>>;
  staffAttendance?: StaffAttendanceRecord[];
  setStaffAttendance?: React.Dispatch<React.SetStateAction<StaffAttendanceRecord[]>>;
  periods?: Period[]; setPeriods?: React.Dispatch<React.SetStateAction<Period[]>>;
  biometricRecords?: BiometricRecord[];
  setBiometricRecords?: React.Dispatch<React.SetStateAction<BiometricRecord[]>>;
}

const today = () => new Date().toISOString().slice(0, 10);
const now24 = () => new Date().toTimeString().slice(0, 5);

const STATUS_META: Record<string, { bg: string; text: string; border: string; dot: string }> = {
  Present:  { bg: 'bg-emerald-100', text: 'text-emerald-700', border: 'border-emerald-300', dot: 'bg-emerald-500' },
  Late:     { bg: 'bg-amber-100',   text: 'text-amber-700',   border: 'border-amber-300',   dot: 'bg-amber-500'   },
  Absent:   { bg: 'bg-red-100',     text: 'text-red-700',     border: 'border-red-300',     dot: 'bg-red-500'     },
  Excused:  { bg: 'bg-indigo-100',  text: 'text-indigo-700',  border: 'border-indigo-300',  dot: 'bg-indigo-500'  },
  'On Leave': { bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-300',  dot: 'bg-purple-500'  },
  Remote:   { bg: 'bg-sky-100',     text: 'text-sky-700',     border: 'border-sky-300',     dot: 'bg-sky-500'     },
};
const statusCls = (s: string) => {
  const m = STATUS_META[s];
  return m ? `${m.bg} ${m.text} ${m.border}` : 'bg-slate-100 text-slate-600 border-slate-200';
};

const STUDENT_STATUSES: AttendanceStatus[] = ['Present', 'Absent', 'Late', 'Excused'];
const STAFF_STATUSES: StaffAttendanceStatus[] = ['Present', 'Absent', 'On Leave', 'Remote'];

// ── Face camera for enrollment ─────────────────────────────────────────────
function FaceEnrollCamera({ student, onDone }: { student: Student; onDone: (enr: FaceEnrollment | null) => void }) {
  const vRef  = useRef<HTMLVideoElement>(null);
  const cRef  = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [stream,   setStream]   = useState<MediaStream | null>(null);
  const [facing,   setFacing]   = useState<CameraFacing>('user');
  const [ready,    setReady]    = useState(false);
  const [status,   setStatus]   = useState('');
  const [working,  setWorking]  = useState(false);
  const [err,      setErr]      = useState('');
  const [mode,     setMode]     = useState<'camera' | 'upload'>('camera');

  const startCamera = async (f: CameraFacing = facing) => {
    stream?.getTracks().forEach(t => t.stop());
    setErr(''); setReady(false); setStatus('Starting camera…');
    try {
      const s = await openCamera(f);
      setStream(s);
      if (vRef.current) vRef.current.srcObject = s;
      setStatus('');
    } catch (e) {
      setErr(friendlyCameraError(e));
    }
  };

  useEffect(() => { startCamera(); return () => { stream?.getTracks().forEach(t => t.stop()); }; }, []);
  useEffect(() => () => { stream?.getTracks().forEach(t => t.stop()); }, [stream]);

  const flipCamera = () => {
    const next: CameraFacing = facing === 'user' ? 'environment' : 'user';
    setFacing(next);
    startCamera(next);
  };

  const processPhoto = async (photo: string) => {
    setWorking(true); setStatus('Detecting face…');
    try {
      const loaded = await loadModels();
      if (!loaded) {
        setStatus('⚠️ ML models not loaded — cannot enroll safely. Ensure /models files exist in public/models/.');
        setWorking(false); return;
      }
      const img = new Image(); img.src = photo; await new Promise(r => img.onload = r);
      const res = await faceapi
        .detectSingleFace(img, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.65 }))
        .withFaceLandmarks().withFaceDescriptor();
      if (!res) { setStatus('⚠️ No face detected — look directly at camera in good lighting'); setWorking(false); return; }
      if (res.detection.score < 0.65) { setStatus(`⚠️ Face quality low (${Math.round(res.detection.score * 100)}%) — improve lighting`); setWorking(false); return; }
      setStatus(`✅ Enrolled! (${res.descriptor.length}D, ${Math.round(res.detection.score * 100)}% confidence)`);
      stream?.getTracks().forEach(t => t.stop());
      onDone({ studentId: student.id, studentName: student.name, grade: student.gradeLevel, facePhoto: photo, faceDescriptor: Array.from(res.descriptor), enrolledAt: today(), enrolledBy: 'Admin' });
    } catch { setStatus('⚠️ Error processing image — try again'); setWorking(false); }
  };

  const capture = async () => {
    if (!vRef.current || !cRef.current || working) return;
    const v = vRef.current, c = cRef.current;
    c.width = v.videoWidth || 640; c.height = v.videoHeight || 480;
    c.getContext('2d')!.drawImage(v, 0, 0);
    await processPhoto(c.toDataURL('image/jpeg', 0.85));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    try {
      const photo = await readFileAsDataURL(file);
      await processPhoto(photo);
    } catch { setStatus('⚠️ Could not read image file'); }
  };

  return (
    <div className="space-y-3">
      {/* Mode toggle */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
        <button onClick={() => { setMode('camera'); setErr(''); if (!stream) startCamera(); }}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-black uppercase transition-all ${mode === 'camera' ? 'bg-white text-slate-900 shadow border border-slate-200' : 'text-slate-500'}`}>
          <Camera className="w-3.5 h-3.5" /> Camera
        </button>
        <button onClick={() => { setMode('upload'); stream?.getTracks().forEach(t => t.stop()); }}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-black uppercase transition-all ${mode === 'upload' ? 'bg-white text-slate-900 shadow border border-slate-200' : 'text-slate-500'}`}>
          <Upload className="w-3.5 h-3.5" /> Upload Photo
        </button>
      </div>

      {mode === 'camera' && (
        <>
          {err ? (
            <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-4 space-y-3 text-center">
              <AlertTriangle className="w-8 h-8 text-red-500 mx-auto" />
              <p className="text-xs font-black text-red-800">{err}</p>
              <div className="flex gap-2">
                <button onClick={() => startCamera()}
                  className="flex-1 bg-slate-700 hover:bg-slate-800 text-white text-xs font-black py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all">
                  <RefreshCw className="w-3.5 h-3.5" /> Retry
                </button>
                <button onClick={() => setMode('upload')}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all">
                  <Upload className="w-3.5 h-3.5" /> Upload Instead
                </button>
              </div>
            </div>
          ) : (
            <div className="relative bg-black rounded-2xl overflow-hidden border-4 border-indigo-500 aspect-video">
              <video ref={vRef} autoPlay playsInline muted onCanPlay={() => setReady(true)} className="w-full h-full object-cover" />
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-36 h-48 border-4 border-emerald-400 rounded-3xl" />
              </div>
              <span className="absolute top-2 left-2 flex items-center gap-1 text-[10px] text-white font-black">
                <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" /> LIVE
              </span>
              <button onClick={flipCamera} title="Switch camera"
                className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white rounded-full p-2 transition-colors">
                <SwitchCamera className="w-4 h-4" />
              </button>
            </div>
          )}
          {status && <p className={`text-xs font-black text-center ${status.startsWith('✅') ? 'text-emerald-600' : status.startsWith('⚠') ? 'text-red-500' : 'text-indigo-600'}`}>{status}</p>}
          {!err && (
            <button onClick={capture} disabled={!ready || working}
              className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-wait text-white font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] flex items-center justify-center gap-2 transition-all">
              {working ? <><div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Processing…</> : <><Camera className="w-4 h-4" /> Capture & Enroll</>}
            </button>
          )}
          <canvas ref={cRef} className="hidden" />
        </>
      )}

      {mode === 'upload' && (
        <div className="space-y-3">
          <div onClick={() => fileRef.current?.click()}
            className="border-4 border-dashed border-indigo-300 bg-indigo-50 hover:bg-indigo-100 rounded-2xl p-8 text-center cursor-pointer transition-colors">
            <Upload className="w-10 h-10 text-indigo-400 mx-auto mb-2" />
            <p className="text-sm font-black text-indigo-700">Tap to choose a photo</p>
            <p className="text-xs text-indigo-500 mt-1">JPEG, PNG — clear face photo required</p>
          </div>
          <input ref={fileRef} type="file" accept="image/*" capture="user" onChange={handleFileUpload} className="hidden" />
          {status && <p className={`text-xs font-black text-center ${status.startsWith('✅') ? 'text-emerald-600' : status.startsWith('⚠') ? 'text-red-500' : 'text-indigo-600'}`}>{status}</p>}
          {working && (
            <div className="flex items-center justify-center gap-2 py-2">
              <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs font-black text-indigo-700">Processing image…</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Face verification camera ───────────────────────────────────────────────
function FaceVerifyCamera({ student, enrollment, onResult }: {
  student: Student; enrollment: FaceEnrollment;
  onResult: (ok: boolean, score: number) => void;
}) {
  const vRef    = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [stream,  setStream]  = useState<MediaStream | null>(null);
  const [facing,  setFacing]  = useState<CameraFacing>('user');
  const [ready,   setReady]   = useState(false);
  const [phase,   setPhase]   = useState<'live' | 'analyzing' | 'done' | 'error'>('live');
  const [ok,      setOk]      = useState(false);
  const [score,   setScore]   = useState(0);
  const [snap,    setSnap]    = useState('');
  const [errMsg,  setErrMsg]  = useState('');
  const [mode,    setMode]    = useState<'camera' | 'upload'>('camera');

  const MATCH_THRESHOLD  = 0.42;
  const DETECT_THRESHOLD = 0.70;

  const startCamera = async (f: CameraFacing = facing) => {
    stream?.getTracks().forEach(t => t.stop());
    setErrMsg(''); setReady(false);
    try {
      const s = await openCamera(f);
      setStream(s);
      if (vRef.current) vRef.current.srcObject = s;
    } catch (e) {
      setErrMsg(friendlyCameraError(e));
      setPhase('error');
    }
  };

  useEffect(() => { startCamera(); return () => { stream?.getTracks().forEach(t => t.stop()); }; }, []);
  useEffect(() => () => { stream?.getTracks().forEach(t => t.stop()); }, [stream]);

  const flipCamera = () => {
    const next: CameraFacing = facing === 'user' ? 'environment' : 'user';
    setFacing(next); startCamera(next);
  };

  const processPhoto = async (photo: string) => {
    setSnap(photo);
    stream?.getTracks().forEach(t => t.stop());
    setPhase('analyzing');
    try {
      const loaded = await loadModels();
      if (!loaded) { setErrMsg('Face recognition models not loaded. Cannot verify safely.'); setPhase('error'); return; }
      const lImg = new Image(); lImg.src = photo; await new Promise(r => lImg.onload = r);
      const lRes = await faceapi.detectSingleFace(lImg, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: DETECT_THRESHOLD }))
        .withFaceLandmarks().withFaceDescriptor();
      if (!lRes) { setErrMsg('No face clearly detected — look directly at camera in good lighting'); setPhase('error'); return; }
      if (lRes.detection.score < DETECT_THRESHOLD) { setErrMsg(`Detection too low (${Math.round(lRes.detection.score * 100)}%) — improve lighting`); setPhase('error'); return; }
      let eDesc: Float32Array;
      if (enrollment.faceDescriptor?.length === 128) {
        eDesc = new Float32Array(enrollment.faceDescriptor);
      } else {
        const eImg = new Image(); eImg.src = enrollment.facePhoto; await new Promise(r => eImg.onload = r);
        const eRes = await faceapi.detectSingleFace(eImg, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 }))
          .withFaceLandmarks().withFaceDescriptor();
        if (!eRes) { setErrMsg('Cannot process enrolled photo — please re-enroll'); setPhase('error'); return; }
        eDesc = eRes.descriptor;
      }
      const dist  = faceapi.euclideanDistance(eDesc, lRes.descriptor);
      const pct   = Math.round(Math.max(0, (MATCH_THRESHOLD - dist) / MATCH_THRESHOLD * 100));
      const match = dist <= MATCH_THRESHOLD;
      setOk(match); setScore(pct); setPhase('done');
      setTimeout(() => onResult(match, pct), 1800);
    } catch (e: any) { setErrMsg('Verification error: ' + (e.message || '')); setPhase('error'); }
  };

  const capture = async () => {
    if (!vRef.current || phase !== 'live') return;
    const v = vRef.current, c = document.createElement('canvas');
    c.width = v.videoWidth || 640; c.height = v.videoHeight || 480;
    c.getContext('2d')!.drawImage(v, 0, 0);
    await processPhoto(c.toDataURL('image/jpeg', 0.85));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    try { await processPhoto(await readFileAsDataURL(file)); }
    catch { setErrMsg('Could not read image file'); setPhase('error'); }
  };

  const retry = () => { setPhase('live'); setErrMsg(''); setSnap(''); startCamera(); };

  return (
    <div className="space-y-3">
      {/* Mode toggle */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
        <button onClick={() => { setMode('camera'); retry(); }}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-black uppercase transition-all ${mode === 'camera' ? 'bg-white text-slate-900 shadow border border-slate-200' : 'text-slate-500'}`}>
          <Camera className="w-3.5 h-3.5" /> Camera
        </button>
        <button onClick={() => { setMode('upload'); stream?.getTracks().forEach(t => t.stop()); setPhase('live'); setErrMsg(''); }}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-black uppercase transition-all ${mode === 'upload' ? 'bg-white text-slate-900 shadow border border-slate-200' : 'text-slate-500'}`}>
          <Upload className="w-3.5 h-3.5" /> Upload Photo
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <p className="text-[9px] font-black uppercase text-emerald-600 text-center mb-1">Enrolled</p>
          <img src={enrollment.facePhoto} className="w-full h-28 object-cover rounded-xl border-2 border-emerald-400" alt="enrolled" />
        </div>
        <div>
          <p className="text-[9px] font-black uppercase text-indigo-500 text-center mb-1">
            {phase === 'live' && mode === 'camera' ? '● LIVE' : phase === 'analyzing' ? 'Analysing…' : snap ? 'Captured' : 'Upload'}
          </p>
          <div className="relative h-28 bg-black rounded-xl overflow-hidden border-2 border-indigo-400">
            {mode === 'camera' && (phase === 'live' || phase === 'error') && !snap && (
              <video ref={vRef} autoPlay playsInline muted onCanPlay={() => setReady(true)} className="w-full h-full object-cover" />
            )}
            {snap && <img src={snap} className="w-full h-full object-cover" alt="snap" />}
            {mode === 'camera' && phase === 'live' && (
              <button onClick={flipCamera} title="Switch camera"
                className="absolute top-1 right-1 bg-black/60 hover:bg-black/80 text-white rounded-full p-1.5 transition-colors">
                <SwitchCamera className="w-3.5 h-3.5" />
              </button>
            )}
            {mode === 'upload' && !snap && (
              <div className="absolute inset-0 flex items-center justify-center">
                <Upload className="w-8 h-8 text-slate-500 opacity-40" />
              </div>
            )}
          </div>
        </div>
      </div>

      {(phase === 'error') && errMsg && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 space-y-2">
          <p className="text-xs font-black text-red-700 text-center">{errMsg}</p>
          <div className="flex gap-2">
            <button onClick={retry} className="flex-1 bg-slate-700 text-white text-xs font-black py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all">
              <RefreshCw className="w-3.5 h-3.5" /> Retry
            </button>
            <button onClick={() => { setMode('upload'); setPhase('live'); setErrMsg(''); }} className="flex-1 bg-indigo-600 text-white text-xs font-black py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all">
              <Upload className="w-3.5 h-3.5" /> Upload
            </button>
          </div>
        </div>
      )}

      {phase === 'done' && (
        <div className={`rounded-xl border-2 p-3 text-center ${ok ? 'bg-emerald-50 border-emerald-300' : 'bg-red-50 border-red-300'}`}>
          {ok ? <CheckCircle className="w-7 h-7 text-emerald-600 mx-auto mb-1" /> : <XCircle className="w-7 h-7 text-red-600 mx-auto mb-1" />}
          <p className={`text-sm font-black ${ok ? 'text-emerald-800' : 'text-red-800'}`}>{ok ? '✓ Identity Confirmed' : '✗ Face Does Not Match'}</p>
          <p className={`text-xs font-semibold mt-0.5 ${ok ? 'text-emerald-600' : 'text-red-600'}`}>Confidence: <strong>{score}%</strong> {ok ? '— Attendance recorded' : '— Access denied'}</p>
          {!ok && <button onClick={retry} className="mt-2 text-xs font-black text-slate-600 underline">Try again</button>}
        </div>
      )}

      {phase === 'analyzing' && (
        <div className="flex items-center justify-center gap-2 py-2">
          <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-black text-indigo-700">Verifying…</p>
        </div>
      )}

      {mode === 'camera' && phase === 'live' && (
        <button onClick={capture} disabled={!ready}
          className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] flex items-center justify-center gap-2 transition-all">
          <Scan className="w-4 h-4" /> {ready ? 'Verify Face' : 'Starting camera…'}
        </button>
      )}

      {mode === 'upload' && (phase === 'live' || phase === 'error') && (
        <div className="space-y-2">
          <div onClick={() => fileRef.current?.click()}
            className="border-4 border-dashed border-indigo-300 bg-indigo-50 hover:bg-indigo-100 rounded-2xl p-6 text-center cursor-pointer transition-colors">
            <Upload className="w-8 h-8 text-indigo-400 mx-auto mb-1" />
            <p className="text-xs font-black text-indigo-700">Tap to upload a photo for verification</p>
          </div>
          <input ref={fileRef} type="file" accept="image/*" capture="user" onChange={handleFileUpload} className="hidden" />
        </div>
      )}
    </div>
  );
}


// ── Main component ─────────────────────────────────────────────────────────
export default function UnifiedAttendanceModule({
  students, accounts, currentUserRole,
  attendanceRecords = [], setAttendanceRecords,
  staffAttendance = [], setStaffAttendance,
  periods = [], setPeriods,
}: Props) {
  const canEdit = ['Super Admin', 'Administrator', 'School Admin', 'Teacher'].includes(currentUserRole);

  const [viewMode,      setViewMode]      = useState<ViewMode>('students');
  const [selectedDate,  setSelectedDate]  = useState(today());
  const [selectedGrade, setSelectedGrade] = useState('');
  const [searchQ,       setSearchQ]       = useState('');
  const [faceEnrollments, setFaceEnrollments] = useState<FaceEnrollment[]>([]);

  // Modal state — generic target works for both students and staff
  type ModalTarget = { id: string; name: string; type: 'student' | 'staff'; label: string };
  const [enrollTarget,  setEnrollTarget]  = useState<ModalTarget | null>(null);
  const [verifyTarget,  setVerifyTarget]  = useState<ModalTarget | null>(null);
  const [editTarget,    setEditTarget]    = useState<{ id: string; status: string; notes: string } | null>(null);

  const staffList = accounts.filter(a =>
    ['Teacher', 'Administrator', 'Accountant', 'Librarian', 'School Admin'].includes(a.role)
  );
  const grades = [...new Set(students.map(s => s.gradeLevel))].sort();

  // Set default grade
  useEffect(() => { if (grades.length && !selectedGrade) setSelectedGrade(grades[0]); }, [grades.length]);

  // Load face enrollments — normalise server field names (personId → studentId)
  useEffect(() => {
    fetch('/api/face-enrollments').then(r => r.json())
      .then((d: any[]) => {
        if (!Array.isArray(d)) return;
        const normalised = d.map(e => ({
          studentId:      e.studentId      ?? e.personId   ?? '',
          studentName:    e.studentName    ?? e.personName ?? '',
          grade:          e.grade          ?? e.gradeOrDepartment ?? '',
          facePhoto:      e.facePhoto      ?? '',
          faceDescriptor: e.faceDescriptor ?? [],
          enrolledAt:     e.enrolledAt     ?? '',
          enrolledBy:     e.enrolledBy     ?? '',
          active:         e.active !== false,
        } as FaceEnrollment));
        setFaceEnrollments(normalised);
      })
      .catch(() => {});
  }, []);

  const getEnrollment   = (id: string) => faceEnrollments.find(e => e.studentId === id);
  const isEnrolled      = (id: string) => !!getEnrollment(id);

  // ── Attendance helpers ────────────────────────────────────────────────────
  const getStudentRecord = (studentId: string) =>
    attendanceRecords.find(r => r.studentId === studentId && r.date === selectedDate);

  const getStaffRecord = (staffId: string) =>
    staffAttendance.find(r => r.employeeId === staffId && r.date === selectedDate);

  const markStudent = (studentId: string, status: AttendanceStatus, notes = '') => {
    if (!canEdit || !setAttendanceRecords) return;
    const existing = getStudentRecord(studentId);
    const record: AttendanceRecord = {
      id: existing?.id ?? `att-${studentId}-${selectedDate}`,
      studentId, date: selectedDate, status, notes,
    };
    setAttendanceRecords(prev => {
      if (existing) return prev.map(r => r.id === existing.id ? record : r);
      return [...prev, record];
    });
    // Persist
    fetch('/api/attendance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(record) }).catch(() => {});
  };

  const markStaff = (staffId: string, status: StaffAttendanceStatus, notes = '') => {
    if (!canEdit || !setStaffAttendance) return;
    const existing = getStaffRecord(staffId);
    const record: StaffAttendanceRecord = {
      id: existing?.id ?? `staff-att-${staffId}-${selectedDate}`,
      employeeId: staffId, date: selectedDate, status: status as any, notes,
    };
    setStaffAttendance(prev => {
      if (existing) return prev.map(r => r.id === existing.id ? record : r);
      return [...prev, record];
    });
    fetch('/api/staff-attendance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(record) }).catch(() => {});
  };

  const markAllStudents = (status: AttendanceStatus) => {
    if (!canEdit) return;
    gradeStudents.forEach(s => markStudent(s.id, status));
  };

  const removeStudentRecord = (studentId: string) => {
    if (!setAttendanceRecords) return;
    const rec = getStudentRecord(studentId);
    if (rec) setAttendanceRecords(prev => prev.filter(r => r.id !== rec.id));
  };

  // ── Face enrollment save ──────────────────────────────────────────────────
  const saveEnrollment = (enr: FaceEnrollment) => {
    setFaceEnrollments(prev => {
      const idx = prev.findIndex(e => e.studentId === enr.studentId);
      return idx >= 0 ? prev.map((e, i) => i === idx ? enr : e) : [...prev, enr];
    });
    // Send both studentId/personId so either server endpoint handles it correctly
    const personType = enrollTarget?.type ?? 'student';
    const payload = {
      ...enr,
      personId:          enr.studentId,
      personName:        enr.studentName,
      gradeOrDepartment: enr.grade,
      personType,
      enrolledModes:     ['face'],
      active:            true,
      notes:             '',
    };
    fetch('/api/face-enrollments', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then(r => r.json()).then(d => console.log('✅ Enrolled:', d)).catch(() => {});
    setEnrollTarget(null);
  };

  const handleFaceVerify = (ok: boolean, score: number) => {
    if (ok && verifyTarget) {
      const t = now24(); const [h, m] = t.split(':').map(Number);
      const late = h > 7 || (h === 7 && m > 30);
      const notes = `Face verified ${score}%`;
      if (verifyTarget.type === 'staff') {
        markStaff(verifyTarget.id, late ? 'Present' : 'Present', notes);
      } else {
        markStudent(verifyTarget.id, late ? 'Late' : 'Present', notes);
      }
    }
    setVerifyTarget(null);
  };

  // Export CSV
  const exportCSV = () => {
    const rows = gradeStudents.map(s => {
      const r = getStudentRecord(s.id);
      return [s.name, s.gradeLevel, r?.status ?? 'Not Marked', r?.notes ?? ''].join(',');
    });
    const csv = ['Name,Grade,Status,Notes', ...rows].join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `attendance_${selectedDate}.csv`; a.click();
  };

  const gradeStudents = students.filter(s => s.gradeLevel === selectedGrade);
  const filteredStudents = gradeStudents.filter(s => !searchQ || s.name.toLowerCase().includes(searchQ.toLowerCase()));
  const filteredStaff    = staffList.filter(s => !searchQ || s.name.toLowerCase().includes(searchQ.toLowerCase()));

  const dayStudentRecs   = attendanceRecords.filter(r => r.date === selectedDate);
  const dayStaffRecs     = staffAttendance.filter(r => r.date === selectedDate);

  const studentStats = {
    present: dayStudentRecs.filter(r => r.status === 'Present').length,
    absent:  dayStudentRecs.filter(r => r.status === 'Absent').length,
    late:    dayStudentRecs.filter(r => r.status === 'Late').length,
    excused: dayStudentRecs.filter(r => r.status === 'Excused').length,
    total:   gradeStudents.length,
    marked:  gradeStudents.filter(s => !!getStudentRecord(s.id)).length,
  };


  return (
    <div className="space-y-5">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-[3px_3px_0px_#0f172a] border-2 border-slate-900">
            <UserCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-900">Attendance & Biometrics</h2>
            <p className="text-xs text-slate-500 font-semibold">Students · Staff · Face recognition · Analytics</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)}
            className="border-2 border-slate-900 rounded-xl px-3 py-2 text-sm font-black bg-white shadow-[2px_2px_0px_#0f172a]" />
          {viewMode === 'students' && (
            <button onClick={exportCSV}
              className="flex items-center gap-1.5 bg-white border-2 border-slate-900 text-slate-700 font-black text-xs uppercase px-3 py-2 rounded-xl shadow-[2px_2px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
              <Download className="w-4 h-4" /> Export
            </button>
          )}
        </div>
      </div>

      {/* ── Tab bar ── */}
      <div className="flex gap-0 border-b-2 border-slate-200">
        {([
          { id: 'students',  label: 'Students',  Icon: Users     },
          { id: 'staff',     label: 'Staff',     Icon: UserCheck },
          { id: 'analytics', label: 'Analytics', Icon: BarChart3 },
        ] as const).map(({ id, label, Icon }) => (
          <button key={id} onClick={() => setViewMode(id)}
            className={`flex items-center gap-2 px-5 py-3.5 font-black text-sm uppercase tracking-widest border-b-4 transition-all ${
              viewMode === id ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}>
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      {/* ══ STUDENTS ══════════════════════════════════════════════════════ */}
      {viewMode === 'students' && (
        <div className="space-y-5">

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Total',   value: studentStats.total,   color: 'bg-slate-900 text-white',               Icon: Users    },
              { label: 'Present', value: studentStats.present, color: 'bg-emerald-50 text-emerald-700 border-2 border-emerald-200', Icon: UserCheck },
              { label: 'Absent',  value: studentStats.absent,  color: 'bg-red-50    text-red-700    border-2 border-red-200',    Icon: UserX    },
              { label: 'Late',    value: studentStats.late,    color: 'bg-amber-50  text-amber-700  border-2 border-amber-200',  Icon: Clock    },
              { label: 'Excused', value: studentStats.excused, color: 'bg-indigo-50 text-indigo-700 border-2 border-indigo-200', Icon: Shield   },
            ].map(s => { const I = s.Icon; return (
              <div key={s.label} className={`rounded-2xl p-4 ${s.color}`}>
                <I className="w-4 h-4 mb-2 opacity-70" />
                <div className="text-3xl font-black">{s.value}</div>
                <div className="text-[10px] font-black uppercase tracking-widest opacity-60 mt-1">{s.label}</div>
              </div>
            ); })}
          </div>

          {/* Progress bar */}
          <div className="bg-white border-2 border-slate-200 rounded-2xl p-4 flex items-center gap-4">
            <span className="text-xs font-black text-slate-500 uppercase tracking-widest shrink-0">Progress</span>
            <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
              <div className="h-full bg-indigo-600 rounded-full transition-all"
                style={{ width: `${studentStats.total ? (studentStats.marked / studentStats.total) * 100 : 0}%` }} />
            </div>
            <span className="text-xs font-black text-slate-700 shrink-0">{studentStats.marked}/{studentStats.total} marked</span>
          </div>

          {/* Filters + bulk actions */}
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Grade</label>
              <select value={selectedGrade} onChange={e => setSelectedGrade(e.target.value)}
                className="border-2 border-slate-900 rounded-xl px-3 py-2 text-sm font-black bg-white shadow-[2px_2px_0px_#0f172a]">
                {grades.map(g => <option key={g}>{g}</option>)}
              </select>
            </div>
            <div className="flex-1 max-w-xs">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input value={searchQ} onChange={e => setSearchQ(e.target.value)} placeholder="Search student…"
                  className="w-full pl-9 pr-4 py-2 border-2 border-slate-200 rounded-xl text-sm focus:border-indigo-400 focus:outline-none" />
              </div>
            </div>
            {canEdit && (
              <div className="flex gap-2 mt-auto">
                <button onClick={() => markAllStudents('Present')}
                  className="px-4 py-2 bg-emerald-600 text-white border-2 border-slate-900 rounded-xl text-xs font-black uppercase shadow-[2px_2px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
                  ✓ All Present
                </button>
                <button onClick={() => markAllStudents('Absent')}
                  className="px-4 py-2 bg-slate-100 text-slate-700 border-2 border-slate-300 rounded-xl text-xs font-black uppercase hover:-translate-y-0.5 transition-all">
                  ✗ All Absent
                </button>
              </div>
            )}
          </div>

          {/* Table */}
          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
            <div className="bg-slate-900 px-5 py-3 flex items-center justify-between">
              <span className="text-sm font-black text-white">{selectedGrade} · {selectedDate}</span>
              <span className="text-xs text-slate-400 font-mono">{filteredStudents.length} students</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="px-4 py-3 text-left text-[10px] font-black uppercase tracking-widest text-slate-500">Student</th>
                    <th className="px-4 py-3 text-center text-[10px] font-black uppercase tracking-widest text-slate-500">Mark Attendance</th>
                    <th className="px-4 py-3 text-center text-[10px] font-black uppercase tracking-widest text-slate-500">Face</th>
                    <th className="px-4 py-3 text-left text-[10px] font-black uppercase tracking-widest text-slate-500">Note</th>
                    {canEdit && <th className="px-4 py-3 text-center text-[10px] font-black uppercase tracking-widest text-slate-500">Edit</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredStudents.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-12 text-center text-sm text-slate-400">No students in {selectedGrade}</td></tr>
                  ) : filteredStudents.map(student => {
                    const rec = getStudentRecord(student.id);
                    const status = rec?.status ?? '';
                    const enr = getEnrollment(student.id);
                    const isEditing = editTarget?.id === (rec?.id ?? `att-${student.id}`);
                    return (
                      <tr key={student.id} className="hover:bg-slate-50/70 transition-colors">
                        {/* Name */}
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="relative w-9 h-9 rounded-full shrink-0 overflow-hidden bg-indigo-100">
                              {enr ? <img src={enr.facePhoto} className="w-full h-full object-cover" alt={student.name} />
                                   : <span className="absolute inset-0 flex items-center justify-center text-xs font-black text-indigo-700">{student.name.slice(0,2).toUpperCase()}</span>}
                              {enr && <BadgeCheck className="absolute -bottom-0.5 -right-0.5 w-4 h-4 text-emerald-600 bg-white rounded-full" />}
                            </div>
                            <div>
                              <p className="text-sm font-black text-slate-900">{student.name}</p>
                              <p className="text-[10px] text-slate-400 font-mono">{student.id}</p>
                            </div>
                          </div>
                        </td>

                        {/* Mark buttons */}
                        <td className="px-4 py-3">
                          {isEditing ? (
                            <select value={editTarget!.status}
                              onChange={e => setEditTarget(prev => prev ? { ...prev, status: e.target.value } : prev)}
                              className="border-2 border-slate-900 rounded-lg px-2 py-1.5 text-xs font-black">
                              {STUDENT_STATUSES.map(s => <option key={s}>{s}</option>)}
                            </select>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {STUDENT_STATUSES.map(opt => {
                                const active = status === opt;
                                const m = STATUS_META[opt];
                                return (
                                  <button key={opt} onClick={() => markStudent(student.id, opt)} disabled={!canEdit}
                                    className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase border transition-all disabled:opacity-40
                                      ${active ? `${m.bg} ${m.text} ${m.border}` : 'bg-white border-slate-200 text-slate-400 hover:border-slate-400 hover:text-slate-700'}`}>
                                    {opt}
                                  </button>
                                );
                              })}
                              {['On Leave', 'Remote'].map(opt => {
                                const active = status === opt;
                                const m = STATUS_META[opt];
                                return (
                                  <button key={opt} onClick={() => markStudent(student.id, opt as AttendanceStatus)} disabled={!canEdit}
                                    className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase border transition-all disabled:opacity-40
                                      ${active ? `${m.bg} ${m.text} ${m.border}` : 'bg-white border-slate-200 text-slate-400 hover:border-slate-400 hover:text-slate-700'}`}>
                                    {opt}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </td>

                        {/* Face */}
                        <td className="px-4 py-3 text-center">
                          {enr ? (
                            <button onClick={() => setVerifyTarget({ id: student.id, name: student.name, type: 'student', label: student.gradeLevel })} disabled={!canEdit}
                              className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-black px-3 py-1.5 rounded-lg border border-slate-900 shadow-[1px_1px_0px_#0f172a] mx-auto transition-all disabled:opacity-40">
                              <Scan className="w-3 h-3" /> Verify
                            </button>
                          ) : (
                            <button onClick={() => setEnrollTarget({ id: student.id, name: student.name, type: 'student', label: student.gradeLevel })} disabled={!canEdit}
                              className="flex items-center gap-1 bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 text-[10px] font-black px-3 py-1.5 rounded-lg border border-slate-200 mx-auto transition-all disabled:opacity-40">
                              <Camera className="w-3 h-3" /> Enroll
                            </button>
                          )}
                        </td>

                        {/* Note */}
                        <td className="px-4 py-3">
                          {isEditing ? (
                            <input value={editTarget!.notes}
                              onChange={e => setEditTarget(prev => prev ? { ...prev, notes: e.target.value } : prev)}
                              className="w-full text-xs border-2 border-slate-200 rounded-lg px-2 py-1.5 focus:border-indigo-400 focus:outline-none" />
                          ) : (
                            <span className="text-xs text-slate-400">{rec?.notes || '—'}</span>
                          )}
                        </td>

                        {/* Edit/Save */}
                        {canEdit && (
                          <td className="px-4 py-3 text-center">
                            {isEditing ? (
                              <div className="flex items-center gap-1.5 justify-center">
                                <button onClick={() => {
                                  if (rec && editTarget) markStudent(student.id, editTarget.status as AttendanceStatus, editTarget.notes);
                                  setEditTarget(null);
                                }} className="p-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-all"><Save className="w-4 h-4" /></button>
                                <button onClick={() => setEditTarget(null)} className="p-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg transition-all"><X className="w-4 h-4" /></button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5 justify-center">
                                <button onClick={() => setEditTarget({ id: rec?.id ?? `att-${student.id}`, status: status || 'Present', notes: rec?.notes ?? '' })}
                                  className="p-1.5 bg-slate-100 hover:bg-blue-100 text-slate-500 hover:text-blue-700 rounded-lg transition-all"><Edit2 className="w-3.5 h-3.5" /></button>
                                {rec && <button onClick={() => removeStudentRecord(student.id)}
                                  className="p-1.5 bg-slate-100 hover:bg-red-100 text-slate-400 hover:text-red-600 rounded-lg transition-all"><Trash2 className="w-3.5 h-3.5" /></button>}
                              </div>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}


      {/* ══ STAFF ═════════════════════════════════════════════════════════ */}
      {viewMode === 'staff' && (
        <div className="space-y-5">
          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(['Present','Absent','On Leave','Remote'] as StaffAttendanceStatus[]).map(s => {
              const m = STATUS_META[s]; const count = dayStaffRecs.filter(r => r.status === s).length;
              return (
                <div key={s} className={`rounded-2xl p-4 ${m.bg} border-2 ${m.border}`}>
                  <div className={`text-3xl font-black ${m.text}`}>{count}</div>
                  <div className={`text-[10px] font-black uppercase tracking-widest mt-1 ${m.text} opacity-70`}>{s}</div>
                </div>
              );
            })}
          </div>

          {/* Search */}
          <div className="relative max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input value={searchQ} onChange={e => setSearchQ(e.target.value)} placeholder="Search staff…"
              className="w-full pl-9 pr-4 py-2 border-2 border-slate-200 rounded-xl text-sm focus:border-indigo-400 focus:outline-none" />
          </div>

          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
            <div className="bg-slate-900 px-5 py-3 flex items-center justify-between">
              <span className="text-sm font-black text-white">Staff Attendance · {selectedDate}</span>
              <span className="text-xs text-slate-400 font-mono">{filteredStaff.length} staff</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="px-4 py-3 text-left text-[10px] font-black uppercase tracking-widest text-slate-500">Name</th>
                    <th className="px-4 py-3 text-left text-[10px] font-black uppercase tracking-widest text-slate-500">Role</th>
                    <th className="px-4 py-3 text-center text-[10px] font-black uppercase tracking-widest text-slate-500">Mark Attendance</th>
                    <th className="px-4 py-3 text-center text-[10px] font-black uppercase tracking-widest text-slate-500">Face</th>
                    <th className="px-4 py-3 text-left text-[10px] font-black uppercase tracking-widest text-slate-500">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredStaff.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-12 text-center text-sm text-slate-400">No staff found</td></tr>
                  ) : filteredStaff.map(staff => {
                    const rec  = getStaffRecord(staff.id);
                    const status = rec?.status ?? '';
                    const enr  = getEnrollment(staff.id);
                    return (
                      <tr key={staff.id} className="hover:bg-slate-50/70 transition-colors">
                        {/* Avatar + name */}
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="relative w-9 h-9 rounded-full shrink-0 overflow-hidden bg-purple-100">
                              {enr?.facePhoto
                                ? <img src={enr.facePhoto} className="w-full h-full object-cover" alt={staff.name} />
                                : <span className="absolute inset-0 flex items-center justify-center text-xs font-black text-purple-700">{staff.name.slice(0,2).toUpperCase()}</span>}
                              {enr && <BadgeCheck className="absolute -bottom-0.5 -right-0.5 w-4 h-4 text-emerald-600 bg-white rounded-full" />}
                            </div>
                            <div>
                              <p className="text-sm font-black text-slate-900">{staff.name}</p>
                              <p className="text-[10px] text-slate-400 font-mono">{staff.id}</p>
                            </div>
                          </div>
                        </td>

                        {/* Role */}
                        <td className="px-4 py-3 text-xs text-slate-500 font-semibold">{staff.role}</td>

                        {/* Mark buttons */}
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5 justify-center">
                            {STAFF_STATUSES.map(opt => {
                              const active = status === opt;
                              const m = STATUS_META[opt] ?? STATUS_META['Present'];
                              return (
                                <button key={opt} onClick={() => markStaff(staff.id, opt)} disabled={!canEdit}
                                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase border transition-all disabled:opacity-40
                                    ${active ? `${m.bg} ${m.text} ${m.border}` : 'bg-white border-slate-200 text-slate-400 hover:border-slate-400 hover:text-slate-700'}`}>
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        </td>

                        {/* Face enroll / verify */}
                        <td className="px-4 py-3 text-center">
                          {enr ? (
                            <button onClick={() => setVerifyTarget({ id: staff.id, name: staff.name, type: 'staff' })} disabled={!canEdit}
                              className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-black px-3 py-1.5 rounded-lg border border-slate-900 shadow-[1px_1px_0px_#0f172a] mx-auto transition-all disabled:opacity-40">
                              <Scan className="w-3 h-3" /> Verify
                            </button>
                          ) : (
                            <button onClick={() => setEnrollTarget({ id: staff.id, name: staff.name, type: 'staff', label: staff.role })} disabled={!canEdit}
                              className="flex items-center gap-1 bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 text-[10px] font-black px-3 py-1.5 rounded-lg border border-slate-200 mx-auto transition-all disabled:opacity-40">
                              <Camera className="w-3 h-3" /> Enroll
                            </button>
                          )}
                        </td>

                        {/* Note */}
                        <td className="px-4 py-3">
                          <input defaultValue={rec?.notes ?? ''} placeholder="Note…" disabled={!canEdit}
                            onBlur={e => rec && markStaff(staff.id, rec.status as StaffAttendanceStatus, e.target.value)}
                            className="w-full text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 disabled:bg-transparent disabled:border-transparent focus:border-indigo-400 focus:outline-none" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ══ ANALYTICS ═════════════════════════════════════════════════════ */}
      {viewMode === 'analytics' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-black text-slate-900">Student Presence</h3>
                <BarChart3 className="w-5 h-5 text-indigo-600" />
              </div>
              <div className="text-5xl font-black text-indigo-600 mb-1">
                {gradeStudents.length ? Math.round((studentStats.present / gradeStudents.length) * 100) : 0}%
              </div>
              <p className="text-xs text-slate-500">{studentStats.present}/{gradeStudents.length} present in {selectedGrade}</p>
              <div className="mt-4 space-y-2">
                {(['Present','Absent','Late','Excused'] as AttendanceStatus[]).map(s => {
                  const count = dayStudentRecs.filter(r => r.status === s).length;
                  const pct   = gradeStudents.length ? Math.round((count / gradeStudents.length) * 100) : 0;
                  const m     = STATUS_META[s];
                  return (
                    <div key={s} className="flex items-center gap-3">
                      <span className={`text-[10px] font-black uppercase w-16 shrink-0 ${m.text}`}>{s}</span>
                      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className={`h-full ${m.dot} rounded-full transition-all`} style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-xs font-black text-slate-600 w-8 text-right">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-black text-slate-900">Staff Presence</h3>
                <TrendingUp className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="text-5xl font-black text-emerald-600 mb-1">
                {staffList.length ? Math.round((dayStaffRecs.filter(r => r.status === 'Present').length / staffList.length) * 100) : 0}%
              </div>
              <p className="text-xs text-slate-500">{dayStaffRecs.filter(r => r.status === 'Present').length}/{staffList.length} staff present</p>
              <div className="mt-4 space-y-2">
                {STAFF_STATUSES.map(s => {
                  const count = dayStaffRecs.filter(r => r.status === s).length;
                  const pct   = staffList.length ? Math.round((count / staffList.length) * 100) : 0;
                  const m     = STATUS_META[s] ?? STATUS_META['Present'];
                  return (
                    <div key={s} className="flex items-center gap-3">
                      <span className={`text-[10px] font-black uppercase w-16 shrink-0 ${m.text}`}>{s}</span>
                      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className={`h-full ${m.dot} rounded-full transition-all`} style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-xs font-black text-slate-600 w-8 text-right">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] p-6">
            <h3 className="font-black text-slate-900 mb-4">Face Enrolments</h3>
            <div className="flex items-center gap-4">
              <div className="text-5xl font-black text-indigo-600">{faceEnrollments.length}</div>
              <div>
                <p className="text-sm font-black text-slate-700">Students enrolled</p>
                <p className="text-xs text-slate-500">out of {students.filter(s => s.status === 'Active').length} active</p>
              </div>
              <div className="flex-1 h-4 bg-slate-100 rounded-full overflow-hidden border border-slate-200 ml-4">
                <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${students.filter(s=>s.status==='Active').length ? (faceEnrollments.length / students.filter(s=>s.status==='Active').length) * 100 : 0}%` }} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Enrolment Modal ── */}
      {enrollTarget && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setEnrollTarget(null)}>
          <div className="bg-white border-4 border-slate-900 rounded-3xl shadow-[8px_8px_0px_#0f172a] max-w-md w-full p-6 space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-indigo-600" />
                <h3 className="text-lg font-black text-slate-900">Face Enrolment</h3>
              </div>
              <button onClick={() => setEnrollTarget(null)} className="p-1.5 hover:bg-slate-100 rounded-xl"><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="bg-slate-50 border-2 border-slate-200 rounded-xl p-3 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-black ${enrollTarget.type === 'staff' ? 'bg-purple-100 text-purple-700' : 'bg-indigo-100 text-indigo-700'}`}>
                {enrollTarget.name.slice(0,2).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-black text-slate-900">{enrollTarget.name}</p>
                <p className="text-xs text-slate-500">{enrollTarget.label} · {enrollTarget.type}</p>
              </div>
            </div>
            <FaceEnrollCamera
              student={{ id: enrollTarget.id, name: enrollTarget.name, gradeLevel: enrollTarget.label } as any}
              onDone={enr => { if (enr) saveEnrollment(enr); else setEnrollTarget(null); }}
            />
          </div>
        </div>
      )}

      {/* ── Verify Modal ── */}
      {verifyTarget && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setVerifyTarget(null)}>
          <div className="bg-white border-4 border-indigo-600 rounded-3xl shadow-[8px_8px_0px_#0f172a] max-w-sm w-full p-6 space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-indigo-500">
                  Face Verification — {verifyTarget.type === 'staff' ? 'Staff' : 'Student'}
                </p>
                <h3 className="text-lg font-black text-slate-900">{verifyTarget.name}</h3>
              </div>
              <button onClick={() => setVerifyTarget(null)} className="p-1.5 hover:bg-slate-100 rounded-xl"><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3 text-xs text-indigo-700 font-semibold">
              On successful match, <strong>{verifyTarget.name}</strong> will be automatically marked <strong>Present</strong>
              {verifyTarget.type === 'student' ? ' (or Late if after 07:30)' : ''}.
            </div>
            <FaceVerifyCamera
              student={{ id: verifyTarget.id, name: verifyTarget.name, gradeLevel: verifyTarget.label } as any}
              enrollment={getEnrollment(verifyTarget.id)!}
              onResult={handleFaceVerify}
            />
          </div>
        </div>
      )}

    </div>
  );
}
