import React, { useState, useEffect, useRef } from 'react';
import * as faceapi from 'face-api.js';
import {
  Fingerprint, CheckCircle, XCircle, Clock, AlertTriangle,
  Users, UserCheck, UserX, Search, RefreshCw, Camera,
  BadgeCheck, Lock, RotateCcw, X, Scan, Download, Calendar,
  ChevronRight, Zap, Plus, Trash2, Upload, SwitchCamera
} from 'lucide-react';
import { Student, UserAccount, AttendanceRecord, AttendanceStatus } from '../types';
import { openCamera, friendlyCameraError, readFileAsDataURL, type CameraFacing } from './CameraUtils';

// ── face-api model loader ──────────────────────────────────────────────────
let modelsLoaded = false;
async function loadModels() {
  if (modelsLoaded) return true;
  try {
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
      faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
      faceapi.nets.faceRecognitionNet.loadFromUri('/models'),
    ]);
    modelsLoaded = true;
    return true;
  } catch { return false; }
}

// ── Types ──────────────────────────────────────────────────────────────────
export type BiometricMode = 'fingerprint' | 'face' | 'rfid';
export type PersonType    = 'student' | 'staff';

export interface BiometricEnrollment {
  personId: string;
  personName: string;
  personType: PersonType;
  gradeOrDepartment: string;
  enrolledModes: BiometricMode[];
  enrolledAt: string;
  enrolledBy: string;
  active: boolean;
  notes: string;
  facePhoto?: string;
  faceDescriptor?: number[];
}

export interface BiometricRecord {
  id: string;
  personId: string;
  personName: string;
  personType: PersonType;
  gradeOrDepartment: string;
  date: string;
  checkIn?: string;
  checkOut?: string;
  status: AttendanceStatus | 'On Leave' | 'Remote';
  mode: BiometricMode;
  notes: string;
  verified: boolean;
}

const todayStr = () => new Date().toISOString().slice(0, 10);
const now24h   = () => new Date().toTimeString().slice(0, 5);


const STATUS_STYLES: Record<string, string> = {
  Present: 'bg-emerald-100 text-emerald-700 border-emerald-300',
  Late:    'bg-amber-100  text-amber-700  border-amber-300',
  Absent:  'bg-red-100    text-red-700    border-red-300',
  Excused: 'bg-indigo-100 text-indigo-700 border-indigo-300',
};

// ── Camera capture sub-component ──────────────────────────────────────────
function CameraCapture({ onCapture, onClose }: {
  onCapture: (dataUrl: string, descriptor: number[] | null) => void;
  onClose: () => void;
}) {
  const videoRef  = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef   = useRef<HTMLInputElement>(null);
  const [stream,   setStream]   = useState<MediaStream | null>(null);
  const [facing,   setFacing]   = useState<CameraFacing>('user');
  const [ready,    setReady]    = useState(false);
  const [working,  setWorking]  = useState(false);
  const [status,   setStatus]   = useState('');
  const [error,    setError]    = useState('');
  const [mode,     setMode]     = useState<'camera' | 'upload'>('camera');

  const startCamera = async (f: CameraFacing = facing) => {
    stream?.getTracks().forEach(t => t.stop());
    setError(''); setReady(false);
    try {
      const s = await openCamera(f);
      setStream(s);
      if (videoRef.current) videoRef.current.srcObject = s;
    } catch (e) { setError(friendlyCameraError(e)); }
  };

  useEffect(() => { startCamera(); return () => { stream?.getTracks().forEach(t => t.stop()); }; }, []);
  useEffect(() => () => { stream?.getTracks().forEach(t => t.stop()); }, [stream]);

  const flipCamera = () => {
    const next: CameraFacing = facing === 'user' ? 'environment' : 'user';
    setFacing(next); startCamera(next);
  };

  const processPhoto = async (dataUrl: string) => {
    setWorking(true); setStatus('Detecting face…');
    let descriptor: number[] | null = null;
    try {
      const loaded = await loadModels();
      if (!loaded) {
        setStatus('⚠️ ML models not loaded — cannot enroll safely. Ensure /models files exist.');
        setWorking(false); return;
      }
      const img = new Image(); img.src = dataUrl;
      await new Promise(r => img.onload = r);
      const result = await faceapi
        .detectSingleFace(img, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.65 }))
        .withFaceLandmarks().withFaceDescriptor();
      if (!result) { setStatus('⚠️ No face detected — face camera directly in good lighting'); setWorking(false); return; }
      if (result.detection.score < 0.65) { setStatus(`⚠️ Face quality too low (${Math.round(result.detection.score * 100)}%) — improve lighting`); setWorking(false); return; }
      descriptor = Array.from(result.descriptor);
      setStatus(`✅ Face captured (${descriptor.length}D descriptor)`);
    } catch { setStatus('⚠️ Extraction failed — try again'); setWorking(false); return; }
    stream?.getTracks().forEach(t => t.stop());
    setWorking(false);
    onCapture(dataUrl, descriptor);
  };

  const capture = async () => {
    if (!videoRef.current || !canvasRef.current || working) return;
    const v = videoRef.current, c = canvasRef.current;
    c.width = v.videoWidth || 640; c.height = v.videoHeight || 480;
    c.getContext('2d')!.drawImage(v, 0, 0);
    await processPhoto(c.toDataURL('image/jpeg', 0.85));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    try { await processPhoto(await readFileAsDataURL(file)); }
    catch { setStatus('⚠️ Could not read image file'); }
  };

  return (
    <div className="space-y-3">
      {/* Mode toggle */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
        <button onClick={() => { setMode('camera'); setError(''); if (!stream) startCamera(); }}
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
          {error ? (
            <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-4 text-center space-y-3">
              <AlertTriangle className="w-7 h-7 text-red-500 mx-auto" />
              <p className="text-xs font-black text-red-800">{error}</p>
              <div className="flex gap-2">
                <button onClick={() => startCamera()} className="flex-1 bg-slate-700 text-white text-xs font-black py-2.5 rounded-xl flex items-center justify-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5" /> Retry
                </button>
                <button onClick={() => setMode('upload')} className="flex-1 bg-indigo-600 text-white text-xs font-black py-2.5 rounded-xl flex items-center justify-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" /> Upload Instead
                </button>
              </div>
            </div>
          ) : (
            <div className="relative bg-black rounded-2xl overflow-hidden border-4 border-indigo-500 aspect-video">
              <video ref={videoRef} autoPlay playsInline muted onCanPlay={() => setReady(true)} className="w-full h-full object-cover" />
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-40 h-52 border-4 border-emerald-400 rounded-3xl">
                  <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-white rounded-tl-xl" />
                  <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-white rounded-tr-xl" />
                  <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-white rounded-bl-xl" />
                  <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-white rounded-br-xl" />
                </div>
              </div>
              <span className="absolute top-2 left-2 flex items-center gap-1 text-[10px] text-white font-black">
                <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" /> LIVE
              </span>
              <div className="absolute top-2 right-2 flex gap-1.5">
                <button onClick={flipCamera} className="bg-black/60 hover:bg-black/80 text-white rounded-full p-1.5 transition-colors" title="Switch camera">
                  <SwitchCamera className="w-3.5 h-3.5" />
                </button>
                <button onClick={onClose} className="bg-black/60 hover:bg-black/80 text-white rounded-full p-1.5 transition-colors">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
          {status && <p className={`text-xs font-black text-center ${status.startsWith('✅') ? 'text-emerald-600' : status.startsWith('⚠') ? 'text-red-500' : 'text-indigo-600'}`}>{status}</p>}
          {!error && (
            <button onClick={capture} disabled={!ready || working}
              className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-wait text-white font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] flex items-center justify-center gap-2 transition-all">
              {working ? <><div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Processing…</> : <><Camera className="w-4 h-4" /> Capture Face</>}
            </button>
          )}
          <canvas ref={canvasRef} className="hidden" />
        </>
      )}

      {mode === 'upload' && (
        <div className="space-y-3">
          <div onClick={() => fileRef.current?.click()}
            className="border-4 border-dashed border-indigo-300 bg-indigo-50 hover:bg-indigo-100 rounded-2xl p-8 text-center cursor-pointer transition-colors">
            <Upload className="w-10 h-10 text-indigo-400 mx-auto mb-2" />
            <p className="text-sm font-black text-indigo-700">Tap to choose a photo</p>
            <p className="text-xs text-indigo-500 mt-1">JPEG or PNG — clear face required</p>
          </div>
          <input ref={fileRef} type="file" accept="image/*" capture="user" onChange={handleFileUpload} className="hidden" />
          {status && <p className={`text-xs font-black text-center ${status.startsWith('✅') ? 'text-emerald-600' : status.startsWith('⚠') ? 'text-red-500' : 'text-indigo-600'}`}>{status}</p>}
          {working && (
            <div className="flex items-center justify-center gap-2 py-2">
              <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs font-black text-indigo-700">Processing…</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

  useEffect(() => () => { stream?.getTracks().forEach(t => t.stop()); }, [stream]);

  const capture = async () => {
    if (!videoRef.current || !canvasRef.current || working) return;
    const v = videoRef.current, c = canvasRef.current;
    c.width = v.videoWidth || 640; c.height = v.videoHeight || 480;
    c.getContext('2d')!.drawImage(v, 0, 0);
    const dataUrl = c.toDataURL('image/jpeg', 0.85);
    setWorking(true); setStatus('Detecting face…');
    let descriptor: number[] | null = null;
    try {
      const loaded = await loadModels();
      if (loaded) {
        const img = new Image(); img.src = dataUrl;
        await new Promise(r => img.onload = r);
        const result = await faceapi
          .detectSingleFace(img, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.65 }))
          .withFaceLandmarks().withFaceDescriptor();
        if (!result) { setStatus('⚠️ No face detected — face the camera directly in good lighting'); setWorking(false); return; }
        if (result.detection.score < 0.65) { setStatus(`⚠️ Face quality too low (${Math.round(result.detection.score*100)}%) — improve lighting`); setWorking(false); return; }
        descriptor = Array.from(result.descriptor);
        setStatus(`✅ Face captured (${descriptor.length}D descriptor)`);
      } else {
        // No ML — reject enrollment, do NOT store empty descriptor
        setStatus('⚠️ ML models not loaded — cannot enroll face safely. Ensure /models files exist.');
        setWorking(false);
        return;
      }
    } catch { setStatus('⚠️ Extraction failed — photo only'); }
    stream?.getTracks().forEach(t => t.stop());
    setWorking(false);
    onCapture(dataUrl, descriptor);
  };

  if (error) return (
    <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-4 text-center space-y-2">
      <AlertTriangle className="w-7 h-7 text-red-500 mx-auto" />
      <p className="text-sm font-black text-red-800">Camera unavailable</p>
      <p className="text-xs text-red-600">{error}</p>
      <button onClick={onClose} className="text-xs font-black text-red-700 underline">Close</button>
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="relative bg-black rounded-2xl overflow-hidden border-4 border-indigo-500 aspect-video">
        <video ref={videoRef} autoPlay playsInline muted onCanPlay={() => setReady(true)} className="w-full h-full object-cover" />
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-40 h-52 border-4 border-emerald-400 rounded-3xl">
            <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-white rounded-tl-xl" />
            <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-white rounded-tr-xl" />
            <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-white rounded-bl-xl" />
            <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-white rounded-br-xl" />
          </div>
        </div>
        <span className="absolute top-2 left-2 flex items-center gap-1 text-[10px] text-white font-black">
          <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" /> LIVE
        </span>
        <button onClick={onClose} className="absolute top-2 right-2 bg-black/50 hover:bg-black/80 text-white rounded-full p-1.5 transition-colors">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      {status && <p className={`text-xs font-black text-center ${status.startsWith('✅') ? 'text-emerald-600' : status.startsWith('⚠️') ? 'text-red-500' : 'text-indigo-600'}`}>{status}</p>}
      <button onClick={capture} disabled={!ready || working}
        className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-wait text-white font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] flex items-center justify-center gap-2 transition-all">
        {working ? <><div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Processing…</> : <><Camera className="w-4 h-4" /> Capture Face</>}
      </button>
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}


// ── Face verification modal ────────────────────────────────────────────────
function FaceVerifyModal({ personName, enrolledPhoto, enrolledDescriptor, onResult }: {
  personName: string;
  enrolledPhoto: string;
  enrolledDescriptor?: number[];
  onResult: (ok: boolean, score?: number) => void;
}) {
  const videoRef   = useRef<HTMLVideoElement>(null);
  const fileRef    = useRef<HTMLInputElement>(null);
  const [stream,   setStream]   = useState<MediaStream | null>(null);
  const [facing,   setFacing]   = useState<CameraFacing>('user');
  const [ready,    setReady]    = useState(false);
  const [phase,    setPhase]    = useState<'live' | 'analyzing' | 'done' | 'error'>('live');
  const [captured, setCaptured] = useState('');
  const [passed,   setPassed]   = useState(false);
  const [score,    setScore]    = useState(0);
  const [errMsg,   setErrMsg]   = useState('');
  const [mode,     setMode]     = useState<'camera' | 'upload'>('camera');

  const startCamera = async (f: CameraFacing = facing) => {
    stream?.getTracks().forEach(t => t.stop());
    setErrMsg(''); setReady(false);
    try {
      const s = await openCamera(f);
      setStream(s);
      if (videoRef.current) videoRef.current.srcObject = s;
    } catch (e) { setErrMsg(friendlyCameraError(e)); setPhase('error'); }
  };

  useEffect(() => { startCamera(); return () => { stream?.getTracks().forEach(t => t.stop()); }; }, []);
  useEffect(() => () => { stream?.getTracks().forEach(t => t.stop()); }, [stream]);

  const flipCamera = () => {
    const next: CameraFacing = facing === 'user' ? 'environment' : 'user';
    setFacing(next); startCamera(next);
  };

  const processVerify = async (dataUrl: string) => {
    setCaptured(dataUrl);
    stream?.getTracks().forEach(t => t.stop());
    setPhase('analyzing');

    const MATCH_THRESHOLD  = 0.42;
    const DETECT_THRESHOLD = 0.70;

    try {
      const loaded = await loadModels();
      if (!loaded) { setErrMsg('Face recognition models not loaded. Cannot verify safely.'); setPhase('error'); return; }
      const liveImg = new Image(); liveImg.src = dataUrl;
      await new Promise(r => liveImg.onload = r);
      const liveRes = await faceapi
        .detectSingleFace(liveImg, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: DETECT_THRESHOLD }))
        .withFaceLandmarks().withFaceDescriptor();
      if (!liveRes) { setErrMsg('No face clearly detected — look directly at camera in good lighting'); setPhase('error'); return; }
      if (liveRes.detection.score < DETECT_THRESHOLD) { setErrMsg(`Detection too low (${Math.round(liveRes.detection.score * 100)}%) — improve lighting`); setPhase('error'); return; }
      let enrolledDesc: Float32Array;
      if (enrolledDescriptor?.length === 128) {
        enrolledDesc = new Float32Array(enrolledDescriptor);
      } else {
        const eImg = new Image(); eImg.src = enrolledPhoto; await new Promise(r => eImg.onload = r);
        const eRes = await faceapi.detectSingleFace(eImg, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 }))
          .withFaceLandmarks().withFaceDescriptor();
        if (!eRes) { setErrMsg('Cannot process enrolled photo — please re-enroll'); setPhase('error'); return; }
        enrolledDesc = eRes.descriptor;
      }
      const dist = faceapi.euclideanDistance(enrolledDesc, liveRes.descriptor);
      const pct  = Math.round(Math.max(0, (MATCH_THRESHOLD - dist) / MATCH_THRESHOLD * 100));
      const ok   = dist <= MATCH_THRESHOLD;
      setPassed(ok); setScore(pct); setPhase('done');
      setTimeout(() => onResult(ok, pct), 2000);
    } catch (e: any) { setErrMsg('Verification error: ' + (e.message || '')); setPhase('error'); }
  };

  const verify = async () => {
    if (!videoRef.current || !ready) return;
    const v = videoRef.current;
    const snap = document.createElement('canvas');
    snap.width = v.videoWidth || 640; snap.height = v.videoHeight || 480;
    snap.getContext('2d')!.drawImage(v, 0, 0);
    await processVerify(snap.toDataURL('image/jpeg', 0.85));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    try { await processVerify(await readFileAsDataURL(file)); }
    catch { setErrMsg('Could not read image file'); setPhase('error'); }
  };

  const retry = () => { setPhase('live'); setErrMsg(''); setCaptured(''); startCamera(); };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white border-4 border-indigo-600 rounded-3xl p-5 max-w-sm w-full space-y-4 shadow-[8px_8px_0px_#0f172a]">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-indigo-500">Face Verification</p>
            <h3 className="text-lg font-black text-slate-900">{personName}</h3>
          </div>
          <button onClick={() => onResult(false)} className="p-1.5 hover:bg-slate-100 rounded-xl transition-colors"><X className="w-5 h-5 text-slate-400" /></button>
        </div>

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

        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-[9px] font-black uppercase tracking-widest text-emerald-600 mb-1.5 text-center">Enrolled</p>
            <img src={enrolledPhoto} className="w-full h-28 object-cover rounded-xl border-2 border-emerald-400" alt="enrolled" />
          </div>
          <div>
            <p className="text-[9px] font-black uppercase tracking-widest text-indigo-500 mb-1.5 text-center">
              {phase === 'live' && mode === 'camera' ? '● LIVE' : captured ? 'Captured' : 'Upload'}
            </p>
            <div className="relative h-28 bg-black rounded-xl overflow-hidden border-2 border-indigo-400">
              {mode === 'camera' && (phase === 'live' || phase === 'error') && !captured && (
                <>
                  <video ref={videoRef} autoPlay playsInline muted onCanPlay={() => setReady(true)} className="w-full h-full object-cover" />
                  <button onClick={flipCamera} className="absolute top-1 right-1 bg-black/60 hover:bg-black/80 text-white rounded-full p-1.5 transition-colors" title="Switch camera">
                    <SwitchCamera className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
              {captured && <img src={captured} className="w-full h-full object-cover" alt="captured" />}
              {mode === 'upload' && !captured && (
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
              <button onClick={retry} className="flex-1 bg-slate-700 text-white text-xs font-black py-2 rounded-xl flex items-center justify-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5" /> Retry
              </button>
              <button onClick={() => { setMode('upload'); setPhase('live'); setErrMsg(''); }} className="flex-1 bg-indigo-600 text-white text-xs font-black py-2 rounded-xl flex items-center justify-center gap-1.5">
                <Upload className="w-3.5 h-3.5" /> Upload
              </button>
            </div>
          </div>
        )}

        {phase === 'done' && (
          <div className={`rounded-2xl border-2 p-4 text-center ${passed ? 'bg-emerald-50 border-emerald-400' : 'bg-red-50 border-red-400'}`}>
            {passed ? <CheckCircle className="w-8 h-8 text-emerald-600 mx-auto mb-1" /> : <XCircle className="w-8 h-8 text-red-600 mx-auto mb-1" />}
            <p className={`text-base font-black ${passed ? 'text-emerald-800' : 'text-red-800'}`}>
              {passed ? '✓ Identity Confirmed' : '✗ Face Does Not Match'}
            </p>
            <p className={`text-xs mt-0.5 font-semibold ${passed ? 'text-emerald-600' : 'text-red-600'}`}>
              Match confidence: <strong>{score}%</strong> {passed ? '— Attendance recorded' : '— Access denied'}
            </p>
            {!passed && <p className="text-[10px] text-red-500 mt-1">The face shown does not match the enrolled photo for this person.</p>}
          </div>
        )}

        {phase === 'analyzing' && (
          <div className="flex items-center justify-center gap-2 py-2">
            <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-black text-indigo-700">Analysing face…</p>
          </div>
        )}

        {phase === 'live' && mode === 'camera' && (
          <button onClick={verify} disabled={!ready}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-black text-sm uppercase tracking-widest py-3 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] flex items-center justify-center gap-2 transition-all">
            <Scan className="w-4 h-4" /> {ready ? 'Verify Identity' : 'Starting camera…'}
          </button>
        )}

        {phase === 'live' && mode === 'upload' && (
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
    </div>
  );
}


// ── Enrollment modal ───────────────────────────────────────────────────────
function EnrollModal({ personId, personName, gradeOrDept, personType, existing, enrolledBy, onSave, onClose }: {
  personId: string; personName: string; gradeOrDept: string; personType: PersonType;
  existing?: BiometricEnrollment; enrolledBy: string;
  onSave: (enr: BiometricEnrollment) => void; onClose: () => void;
}) {
  const [modes,       setModes]       = useState<BiometricMode[]>(existing?.enrolledModes ?? ['face']);
  const [notes,       setNotes]       = useState(existing?.notes ?? '');
  const [photo,       setPhoto]       = useState<string | null>(existing?.facePhoto ?? null);
  const [descriptor,  setDescriptor]  = useState<number[] | null>(existing?.faceDescriptor ?? null);
  const [showCam,     setShowCam]     = useState(false);
  const [saving,      setSaving]      = useState(false);

  const faceRequired = modes.includes('face');
  const canSave = (!faceRequired || !!photo) && modes.length > 0;

  const save = () => {
    if (!canSave) return;
    setSaving(true);
    const enr: BiometricEnrollment = {
      personId, personName, personType,
      gradeOrDepartment: gradeOrDept,
      enrolledModes: modes,
      enrolledAt:    todayStr(),
      enrolledBy,
      active:        true,
      notes,
      facePhoto:      photo    ?? undefined,
      faceDescriptor: descriptor ?? undefined,
    };
    onSave(enr);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white border-4 border-slate-900 rounded-3xl shadow-[8px_8px_0px_#0f172a] max-w-md w-full p-6 space-y-5" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Fingerprint className="w-5 h-5 text-emerald-600" />
            <h3 className="text-lg font-black text-slate-900">{existing ? 'Update Enrollment' : 'Enroll Biometric'}</h3>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-xl"><X className="w-5 h-5 text-slate-400" /></button>
        </div>

        {/* Person */}
        <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-3 flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-black ${personType === 'student' ? 'bg-indigo-100 text-indigo-700' : 'bg-purple-100 text-purple-700'}`}>
            {personName.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <p className="text-sm font-black text-slate-900">{personName}</p>
            <p className="text-xs text-slate-500">{gradeOrDept} · {personType}</p>
          </div>
        </div>

        {/* Modes */}
        <div>
          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Authentication Modes</label>
          <div className="flex gap-2 flex-wrap">
            {(['face', 'fingerprint', 'rfid'] as BiometricMode[]).map(m => {
              const on = modes.includes(m);
              return (
                <button key={m} type="button" onClick={() => setModes(prev => on ? prev.filter(x => x !== m) : [...prev, m])}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border-2 text-xs font-black uppercase tracking-wider transition-all ${on ? 'bg-indigo-600 border-slate-900 text-white shadow-[2px_2px_0px_#0f172a]' : 'bg-white border-slate-200 text-slate-500 hover:border-indigo-400'}`}>
                  {m === 'face' ? '😊' : m === 'fingerprint' ? '👆' : '📡'} {m}
                  {on && <CheckCircle className="w-3.5 h-3.5" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Face photo */}
        {faceRequired && (
          <div>
            <label className="text-[10px] font-black uppercase tracking-widest text-indigo-500 block mb-2">
              Face Photo {photo ? '— ✅ Captured' : '— Required'}
            </label>
            {!photo && !showCam && (
              <button onClick={() => setShowCam(true)} className="w-full border-2 border-dashed border-indigo-300 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-black text-xs uppercase py-4 rounded-2xl flex items-center justify-center gap-2 transition-all">
                <Camera className="w-4 h-4" /> Open Camera
              </button>
            )}
            {showCam && !photo && (
              <CameraCapture onCapture={(d, desc) => { setPhoto(d); setDescriptor(desc); setShowCam(false); }} onClose={() => setShowCam(false)} />
            )}
            {photo && (
              <div className="relative rounded-2xl overflow-hidden border-4 border-emerald-500">
                <img src={photo} className="w-full max-h-44 object-cover" alt="face" />
                <button onClick={() => { setPhoto(null); setDescriptor(null); }}
                  className="absolute top-2 right-2 bg-white/90 text-slate-700 text-[10px] font-black px-2.5 py-1.5 rounded-lg border border-slate-300 shadow flex items-center gap-1">
                  <RotateCcw className="w-3 h-3" /> Retake
                </button>
                {descriptor && <span className="absolute bottom-2 left-2 bg-emerald-600 text-white text-[9px] font-black px-2 py-0.5 rounded-full">{descriptor.length}D descriptor</span>}
              </div>
            )}
          </div>
        )}

        {/* Notes */}
        <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2}
          placeholder="Optional notes…"
          className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-sm resize-none focus:border-indigo-400 focus:outline-none" />

        <button onClick={save} disabled={!canSave || saving}
          className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-black text-sm uppercase tracking-widest py-3.5 rounded-xl border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] flex items-center justify-center gap-2 transition-all">
          {saving ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Saving…</> : <><BadgeCheck className="w-4 h-4" /> {existing ? 'Update Enrollment' : 'Confirm Enrollment'}</>}
        </button>
      </div>
    </div>
  );
}


// ── Props ──────────────────────────────────────────────────────────────────
interface Props {
  students: Student[];
  accounts: UserAccount[];
  currentUserRole: string;
  attendanceRecords: AttendanceRecord[];
  onStudentAttendanceUpdate: (studentId: string, status: AttendanceStatus, notes?: string) => void;
}

// ── Main component ─────────────────────────────────────────────────────────
export default function BiometricAttendance({ students, accounts, currentUserRole, attendanceRecords, onStudentAttendanceUpdate }: Props) {
  const canEdit = ['Super Admin', 'Administrator', 'Teacher', 'School Admin'].includes(currentUserRole);

  const [tab,         setTab]         = useState<'register' | 'checkin' | 'enroll'>('register');
  const [viewDate,    setViewDate]    = useState(todayStr());
  const [searchQ,     setSearchQ]     = useState('');
  const [enrollments, setEnrollments] = useState<BiometricEnrollment[]>([]);
  const [bioRecords,  setBioRecords]  = useState<BiometricRecord[]>([]);

  // Enroll modal state
  const [enrollTarget, setEnrollTarget] = useState<{
    personId: string; personName: string; gradeOrDept: string; personType: PersonType;
  } | null>(null);

  // Face verify modal state
  const [verifyTarget, setVerifyTarget] = useState<{
    personId: string; personName: string; enrolledPhoto: string; enrolledDescriptor?: number[];
  } | null>(null);

  const staffAccounts = accounts.filter(a => a.employeeProfile);

  // ── Load enrollments from DB ─────────────────────────────────────────────
  useEffect(() => {
    fetch('/api/load-all').then(r => r.json()).then(d => {
      if (Array.isArray(d.biometricEnrollments)) setEnrollments(d.biometricEnrollments);
    }).catch(() => {});
  }, []);

  const isEnrolled    = (id: string) => enrollments.some(e => e.personId === id && e.active);
  const getEnrollment = (id: string) => enrollments.find(e => e.personId === id);

  // ── Persist enrollment ────────────────────────────────────────────────────
  const persistEnrollment = (enr: BiometricEnrollment) => {
    fetch('/api/biometric-enrollments', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(enr),
    }).then(r => r.json()).then(d => { if (d.success) console.log('✅ Enrolled:', enr.personName); })
      .catch(e => console.error('Enroll error:', e));
  };

  const handleEnrollSave = (enr: BiometricEnrollment) => {
    setEnrollments(prev => {
      const idx = prev.findIndex(e => e.personId === enr.personId);
      return idx >= 0 ? prev.map((e, i) => i === idx ? enr : e) : [...prev, enr];
    });
    persistEnrollment(enr);
    setEnrollTarget(null);
  };

  const revokeEnrollment = (personId: string) => {
    if (!confirm('Revoke this enrollment?')) return;
    setEnrollments(prev => prev.map(e => {
      if (e.personId !== personId) return e;
      const u = { ...e, active: false };
      persistEnrollment(u);
      return u;
    }));
  };

  const deleteEnrollment = (personId: string) => {
    if (!confirm('Permanently delete biometric data?')) return;
    setEnrollments(prev => prev.filter(e => e.personId !== personId));
    fetch(`/api/biometric-enrollments/${personId}`, { method: 'DELETE' }).catch(() => {});
  };


  // ── School register helpers ───────────────────────────────────────────────
  const getRecord = (studentId: string) =>
    attendanceRecords.find(r => r.studentId === studentId && r.date === viewDate);

  const markAttendance = (studentId: string, status: AttendanceStatus, notes?: string) => {
    if (!canEdit) return;
    onStudentAttendanceUpdate(studentId, status, notes ?? getRecord(studentId)?.notes ?? '');
  };

  const markAll = (status: AttendanceStatus) => {
    if (!canEdit) return;
    activeStudents.forEach(s => onStudentAttendanceUpdate(s.id, status, ''));
  };

  const exportCSV = () => {
    const rows = activeStudents.map(s => {
      const r = getRecord(s.id);
      return [s.name, s.gradeLevel, r?.status ?? 'Not Marked', r?.notes ?? ''].join(',');
    });
    const csv  = ['Name,Grade,Status,Notes', ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a    = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `attendance_${viewDate}.csv`; a.click();
  };

  // ── Biometric check-in ────────────────────────────────────────────────────
  const recordBioCheckIn = (personId: string, personName: string, verified: boolean, score?: number) => {
    const student = students.find(s => s.id === personId);
    const staff   = staffAccounts.find(a => a.id === personId);
    const person  = student || staff;
    if (!person) return;

    const now   = now24h();
    const today = todayStr();
    const [h, m] = now.split(':').map(Number);
    const late  = h > 7 || (h === 7 && m > 30);

    const existing = bioRecords.find(r => r.personId === personId && r.date === today);
    if (existing) {
      setBioRecords(prev => prev.map(r => r.id === existing.id ? { ...r, checkOut: now } : r));
      return;
    }

    const rec: BiometricRecord = {
      id: `bio_${Date.now()}`,
      personId, personName,
      personType: student ? 'student' : 'staff',
      gradeOrDepartment: student ? (student as Student).gradeLevel : ((staff as UserAccount).employeeProfile?.department ?? 'Staff'),
      date: today, checkIn: now,
      status: late ? 'Late' : 'Present',
      mode: 'face', notes: score ? `Face match ${score}%` : '',
      verified,
    };
    setBioRecords(prev => [rec, ...prev]);

    if (student) {
      onStudentAttendanceUpdate(personId, late ? 'Late' : 'Present', `[Biometric face] ${score ? `${score}% match` : ''}`);
    }
    fetch('/api/attendance', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: rec.id, studentId: personId, date: today, status: rec.status, notes: rec.notes }),
    }).catch(() => {});
  };

  const handleVerifyResult = (ok: boolean, score?: number) => {
    if (!verifyTarget) { setVerifyTarget(null); return; }
    if (ok) recordBioCheckIn(verifyTarget.personId, verifyTarget.personName, true, score);
    setVerifyTarget(null);
  };

  // ── Filtered data ─────────────────────────────────────────────────────────
  const activeStudents = students.filter(s =>
    s.status !== 'Transferred' && s.status !== 'Graduated' && s.status !== 'Withdrawn'
  );

  const filteredStudents = activeStudents.filter(s =>
    !searchQ || s.name.toLowerCase().includes(searchQ.toLowerCase()) || s.gradeLevel.toLowerCase().includes(searchQ.toLowerCase())
  );

  const allPeople = [
    ...students.filter(s => s.status === 'Active').map(s => ({ id: s.id, name: s.name, type: 'student' as PersonType, label: s.gradeLevel })),
    ...staffAccounts.map(a => ({ id: a.id, name: a.name, type: 'staff' as PersonType, label: a.employeeProfile?.department ?? 'Staff' })),
  ];

  const checkedInToday = new Set(bioRecords.filter(r => r.date === todayStr()).map(r => r.personId));
  const todayBioRecords = bioRecords.filter(r => r.date === todayStr());

  // Stats
  const markedToday = activeStudents.filter(s => !!getRecord(s.id));
  const presentToday = activeStudents.filter(s => getRecord(s.id)?.status === 'Present').length;
  const absentToday  = activeStudents.filter(s => getRecord(s.id)?.status === 'Absent').length;
  const lateToday    = activeStudents.filter(s => getRecord(s.id)?.status === 'Late').length;


  return (
    <div className="space-y-5">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-[3px_3px_0px_#0f172a] border-2 border-slate-900">
            <Fingerprint className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-900">Attendance</h2>
            <p className="text-xs text-slate-500 font-semibold">School register · Biometric check-in · Enrolment</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input type="date" value={viewDate} onChange={e => setViewDate(e.target.value)}
            className="border-2 border-slate-900 rounded-xl px-3 py-2 text-sm font-black bg-white shadow-[2px_2px_0px_#0f172a]" />
          <button onClick={exportCSV}
            className="flex items-center gap-1.5 bg-white border-2 border-slate-900 text-slate-700 font-black text-xs uppercase px-3 py-2 rounded-xl shadow-[2px_2px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
            <Download className="w-4 h-4" /> CSV
          </button>
        </div>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total',   value: activeStudents.length,                  color: 'bg-slate-900 text-white',            icon: Users },
          { label: 'Present', value: presentToday,                            color: 'bg-emerald-50 text-emerald-700 border-2 border-emerald-200', icon: UserCheck },
          { label: 'Absent',  value: absentToday,                             color: 'bg-red-50 text-red-700 border-2 border-red-200',    icon: UserX },
          { label: 'Late',    value: lateToday,                               color: 'bg-amber-50 text-amber-700 border-2 border-amber-200', icon: Clock },
        ].map(s => { const Icon = s.icon; return (
          <div key={s.label} className={`rounded-2xl p-4 ${s.color}`}>
            <Icon className="w-4 h-4 mb-2 opacity-70" />
            <div className="text-3xl font-black">{s.value}</div>
            <div className="text-[10px] font-black uppercase tracking-widest opacity-60 mt-1">{s.label}</div>
          </div>
        ); })}
      </div>

      {/* ── Tabs ── */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl border-2 border-slate-200 w-fit">
        {([
          { id: 'register', label: '📋 School Register' },
          { id: 'checkin',  label: '😊 Face Check-In'  },
          { id: 'enroll',   label: '🪪 Enrolment'       },
        ] as const).map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${tab === t.id ? 'bg-white text-slate-900 shadow-[2px_2px_0px_#0f172a] border-2 border-slate-900' : 'text-slate-500 hover:text-slate-800'}`}>
            {t.label}
          </button>
        ))}
      </div>


      {/* ══ REGISTER TAB ══════════════════════════════════════════════════ */}
      {tab === 'register' && (
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input value={searchQ} onChange={e => setSearchQ(e.target.value)} placeholder="Search student or grade…"
                className="w-full pl-9 pr-4 py-2.5 border-2 border-slate-200 rounded-xl text-sm focus:border-indigo-400 focus:outline-none" />
            </div>
            {canEdit && (
              <div className="flex gap-2">
                <button onClick={() => markAll('Present')} className="px-4 py-2 bg-emerald-600 text-white border-2 border-slate-900 rounded-xl text-xs font-black uppercase shadow-[2px_2px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
                  ✓ Mark All Present
                </button>
                <button onClick={() => markAll('Absent')} className="px-4 py-2 bg-slate-100 text-slate-700 border-2 border-slate-300 rounded-xl text-xs font-black uppercase hover:-translate-y-0.5 transition-all">
                  ✗ Mark All Absent
                </button>
              </div>
            )}
          </div>

          {/* Register table */}
          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
            <div className="bg-slate-900 px-5 py-3 flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-widest text-white">Attendance Register — {viewDate}</span>
              <span className="text-[10px] text-slate-400 font-mono">{markedToday.length}/{activeStudents.length} marked</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="px-5 py-3 text-left text-[10px] font-black uppercase tracking-widest text-slate-500">Student</th>
                    <th className="px-5 py-3 text-left text-[10px] font-black uppercase tracking-widest text-slate-500">Grade</th>
                    <th className="px-5 py-3 text-center text-[10px] font-black uppercase tracking-widest text-slate-500">Mark Attendance</th>
                    <th className="px-5 py-3 text-left text-[10px] font-black uppercase tracking-widest text-slate-500">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredStudents.length === 0 ? (
                    <tr><td colSpan={4} className="px-5 py-10 text-center text-sm text-slate-400">No students found</td></tr>
                  ) : filteredStudents.map(student => {
                    const rec    = getRecord(student.id);
                    const status = rec?.status ?? '';
                    const bio    = bioRecords.find(r => r.personId === student.id && r.date === viewDate);
                    return (
                      <tr key={student.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-black shrink-0">
                              {student.name.slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <p className="text-sm font-black text-slate-900">{student.name}</p>
                              {bio && <p className="text-[9px] text-emerald-600 font-black">Face check-in {bio.checkIn}</p>}
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-xs font-semibold text-slate-500">{student.gradeLevel}</td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-center gap-1.5">
                            {(['Present', 'Late', 'Absent', 'Excused'] as AttendanceStatus[]).map(opt => {
                              const active = status === opt;
                              const clr =
                                opt === 'Present' ? active ? 'bg-emerald-500 text-white border-emerald-600' : 'border-slate-200 text-slate-400 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300'
                                : opt === 'Late'   ? active ? 'bg-amber-500 text-white border-amber-600'   : 'border-slate-200 text-slate-400 hover:bg-amber-50 hover:text-amber-700 hover:border-amber-300'
                                : opt === 'Absent' ? active ? 'bg-red-500 text-white border-red-600'       : 'border-slate-200 text-slate-400 hover:bg-red-50 hover:text-red-700 hover:border-red-300'
                                :                    active ? 'bg-indigo-600 text-white border-indigo-700' : 'border-slate-200 text-slate-400 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-300';
                              return (
                                <button key={opt} onClick={() => markAttendance(student.id, opt)} disabled={!canEdit}
                                  className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase border transition-all disabled:opacity-40 ${clr}`}>
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <input defaultValue={rec?.notes ?? ''} onBlur={e => rec && markAttendance(student.id, rec.status as AttendanceStatus, e.target.value)}
                            placeholder="Add note…" disabled={!canEdit}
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


      {/* ══ FACE CHECK-IN TAB ═════════════════════════════════════════════ */}
      {tab === 'checkin' && (
        <div className="space-y-4">
          <div className="bg-indigo-50 border-2 border-indigo-200 rounded-2xl p-4 flex items-start gap-3">
            <Scan className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-black text-indigo-900">Face Check-In</p>
              <p className="text-xs text-indigo-600 mt-0.5">Click a person's card to open the camera and verify their face. Attendance is recorded automatically on a successful match.</p>
            </div>
          </div>

          {/* Today's check-ins */}
          {todayBioRecords.length > 0 && (
            <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[3px_3px_0px_#0f172a] overflow-hidden">
              <div className="bg-emerald-700 px-4 py-2.5 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-200" />
                <span className="text-xs font-black uppercase tracking-widest text-white">Checked In Today — {todayBioRecords.length}</span>
              </div>
              <div className="divide-y divide-slate-50">
                {todayBioRecords.map(r => (
                  <div key={r.id} className="px-4 py-3 flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black ${r.personType === 'student' ? 'bg-indigo-100 text-indigo-700' : 'bg-purple-100 text-purple-700'}`}>
                      {r.personName.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-black text-slate-900">{r.personName}</p>
                      <p className="text-[10px] text-slate-400 font-mono">{r.gradeOrDepartment}</p>
                    </div>
                    <div className="text-right">
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${STATUS_STYLES[r.status] ?? 'bg-slate-100 text-slate-600'}`}>{r.status}</span>
                      <p className="text-[9px] text-slate-400 font-mono mt-0.5">In: {r.checkIn}{r.checkOut ? ` · Out: ${r.checkOut}` : ''}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* People grid */}
          <div>
            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input value={searchQ} onChange={e => setSearchQ(e.target.value)} placeholder="Search…"
                className="w-full pl-9 pr-4 py-2.5 border-2 border-slate-200 rounded-xl text-sm focus:border-indigo-400 focus:outline-none" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {allPeople.filter(p => !searchQ || p.name.toLowerCase().includes(searchQ.toLowerCase())).map(p => {
                const enrolled = isEnrolled(p.id);
                const checkedIn = checkedInToday.has(p.id);
                const enr = getEnrollment(p.id);
                return (
                  <button key={p.id} disabled={!enrolled || !canEdit}
                    onClick={() => enrolled && enr?.facePhoto && setVerifyTarget({ personId: p.id, personName: p.name, enrolledPhoto: enr.facePhoto, enrolledDescriptor: enr.faceDescriptor })}
                    className={`relative flex flex-col items-center gap-2.5 p-4 rounded-2xl border-2 text-center transition-all hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed
                      ${checkedIn ? 'border-emerald-400 bg-emerald-50' : enrolled ? 'border-slate-200 bg-white hover:border-indigo-400 hover:shadow-md' : 'border-amber-200 bg-amber-50/40'}`}>
                    <div className={`relative w-14 h-14 rounded-full flex items-center justify-center text-lg font-black ${p.type === 'student' ? 'bg-indigo-100 text-indigo-700' : 'bg-purple-100 text-purple-700'}`}>
                      {enr?.facePhoto
                        ? <img src={enr.facePhoto} className="w-14 h-14 rounded-full object-cover" alt={p.name} />
                        : p.name.slice(0, 2).toUpperCase()
                      }
                      {checkedIn && <CheckCircle className="absolute -bottom-1 -right-1 w-5 h-5 text-emerald-600 bg-white rounded-full" />}
                      {enrolled && !checkedIn && <BadgeCheck className="absolute -bottom-1 -right-1 w-5 h-5 text-indigo-500 bg-white rounded-full" />}
                      {!enrolled && <Lock className="absolute -bottom-1 -right-1 w-4 h-4 text-amber-500 bg-white rounded-full" />}
                    </div>
                    <div>
                      <p className="text-xs font-black text-slate-900 leading-tight">{p.name}</p>
                      <p className="text-[9px] text-slate-400 font-mono">{p.label}</p>
                      {!enrolled && <p className="text-[9px] text-amber-600 font-black mt-0.5">Not enrolled</p>}
                      {checkedIn && <p className="text-[9px] text-emerald-600 font-black mt-0.5">✓ Checked in</p>}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}


      {/* ══ ENROLMENT TAB ═════════════════════════════════════════════════ */}
      {tab === 'enroll' && (
        <div className="space-y-4">
          <div className="bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-4 flex items-start gap-3">
            <BadgeCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-black text-emerald-900">Biometric Enrolment</p>
              <p className="text-xs text-emerald-700 mt-0.5">Capture a face photo for each person. The system extracts a 128D neural face descriptor for automatic verification during check-in.</p>
            </div>
          </div>

          {/* Filters */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input value={searchQ} onChange={e => setSearchQ(e.target.value)} placeholder="Search name or grade…"
              className="w-full pl-9 pr-4 py-2.5 border-2 border-slate-200 rounded-xl text-sm focus:border-indigo-400 focus:outline-none" />
          </div>

          {/* Enrolled count */}
          <div className="flex items-center justify-between px-1">
            <p className="text-xs font-black text-slate-500 uppercase tracking-widest">
              {enrollments.filter(e => e.active).length} / {allPeople.length} enrolled
            </p>
            <div className="h-2 flex-1 mx-4 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
              <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${allPeople.length ? (enrollments.filter(e => e.active).length / allPeople.length) * 100 : 0}%` }} />
            </div>
          </div>

          {/* People list */}
          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
            <div className="bg-slate-900 px-5 py-3">
              <span className="text-xs font-black uppercase tracking-widest text-white">Enrolment Registry</span>
            </div>
            <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
              {allPeople
                .filter(p => !searchQ || p.name.toLowerCase().includes(searchQ.toLowerCase()) || p.label.toLowerCase().includes(searchQ.toLowerCase()))
                .map(p => {
                  const enr      = getEnrollment(p.id);
                  const isActive = enr?.active ?? false;
                  return (
                    <div key={p.id} className={`px-5 py-4 flex items-center gap-4 transition-colors ${isActive ? 'bg-emerald-50/40' : 'hover:bg-slate-50'}`}>
                      {/* Avatar / photo */}
                      <div className={`relative w-11 h-11 rounded-full shrink-0 overflow-hidden flex items-center justify-center text-sm font-black ${p.type === 'student' ? 'bg-indigo-100 text-indigo-700' : 'bg-purple-100 text-purple-700'}`}>
                        {enr?.facePhoto ? <img src={enr.facePhoto} className="w-full h-full object-cover" alt={p.name} /> : p.name.slice(0, 2).toUpperCase()}
                        {isActive && <BadgeCheck className="absolute -bottom-0.5 -right-0.5 w-4 h-4 text-emerald-600 bg-white rounded-full" />}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-black text-slate-900 truncate">{p.name}</p>
                          {isActive && <span className="text-[9px] font-black bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-full uppercase">Enrolled</span>}
                          {enr && !isActive && <span className="text-[9px] font-black bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full uppercase">Revoked</span>}
                        </div>
                        <p className="text-[10px] text-slate-400 font-mono">{p.label} · {p.type}</p>
                        {enr && <p className="text-[9px] text-slate-400 mt-0.5">Enrolled {enr.enrolledAt} by {enr.enrolledBy}{enr.faceDescriptor ? ` · ${enr.faceDescriptor.length}D` : ''}</p>}
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 shrink-0">
                        {!enr ? (
                          <button disabled={!canEdit} onClick={() => setEnrollTarget({ personId: p.id, personName: p.name, gradeOrDept: p.label, personType: p.type })}
                            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 text-white font-black text-xs uppercase px-4 py-2 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] transition-all">
                            <Plus className="w-3.5 h-3.5" /> Enroll
                          </button>
                        ) : isActive ? (
                          <>
                            <button disabled={!canEdit} onClick={() => setEnrollTarget({ personId: p.id, personName: p.name, gradeOrDept: p.label, personType: p.type })}
                              className="flex items-center gap-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-black px-3 py-1.5 rounded-lg border border-indigo-200 transition-all">
                              <RotateCcw className="w-3.5 h-3.5" /> Update
                            </button>
                            <button disabled={!canEdit} onClick={() => revokeEnrollment(p.id)}
                              className="flex items-center gap-1 bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-black px-3 py-1.5 rounded-lg border border-amber-200 transition-all">
                              <Lock className="w-3.5 h-3.5" /> Revoke
                            </button>
                          </>
                        ) : (
                          <>
                            <button disabled={!canEdit} onClick={() => setEnrollTarget({ personId: p.id, personName: p.name, gradeOrDept: p.label, personType: p.type })}
                              className="flex items-center gap-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-black px-3 py-1.5 rounded-lg border border-emerald-200 transition-all">
                              <RefreshCw className="w-3.5 h-3.5" /> Re-enroll
                            </button>
                            <button disabled={!canEdit} onClick={() => deleteEnrollment(p.id)}
                              className="flex items-center gap-1 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-black px-3 py-1.5 rounded-lg border border-red-200 transition-all">
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* ── Modals ── */}
      {enrollTarget && (
        <EnrollModal
          personId={enrollTarget.personId}
          personName={enrollTarget.personName}
          gradeOrDept={enrollTarget.gradeOrDept}
          personType={enrollTarget.personType}
          existing={getEnrollment(enrollTarget.personId)}
          enrolledBy={currentUserRole}
          onSave={handleEnrollSave}
          onClose={() => setEnrollTarget(null)}
        />
      )}

      {verifyTarget && (
        <FaceVerifyModal
          personName={verifyTarget.personName}
          enrolledPhoto={verifyTarget.enrolledPhoto}
          enrolledDescriptor={verifyTarget.enrolledDescriptor}
          onResult={handleVerifyResult}
        />
      )}

    </div>
  );
}
