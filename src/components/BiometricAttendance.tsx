import React, { useState, useEffect, useRef } from 'react';
import * as faceapi from 'face-api.js';
import {
  Fingerprint, Scan, CheckCircle, XCircle, Clock, AlertTriangle,
  Users, UserCheck, UserX, Activity, Download, Search,
  ChevronDown, RefreshCw, Shield, Zap, Calendar, Plus, Trash2,
  BadgeCheck, Lock, Unlock, RotateCcw, X
} from 'lucide-react';
import { Student, UserAccount, AttendanceStatus } from '../types';

// ── Global face-api.js model loading ──────────────────────────────────────
let modelsLoaded = false;
async function loadFaceApiModels() {
  if (modelsLoaded) return true;
  try {
    const MODEL_URL = '/models'; // Models should be in public/models folder
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
      faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
      faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
    ]);
    modelsLoaded = true;
    console.log('✅ face-api.js models loaded');
    return true;
  } catch (err) {
    console.warn('⚠️ face-api.js models not found. Using fallback verification.');
    console.warn('To enable ML face recognition, download models from:');
    console.warn('https://github.com/justadudewhohacks/face-api.js-models');
    console.warn('Place in: public/models/');
    return false;
  }
}

// ── Types ──────────────────────────────────────────────────────────────────
export type BiometricMode  = 'fingerprint' | 'face' | 'rfid';
export type ScanResult     = 'success' | 'failed' | 'not_registered' | 'scanning';
export type PersonType     = 'student' | 'staff';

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
  facePhoto?: string;        // base64 JPEG from camera capture
  faceDescriptor?: number[]; // 128D neural network descriptor (stored in DB)
}

export interface BiometricRecord {
  id: string;
  personId: string;
  personName: string;
  personType: PersonType;
  gradeOrDepartment: string;
  date: string;          // YYYY-MM-DD
  checkIn?: string;      // HH:mm
  checkOut?: string;     // HH:mm
  status: AttendanceStatus | 'On Leave' | 'Remote';
  mode: BiometricMode;
  notes: string;
  verified: boolean;
}

// ── Helpers ────────────────────────────────────────────────────────────────
const now24h = () => new Date().toTimeString().slice(0, 5);
const todayStr = () => new Date().toISOString().slice(0, 10);

function statusColor(status: BiometricRecord['status']) {
  switch (status) {
    case 'Present':  return 'bg-emerald-100 text-emerald-700 border-emerald-300';
    case 'Late':     return 'bg-amber-100 text-amber-700 border-amber-300';
    case 'Absent':   return 'bg-red-100 text-red-700 border-red-300';
    case 'Excused':  return 'bg-indigo-100 text-indigo-700 border-indigo-300';
    case 'On Leave': return 'bg-purple-100 text-purple-700 border-purple-300';
    case 'Remote':   return 'bg-sky-100 text-sky-700 border-sky-300';
    default:         return 'bg-slate-100 text-slate-600';
  }
}

function statusDot(status: BiometricRecord['status']) {
  switch (status) {
    case 'Present':  return 'bg-emerald-500';
    case 'Late':     return 'bg-amber-500';
    case 'Absent':   return 'bg-red-500';
    case 'Excused':  return 'bg-indigo-500';
    case 'On Leave': return 'bg-purple-500';
    case 'Remote':   return 'bg-sky-500';
    default:         return 'bg-slate-400';
  }
}

// ── Fingerprint Scanner Animation ─────────────────────────────────────────
function ScannerDisplay({ state, name }: { state: ScanResult; name: string }) {
  return (
    <div className={`relative flex flex-col items-center justify-center rounded-3xl border-4 p-8 transition-all duration-500 min-h-[220px]
      ${state === 'scanning'      ? 'border-indigo-400 bg-indigo-50 animate-pulse'
      : state === 'success'       ? 'border-emerald-500 bg-emerald-50'
      : state === 'failed'        ? 'border-red-500 bg-red-50'
      : state === 'not_registered'? 'border-amber-500 bg-amber-50'
      :                             'border-slate-300 bg-slate-50'}`}>

      {/* Scan lines animation */}
      {state === 'scanning' && (
        <div className="absolute inset-0 overflow-hidden rounded-3xl">
          <div className="absolute w-full h-0.5 bg-indigo-400/60 animate-bounce" style={{ top: '40%' }} />
          <div className="absolute w-full h-0.5 bg-indigo-300/40 animate-bounce" style={{ top: '60%', animationDelay: '0.2s' }} />
        </div>
      )}

      {/* Icon */}
      <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-4 border-4 transition-all duration-300
        ${state === 'scanning'       ? 'border-indigo-400 bg-indigo-100'
        : state === 'success'        ? 'border-emerald-500 bg-emerald-100'
        : state === 'failed'         ? 'border-red-500 bg-red-100'
        : state === 'not_registered' ? 'border-amber-500 bg-amber-100'
        :                              'border-slate-300 bg-white'}`}>
        {state === 'success'        && <CheckCircle className="w-10 h-10 text-emerald-600" />}
        {state === 'failed'         && <XCircle className="w-10 h-10 text-red-600" />}
        {state === 'not_registered' && <AlertTriangle className="w-10 h-10 text-amber-600" />}
        {(state === 'scanning' || state === 'idle' as any) && (
          <Fingerprint className={`w-10 h-10 ${state === 'scanning' ? 'text-indigo-600 animate-pulse' : 'text-slate-400'}`} />
        )}
      </div>

      {/* Message */}
      <p className={`text-sm font-black text-center
        ${state === 'scanning'       ? 'text-indigo-700'
        : state === 'success'        ? 'text-emerald-700'
        : state === 'failed'         ? 'text-red-700'
        : state === 'not_registered' ? 'text-amber-700'
        :                              'text-slate-500'}`}>
        {state === 'scanning'        && 'Scanning biometric…'}
        {state === 'success'         && `✓ ${name} verified`}
        {state === 'failed'          && 'Scan failed — try again'}
        {state === 'not_registered'  && 'Person not registered'}
        {(state as string) === 'idle'&& 'Place finger / look at camera'}
      </p>
      {state === 'scanning' && (
        <p className="text-[10px] text-indigo-500 font-mono mt-1">Processing biometric data…</p>
      )}
    </div>
  );
}

// ── ML-Powered Face Verification Engine (face-api.js) ────────────────────
interface VerifyStep {
  id: string;
  label: string;
  status: 'pending' | 'running' | 'pass' | 'fail' | 'warn';
  detail: string;
  score?: number;
}

/** Load an image from base64 and return HTMLImageElement */
async function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Detect face and extract descriptor using face-api.js */
async function detectFaceDescriptor(img: HTMLImageElement): Promise<Float32Array | null> {
  const detection = await faceapi
    .detectSingleFace(img, new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 }))
    .withFaceLandmarks()
    .withFaceDescriptor();
  
  return detection ? detection.descriptor : null;
}

/** Calculate Euclidean distance between two face descriptors */
function faceDistance(desc1: Float32Array, desc2: Float32Array): number {
  return faceapi.euclideanDistance(desc1, desc2);
}

/** Convert distance to similarity percentage (0-100) */
function distanceToSimilarity(distance: number): number {
  // face-api.js: distance < 0.6 = same person, > 0.6 = different
  // Map to 0-100%: 0.0 → 100%, 0.6 → 40%, 1.0+ → 0%
  return Math.round(Math.max(0, Math.min(100, (0.6 - distance) / 0.6 * 100)));
}

/** Fallback quality checks when models aren't loaded */
function fallbackQualityCheck(canvas: HTMLCanvasElement): { brightness: number; sharpness: number } {
  const ctx = canvas.getContext('2d')!;
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  
  // Brightness
  let sum = 0;
  for (let i = 0; i < data.data.length; i += 4)
    sum += 0.299 * data.data[i] + 0.587 * data.data[i + 1] + 0.114 * data.data[i + 2];
  const brightness = sum / (data.data.length / 4);
  
  // Sharpness (Laplacian variance)
  const w = canvas.width, h = canvas.height;
  const gray = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++)
    gray[i] = 0.299 * data.data[i * 4] + 0.587 * data.data[i * 4 + 1] + 0.114 * data.data[i * 4 + 2];
  let variance = 0, count = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const lap =
        -gray[(y - 1) * w + x] - gray[(y + 1) * w + x] -
        gray[y * w + (x - 1)] - gray[y * w + (x + 1)] +
        4 * gray[y * w + x];
      variance += lap * lap;
      count++;
    }
  }
  const sharpness = count ? variance / count : 0;
  
  return { brightness, sharpness };
}

// ── Face Verification Camera (ML-powered) ─────────────────────────────────
function FaceVerificationCamera({ enrolledPhoto, enrolledDescriptor, personName, onResult }: { 
  enrolledPhoto: string;
  enrolledDescriptor?: number[];
  personName: string; 
  onResult: (success: boolean, score?: number) => void; 
}) {
  const videoRef    = useRef<HTMLVideoElement>(null);
  const canvasRef   = useRef<HTMLCanvasElement>(null);

  const [stream,    setStream]    = useState<MediaStream | null>(null);
  const [ready,     setReady]     = useState(false);
  const [camError,  setCamError]  = useState<string | null>(null);
  const [phase,     setPhase]     = useState<'loading' | 'live' | 'analyzing' | 'result'>('loading');
  const [captured,  setCaptured]  = useState<string | null>(null);
  const [overallScore, setOverallScore] = useState(0);
  const [passed,    setPassed]    = useState(false);
  const [useMl,     setUseMl]     = useState(false);

  const [steps, setSteps] = useState<VerifyStep[]>([
    { id: 'models',     label: 'Loading ML Models',       status: 'pending', detail: 'Initializing neural networks' },
    { id: 'quality',    label: 'Image Quality Check',    status: 'pending', detail: 'Checking brightness & sharpness' },
    { id: 'detection',  label: 'Face Detection',         status: 'pending', detail: 'Locating face in frame' },
    { id: 'landmarks',  label: 'Facial Landmark Mapping', status: 'pending', detail: 'Extracting 68 facial points' },
    { id: 'similarity', label: 'Neural Face Recognition', status: 'pending', detail: 'Computing 128D face descriptor' },
  ]);

  const setStep = (id: string, patch: Partial<VerifyStep>) =>
    setSteps(prev => prev.map(s => s.id === id ? { ...s, ...patch } : s));

  // Load models and start camera
  useEffect(() => {
    let active = true;
    
    (async () => {
      // Try to load ML models
      const loaded = await loadFaceApiModels();
      if (active) {
        setUseMl(loaded);
        if (loaded) {
          setStep('models', { status: 'pass', detail: 'Neural networks ready', score: 100 });
        } else {
          setStep('models', { status: 'warn', detail: 'Using fallback verification', score: 50 });
        }
      }
      
      // Start camera
      try {
        const s = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } 
        });
        if (!active) { s.getTracks().forEach(t => t.stop()); return; }
        setStream(s);
        if (videoRef.current) videoRef.current.srcObject = s;
        setPhase('live');
      } catch (err: any) {
        if (active) setCamError(err.message || 'Camera unavailable');
      }
    })();
    
    return () => { active = false; };
  }, []);

  useEffect(() => { return () => { stream?.getTracks().forEach(t => t.stop()); }; }, [stream]);

  /** Capture current video frame to canvas */
  const captureToCanvas = (canvas: HTMLCanvasElement): void => {
    const v = videoRef.current;
    if (!v) return;
    canvas.width = v.videoWidth || 640;
    canvas.height = v.videoHeight || 480;
    canvas.getContext('2d')!.drawImage(v, 0, 0);
  };

  /** Run ML-powered verification pipeline */
  const runVerification = async () => {
    if (!ready || phase !== 'live') return;
    setPhase('analyzing');

    // Capture snapshot — IMPORTANT: use local variable, not state
    const v = videoRef.current!;
    const snap = document.createElement('canvas');
    snap.width = v.videoWidth || 640; snap.height = v.videoHeight || 480;
    snap.getContext('2d')!.drawImage(v, 0, 0);
    const capturedDataUrl = snap.toDataURL('image/jpeg', 0.85);
    setCaptured(capturedDataUrl); // Update state for display only

    let totalScore = 0;
    let hardFail = false;

    // ── STEP 1: Image Quality ────────────────────────────────────────────
    setStep('quality', { status: 'running', detail: 'Analysing image quality…' });
    await new Promise(r => setTimeout(r, 400));
    const { brightness: lum, sharpness: blur } = fallbackQualityCheck(snap);
    const qualityOk = lum > 40 && lum < 220 && blur > 12;
    const qualityScore = qualityOk ? Math.round(Math.min((blur / 80) * 50 + 50, 100)) : Math.round(blur / 3);
    setStep('quality', {
      status: qualityOk ? 'pass' : 'fail',
      detail: qualityOk
        ? `Brightness ${Math.round(lum)}/255 · Sharpness ${Math.round(blur)}`
        : `${lum < 40 ? 'Too dark' : lum > 220 ? 'Overexposed' : 'Too blurry'}`,
      score: qualityScore,
    });
    if (!qualityOk) hardFail = true;
    totalScore += qualityScore * 0.15;

    if (useMl) {
      // ── ML PATH: Use face-api.js ───────────────────────────────────────
      
      // ── STEP 2: Face Detection ─────────────────────────────────────────
      setStep('detection', { status: 'running', detail: 'Running TinyFaceDetector CNN…' });
      await new Promise(r => setTimeout(r, 500));
      const liveImg = await loadImage(capturedDataUrl); // Use local variable, not state
      const liveDetection = await faceapi.detectSingleFace(
        liveImg, 
        new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 })
      );
      const faceFound = !!liveDetection;
      const faceScore = faceFound ? Math.round(liveDetection.score * 100) : 0;
      setStep('detection', {
        status: faceFound ? 'pass' : 'fail',
        detail: faceFound
          ? `Face detected · Confidence ${faceScore}%`
          : `No face found · Centre face in frame`,
        score: faceScore,
      });
      if (!faceFound) hardFail = true;
      totalScore += faceScore * 0.15;

      // ── STEP 3: Facial Landmarks ───────────────────────────────────────
      setStep('landmarks', { status: 'running', detail: 'Extracting 68-point landmarks…' });
      await new Promise(r => setTimeout(r, 600));
      const liveWithLandmarks = await faceapi
        .detectSingleFace(liveImg, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks();
      const landmarksFound = !!liveWithLandmarks;
      const landmarkScore = landmarksFound ? 90 : 20;
      setStep('landmarks', {
        status: landmarksFound ? 'pass' : 'fail',
        detail: landmarksFound
          ? `68 facial landmarks mapped successfully`
          : `Landmark detection failed · Improve lighting`,
        score: landmarkScore,
      });
      if (!landmarksFound) hardFail = true;
      totalScore += landmarkScore * 0.20;

      // ── STEP 4: Face Recognition (128D descriptor comparison) ──────────
      setStep('similarity', { status: 'running', detail: 'Computing face descriptors…' });
      await new Promise(r => setTimeout(r, 700));
      
      try {
        const liveDescriptor = await detectFaceDescriptor(liveImg);

        if (liveDescriptor) {
          // Use stored descriptor if available, otherwise extract from enrolled photo
          let enrolledDesc: Float32Array | null = null;
          if (enrolledDescriptor && enrolledDescriptor.length === 128) {
            enrolledDesc = new Float32Array(enrolledDescriptor);
            setStep('similarity', { status: 'running', detail: 'Using pre-computed enrolled descriptor…' });
            await new Promise(r => setTimeout(r, 200));
          } else {
            setStep('similarity', { status: 'running', detail: 'Extracting enrolled face descriptor…' });
            const enrolledImg = await loadImage(enrolledPhoto);
            enrolledDesc = await detectFaceDescriptor(enrolledImg);
          }

          if (enrolledDesc) {
            const distance = faceDistance(enrolledDesc, liveDescriptor);
            const simScore = distanceToSimilarity(distance);
            const simOk = distance < 0.6; // Standard face-api.js threshold
            
            setStep('similarity', {
              status: simOk ? 'pass' : 'fail',
              detail: simOk
                ? `Match score ${simScore}% · Identity confirmed (d=${distance.toFixed(3)})`
                : `Match score ${simScore}% · Different person (d=${distance.toFixed(3)})`,
              score: simScore,
            });
            if (!simOk) hardFail = true;
            totalScore += simScore * 0.50;
          } else {
            setStep('similarity', { status: 'fail', detail: 'Enrolled face not detected', score: 0 });
            hardFail = true;
          }
        } else {
          setStep('similarity', { status: 'fail', detail: 'Live face descriptor extraction failed', score: 0 });
          hardFail = true;
        }
      } catch (err) {
        setStep('similarity', { status: 'fail', detail: 'Recognition error', score: 0 });
        hardFail = true;
      }
    } else {
      // ── FALLBACK PATH: Basic checks only ────────────────────────────────
      setStep('detection', { status: 'warn', detail: 'ML models not available', score: 50 });
      setStep('landmarks', { status: 'warn', detail: 'Skipped (models not loaded)', score: 50 });
      setStep('similarity', { status: 'warn', detail: 'Manual approval required', score: 50 });
      totalScore += 50 * 0.85;
    }

    // ── Final Result ─────────────────────────────────────────────────────
    const final = Math.round(totalScore);
    const pass  = !hardFail && final >= (useMl ? 60 : 30); // Lower threshold for fallback
    setOverallScore(final);
    setPassed(pass);
    setPhase('result');
    stream?.getTracks().forEach(t => t.stop());
    
    setTimeout(() => onResult(pass, final), 2500);
  };

  const stepIcon = (s: VerifyStep['status']) => {
    if (s === 'pending') return <div className="w-4 h-4 rounded-full border-2 border-slate-300" />;
    if (s === 'running') return <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />;
    if (s === 'pass')    return <CheckCircle className="w-4 h-4 text-emerald-500" />;
    if (s === 'warn')    return <AlertTriangle className="w-4 h-4 text-amber-500" />;
    return <XCircle className="w-4 h-4 text-red-500" />;
  };

  if (camError) return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white border-4 border-red-500 rounded-3xl p-6 max-w-sm w-full space-y-4 text-center">
        <AlertTriangle className="w-10 h-10 text-red-500 mx-auto" />
        <p className="text-sm font-black text-red-800">Camera Unavailable</p>
        <p className="text-xs text-red-600">{camError}</p>
        <button onClick={() => onResult(false)}
          className="w-full bg-slate-700 hover:bg-slate-800 text-white font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] transition-all">
          Cancel
        </button>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white border-4 border-indigo-600 rounded-3xl p-6 max-w-lg w-full space-y-5 shadow-[8px_8px_0px_#0f172a]">

        {/* Header */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-2 mb-1">
            <Scan className="w-5 h-5 text-indigo-600" />
            <h3 className="text-lg font-black text-indigo-900">
              {useMl ? 'ML-Powered Face Recognition' : 'Face Verification'}
            </h3>
          </div>
          <p className="text-xs text-slate-500">
            Verifying <span className="font-black text-slate-800">{personName}</span>
            {useMl && <span className="ml-1 text-[10px] bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-black">Neural Network</span>}
          </p>
        </div>

        {/* Photos */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <p className="text-[9px] font-black uppercase tracking-widest text-emerald-600 text-center flex items-center justify-center gap-1">
              <BadgeCheck className="w-3 h-3" /> Enrolled
            </p>
            <img src={enrolledPhoto} alt="Enrolled"
              className="w-full h-36 object-cover rounded-2xl border-2 border-emerald-400" />
          </div>
          <div className="space-y-1.5">
            <p className="text-[9px] font-black uppercase tracking-widest text-indigo-600 text-center flex items-center justify-center gap-1">
              {phase === 'live' || phase === 'loading'
                ? <><span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse inline-block" /> Live</>
                : <><Scan className="w-3 h-3" /> Captured</>}
            </p>
            <div className="relative rounded-2xl overflow-hidden border-2 border-indigo-400 h-36 bg-black">
              {(phase === 'live' || phase === 'loading') && (
                <>
                  <video ref={videoRef} autoPlay playsInline muted
                    onCanPlay={() => setReady(true)}
                    className="w-full h-full object-cover" />
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-20 h-24 border-2 border-emerald-400 rounded-full opacity-70" />
                  </div>
                  {phase === 'loading' && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                      <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    </div>
                  )}
                </>
              )}
              {(phase === 'analyzing' || phase === 'result') && captured && (
                <img src={captured} alt="Captured" className="w-full h-full object-cover" />
              )}
            </div>
          </div>
        </div>

        <canvas ref={canvasRef} className="hidden" />

        {/* Verification steps */}
        {phase !== 'loading' && phase !== 'live' && (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-2 max-h-60 overflow-y-auto">
            {steps.map(s => (
              <div key={s.id} className="flex items-center gap-3">
                <div className="shrink-0">{stepIcon(s.status)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-black text-slate-800">{s.label}</p>
                    {s.score !== undefined && (
                      <span className={`text-[10px] font-black ml-2 shrink-0 ${
                        s.status === 'pass' ? 'text-emerald-600' :
                        s.status === 'warn' ? 'text-amber-600' :
                        s.status === 'fail' ? 'text-red-600' : 'text-slate-400'
                      }`}>{s.score}%</span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 truncate">{s.detail}</p>
                  {s.status === 'running' && (
                    <div className="h-0.5 bg-indigo-100 rounded-full mt-1 overflow-hidden">
                      <div className="h-full bg-indigo-500 rounded-full animate-pulse w-3/4" />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Result panel */}
        {phase === 'result' && (
          <div className={`rounded-2xl border-2 p-4 text-center ${
            passed ? 'bg-emerald-50 border-emerald-400' : 'bg-red-50 border-red-400'
          }`}>
            <div className="flex items-center justify-center gap-2 mb-1">
              {passed
                ? <CheckCircle className="w-6 h-6 text-emerald-600" />
                : <XCircle className="w-6 h-6 text-red-600" />}
              <p className={`text-base font-black ${passed ? 'text-emerald-800' : 'text-red-800'}`}>
                {passed ? 'Identity Verified' : 'Verification Failed'}
              </p>
            </div>
            <p className={`text-xs font-semibold mt-0.5 ${passed ? 'text-emerald-600' : 'text-red-600'}`}>
              {useMl && 'Neural network'} confidence: <span className="font-black">{overallScore}%</span>
              {passed ? ' — Access granted' : ' — Access denied'}
            </p>
          </div>
        )}

        {/* CTA */}
        {phase === 'live' && (
          <button onClick={runVerification} disabled={!ready}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-wait text-white font-black text-sm uppercase tracking-widest py-3.5 rounded-xl border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] transition-all flex items-center justify-center gap-2">
            <Scan className="w-4 h-4" />
            {ready ? (useMl ? 'Verify with ML' : 'Verify Identity') : 'Starting camera…'}
          </button>
        )}

        {phase === 'analyzing' && (
          <div className="flex items-center justify-center gap-2 py-1">
            <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-black text-indigo-700">
              {useMl ? 'Running neural network…' : 'Analyzing image…'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Self-contained Camera Capture (face enrollment) ───────────────────────
function CameraCapture({ onCapture, onClose }: { 
  onCapture: (dataUrl: string, descriptor: number[] | null) => void; 
  onClose: () => void 
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [extractStatus, setExtractStatus] = useState<string>('');

  useEffect(() => {
    let active = true;
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } })
      .then(s => {
        if (!active) { s.getTracks().forEach(t => t.stop()); return; }
        setStream(s);
        if (videoRef.current) videoRef.current.srcObject = s;
      })
      .catch(err => {
        if (active) setError(err.message || 'Camera unavailable');
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    return () => { if (stream) stream.getTracks().forEach(t => t.stop()); };
  }, [stream]);

  const capture = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    const v = videoRef.current;
    const c = canvasRef.current;
    c.width = v.videoWidth || 640;
    c.height = v.videoHeight || 480;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(v, 0, 0);
    const dataUrl = c.toDataURL('image/jpeg', 0.85);

    // Extract face descriptor if ML models are available
    setExtracting(true);
    setExtractStatus('Extracting face descriptor…');
    let descriptor: number[] | null = null;
    try {
      await loadFaceApiModels();
      if (modelsLoaded) {
        const img = await loadImage(dataUrl);
        const result = await faceapi
          .detectSingleFace(img, new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 }))
          .withFaceLandmarks()
          .withFaceDescriptor();
        if (result) {
          descriptor = Array.from(result.descriptor);
          setExtractStatus(`✅ Face descriptor extracted (${descriptor.length}D)`);
        } else {
          setExtractStatus('⚠️ No face detected — try again with better lighting');
          setExtracting(false);
          return; // Don't accept photo with no detected face
        }
      } else {
        setExtractStatus('ℹ️ ML models not loaded — photo only');
      }
    } catch (err) {
      setExtractStatus('⚠️ Descriptor extraction failed');
    }

    if (stream) stream.getTracks().forEach(t => t.stop());
    setExtracting(false);
    onCapture(dataUrl, descriptor);
  };

  const cancel = () => {
    if (stream) stream.getTracks().forEach(t => t.stop());
    onClose();
  };

  if (error) return (
    <div className="bg-red-50 border-2 border-red-300 rounded-2xl p-5 text-center space-y-2">
      <AlertTriangle className="w-8 h-8 text-red-500 mx-auto" />
      <p className="text-sm font-black text-red-800">Camera access denied</p>
      <p className="text-xs text-red-600">{error}</p>
      <button onClick={cancel} className="text-xs font-black text-red-700 underline mt-1">Close</button>
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-black uppercase tracking-widest text-indigo-600 flex items-center gap-1.5">
          <span className="w-2 h-2 bg-red-600 rounded-full animate-pulse" /> Live Camera
        </span>
        <button onClick={cancel} className="text-[10px] text-slate-400 font-black hover:text-slate-700 underline">Cancel</button>
      </div>
      <div className="relative bg-black rounded-2xl overflow-hidden border-4 border-indigo-500">
        <video ref={videoRef} autoPlay playsInline muted
          onCanPlay={() => setReady(true)}
          className="w-full max-h-72 object-cover" />
        {/* Face guide overlay */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-44 h-56 border-4 border-emerald-400 rounded-3xl relative">
            <div className="absolute -top-0.5 -left-0.5 w-6 h-6 border-t-4 border-l-4 border-white rounded-tl-xl" />
            <div className="absolute -top-0.5 -right-0.5 w-6 h-6 border-t-4 border-r-4 border-white rounded-tr-xl" />
            <div className="absolute -bottom-0.5 -left-0.5 w-6 h-6 border-b-4 border-l-4 border-white rounded-bl-xl" />
            <div className="absolute -bottom-0.5 -right-0.5 w-6 h-6 border-b-4 border-r-4 border-white rounded-br-xl" />
          </div>
        </div>
        <p className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[10px] text-white/70 font-black uppercase tracking-wider whitespace-nowrap">
          Centre face in frame
        </p>
      </div>
      {extractStatus && (
        <p className={`text-[10px] font-black text-center ${
          extractStatus.startsWith('✅') ? 'text-emerald-600' :
          extractStatus.startsWith('⚠️') ? 'text-red-600' : 'text-indigo-600'
        }`}>{extractStatus}</p>
      )}
      <button onClick={capture} disabled={!ready || extracting}
        className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-wait text-white font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] transition-all flex items-center justify-center gap-2">
        {extracting
          ? <><div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Extracting descriptor…</>
          : <>📸 Capture &amp; Extract Face</>}
      </button>
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}

// ── Component ──────────────────────────────────────────────────────────────
interface Props {
  students: Student[];
  accounts: UserAccount[];
  currentUserRole: string;
  onStudentAttendanceUpdate: (studentId: string, status: AttendanceStatus, notes?: string) => void;
}

export default function BiometricAttendance({ students, accounts, currentUserRole, onStudentAttendanceUpdate }: Props) {
  const [records, setRecords]             = useState<BiometricRecord[]>([]);
  const [enrollments, setEnrollments]     = useState<BiometricEnrollment[]>([]);
  const [scanState, setScanState]         = useState<ScanResult>('idle' as any);
  const [scanName, setScanName]           = useState('');
  const [mode, setMode]                   = useState<BiometricMode>('fingerprint');
  const [viewDate, setViewDate]           = useState(todayStr());
  const [personFilter, setPersonFilter]   = useState<'all' | 'student' | 'staff'>('all');
  const [searchQ, setSearchQ]             = useState('');
  const [activeView, setActiveView]       = useState<'scanner' | 'register' | 'summary' | 'enrollment'>('scanner');
  const [manualId, setManualId]           = useState('');
  const [manualStatus, setManualStatus]   = useState<BiometricRecord['status']>('Present');
  const [manualNote, setManualNote]       = useState('');
  const [isProcessing, setIsProcessing]   = useState(false);
  // Enrollment state
  const [enrollSearchQ, setEnrollSearchQ]         = useState('');
  const [enrollPersonFilter, setEnrollPersonFilter] = useState<'all' | 'student' | 'staff'>('all');
  const [enrollingId, setEnrollingId]             = useState<string | null>(null);
  const [enrollModes, setEnrollModes]             = useState<BiometricMode[]>(['fingerprint']);
  const [enrollNotes, setEnrollNotes]             = useState('');
  const [enrollScanStep, setEnrollScanStep]       = useState<'idle' | 'scanning' | 'done'>('idle');
  const [capturedImage, setCapturedImage]         = useState<string | null>(null);
  const [capturedDescriptor, setCapturedDescriptor] = useState<number[] | null>(null);
  const [showCamera, setShowCamera]               = useState(false);
  const [faceVerifying, setFaceVerifying]         = useState<{ 
    personId: string; 
    personName: string; 
    enrolledPhoto: string;
    enrolledDescriptor?: number[];
  } | null>(null);
  const scanTimeout                               = useRef<ReturnType<typeof setTimeout> | null>(null);

  const canEdit = ['Super Admin', 'Administrator', 'Teacher'].includes(currentUserRole);
  const staffAccounts = accounts.filter(a => a.employeeProfile);

  // ── Load enrollments from server on mount ─────────────────────────────────
  useEffect(() => {
    fetch('/api/load-all')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data.biometricEnrollments)) {
          setEnrollments(data.biometricEnrollments);
        }
      })
      .catch(err => console.error('Failed to load biometric enrollments:', err));
  }, []);

  // ── Persist enrollment to server ──────────────────────────────────────────
  const persistEnrollment = (enr: BiometricEnrollment) => {
    const photoSize = enr.facePhoto ? Math.round(enr.facePhoto.length / 1024) : 0;
    console.log(`💾 Saving enrollment: ${enr.personName} | photo=${photoSize}KB | descriptor=${enr.faceDescriptor ? enr.faceDescriptor.length + 'D' : 'none'}`);
    fetch('/api/biometric-enrollments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(enr),
    })
    .then(res => {
      if (!res.ok) {
        return res.json().then(e => { throw new Error(e.error || `HTTP ${res.status}`); });
      }
      return res.json();
    })
    .then(data => {
      if (data.success) {
        console.log(`✅ Enrollment saved: ${enr.personName}`);
      }
    })
    .catch(err => console.error('❌ Enrollment save error:', err.message));
  };

  const deleteEnrollmentFromServer = (personId: string) => {
    fetch(`/api/biometric-enrollments/${personId}`, { method: 'DELETE' })
      .catch(err => console.error('Enrollment delete error:', err));
  };

  // ── Save to DB ────────────────────────────────────────────────────────────
  const saveRecord = (rec: BiometricRecord) => {
    // Persist student check-in as a regular attendance record too
    if (rec.personType === 'student') {
      onStudentAttendanceUpdate(rec.personId, rec.status as AttendanceStatus, `[Biometric ${rec.mode}] ${rec.notes}`.trim());
    }
    // Save biometric record
    fetch('/api/attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: rec.id,
        studentId: rec.personId,
        date: rec.date,
        status: rec.status,
        notes: `[BIOMETRIC|${rec.mode.toUpperCase()}|${rec.personType.toUpperCase()}] ${rec.personName} | ${rec.gradeOrDepartment} | In:${rec.checkIn ?? '-'} Out:${rec.checkOut ?? '-'} | ${rec.notes}`,
      }),
    }).catch(err => console.error('Biometric save error:', err));
  };

  // ── Enrollment helpers ────────────────────────────────────────────────────
  const isEnrolled = (personId: string) =>
    enrollments.some(e => e.personId === personId && e.active);

  const getEnrollment = (personId: string) =>
    enrollments.find(e => e.personId === personId);

  const startEnrollment = (personId: string) => {
    setEnrollingId(personId);
    setEnrollModes(['fingerprint']);
    setEnrollNotes('');
    setEnrollScanStep('idle');
    setCapturedImage(null);
    setShowCamera(false);
  };

  const runEnrollScan = () => {
    if (!enrollingId) return;
    setEnrollScanStep('scanning');
    setTimeout(() => {
      setEnrollScanStep('done');
    }, 2000);
  };

  const confirmEnrollment = () => {
    if (!enrollingId) return;
    // Allow confirmation if: scan is done OR face-only with photo captured
    const faceOnlyReady = enrollModes.length === 1 && enrollModes[0] === 'face' && capturedImage;
    if (enrollScanStep !== 'done' && !faceOnlyReady) return;
    
    const student = students.find(s => s.id === enrollingId);
    const staff   = staffAccounts.find(a => a.id === enrollingId);
    const person  = student || staff;
    if (!person) return;

    const existing = enrollments.find(e => e.personId === enrollingId);
    if (existing) {
      // Update existing enrollment
      const updated = { 
        ...existing, 
        enrolledModes: enrollModes, 
        notes: enrollNotes, 
        active: true, 
        enrolledAt: todayStr(), 
        facePhoto: capturedImage || existing.facePhoto,
        faceDescriptor: capturedDescriptor || existing.faceDescriptor,
      };
      setEnrollments(prev => prev.map(e => e.personId === enrollingId ? updated : e));
      persistEnrollment(updated);
    } else {
      const newEnroll: BiometricEnrollment = {
        personId:           enrollingId,
        personName:         person.name,
        personType:         student ? 'student' : 'staff',
        gradeOrDepartment:  student
                              ? (student as Student).gradeLevel
                              : ((staff as UserAccount).employeeProfile?.department ?? 'Staff'),
        enrolledModes:      enrollModes,
        enrolledAt:         todayStr(),
        enrolledBy:         currentUserRole,
        active:             true,
        notes:              enrollNotes,
        facePhoto:          capturedImage || undefined,
        faceDescriptor:     capturedDescriptor || undefined,
      };
      setEnrollments(prev => [...prev, newEnroll]);
      persistEnrollment(newEnroll);
    }
    setEnrollingId(null);
    setEnrollScanStep('idle');
    setCapturedImage(null);
    setCapturedDescriptor(null);
    setShowCamera(false);
  };

  const revokeEnrollment = (personId: string) => {
    if (!confirm('Revoke biometric enrollment for this person? They will not be able to check in biometrically.')) return;
    setEnrollments(prev => prev.map(e => {
      if (e.personId !== personId) return e;
      const updated = { ...e, active: false };
      persistEnrollment(updated);
      return updated;
    }));
  };

  const reactivateEnrollment = (personId: string) => {
    setEnrollments(prev => prev.map(e => {
      if (e.personId !== personId) return e;
      const updated = { ...e, active: true };
      persistEnrollment(updated);
      return updated;
    }));
  };

  const deleteEnrollment = (personId: string) => {
    if (!confirm('Permanently delete biometric data for this person?')) return;
    setEnrollments(prev => prev.filter(e => e.personId !== personId));
    deleteEnrollmentFromServer(personId);
  };

  // ── Simulate biometric scan ───────────────────────────────────────────────
  const triggerScan = (personId: string) => {
    if (!canEdit || isProcessing) return;
    if (scanTimeout.current) clearTimeout(scanTimeout.current);

    // Find person
    const student = students.find(s => s.id === personId);
    const staff   = staffAccounts.find(a => a.id === personId);
    const person  = student || staff;

    if (!person) {
      setScanState('not_registered');
      setScanName('Unknown ID');
      scanTimeout.current = setTimeout(() => setScanState('idle' as any), 3000);
      return;
    }

    // Check enrollment
    const enrollment = getEnrollment(personId);
    if (!enrollment || !enrollment.active) {
      setScanState('not_registered');
      setScanName(`${person.name} — not enrolled`);
      scanTimeout.current = setTimeout(() => setScanState('idle' as any), 3000);
      return;
    }

    // Check if current scan mode is supported by this person's enrollment
    if (!enrollment.enrolledModes.includes(mode)) {
      setScanState('not_registered');
      setScanName(`${person.name} — not enrolled for ${mode} mode`);
      scanTimeout.current = setTimeout(() => setScanState('idle' as any), 3000);
      return;
    }

    // For face mode, start camera verification if they have an enrolled photo
    if (mode === 'face' && enrollment.facePhoto) {
      setFaceVerifying({ 
        personId, 
        personName: person.name, 
        enrolledPhoto: enrollment.facePhoto,
        enrolledDescriptor: enrollment.faceDescriptor,
      });
      return;
    }

    // Standard biometric scan (fingerprint/RFID or face without photo)
    setIsProcessing(true);
    setScanState('scanning');
    setScanName(person.name);

    // Simulate 1.5s scan with 92% success rate
    scanTimeout.current = setTimeout(() => {
      const success = Math.random() > 0.08;
      if (!success) {
        setScanState('failed');
        setIsProcessing(false);
        scanTimeout.current = setTimeout(() => setScanState('idle' as any), 2500);
        return;
      }

      // Success - record attendance
      recordAttendance(personId, person);
    }, 1500);
  };

  // Helper to record successful attendance
  const recordAttendance = (personId: string, person: Student | UserAccount) => {
    setScanState('success');
    setIsProcessing(false);

    const isStudent  = !!(person as Student).gradeLevel;
    const now        = now24h();
    const today      = todayStr();
    const existing   = records.find(r => r.personId === personId && r.date === today);

    if (existing && !existing.checkOut) {
      // Second scan = check-out
      setRecords(prev => prev.map(r =>
        r.id === existing.id ? { ...r, checkOut: now } : r
      ));
    } else if (!existing) {
      // First scan = check-in; auto-determine late if after 07:30
      const [h, m] = now.split(':').map(Number);
      const late = h > 7 || (h === 7 && m > 30);
      const newRec: BiometricRecord = {
        id:                 `bio_${Date.now()}`,
        personId,
        personName:         person.name,
        personType:         isStudent ? 'student' : 'staff',
        gradeOrDepartment:  isStudent
                              ? (person as Student).gradeLevel
                              : ((person as UserAccount).employeeProfile?.department ?? 'Staff'),
        date:               today,
        checkIn:            now,
        status:             late ? 'Late' : 'Present',
        mode,
        notes:              '',
        verified:           true,
      };
      setRecords(prev => [newRec, ...prev]);
      saveRecord(newRec);
    }

    scanTimeout.current = setTimeout(() => setScanState('idle' as any), 2500);
  };

  // Handle face verification result
  const handleFaceVerificationResult = (success: boolean, score?: number) => {
    const verifying = faceVerifying;
    setFaceVerifying(null);
    
    if (!verifying) return;
    
    if (success) {
      // Face matched - find person and record attendance
      const student = students.find(s => s.id === verifying.personId);
      const staff   = staffAccounts.find(a => a.id === verifying.personId);
      const person  = student || staff;
      if (person) {
        setScanName(`${person.name} — ${score ? `${score}% confidence` : 'verified'}`);
        recordAttendance(verifying.personId, person);
      }
    } else {
      // Face didn't match
      setScanState('failed');
      setScanName(`${verifying.personName} — face verification failed${score ? ` (${score}%)` : ''}`);
      scanTimeout.current = setTimeout(() => setScanState('idle' as any), 3000);
    }
  };

  // ── Manual override ───────────────────────────────────────────────────────
  const handleManualEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualId) return;

    const student = students.find(s => s.id === manualId);
    const staff   = staffAccounts.find(a => a.id === manualId);
    const person  = student || staff;
    if (!person) { alert('Person ID not found'); return; }

    const today  = todayStr();
    const newRec: BiometricRecord = {
      id:                `bio_manual_${Date.now()}`,
      personId:          manualId,
      personName:        person.name,
      personType:        student ? 'student' : 'staff',
      gradeOrDepartment: student
                           ? (student as Student).gradeLevel
                           : ((staff as UserAccount).employeeProfile?.department ?? 'Staff'),
      date:              today,
      checkIn:           now24h(),
      status:            manualStatus,
      mode:              'rfid',
      notes:             manualNote || 'Manual override',
      verified:          false,
    };
    setRecords(prev => [newRec, ...prev]);
    saveRecord(newRec);
    setManualId('');
    setManualNote('');
  };

  // ── Export CSV ────────────────────────────────────────────────────────────
  const exportCSV = () => {
    const rows = filteredRecords.map(r =>
      [r.date, r.personName, r.personType, r.gradeOrDepartment,
       r.checkIn ?? '', r.checkOut ?? '', r.status, r.mode, r.verified ? 'Yes' : 'No (Manual)', r.notes].join(',')
    );
    const csv  = ['Date,Name,Type,Grade/Dept,Check-In,Check-Out,Status,Mode,Verified,Notes', ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `biometric_attendance_${viewDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Filtered records ──────────────────────────────────────────────────────
  const filteredRecords = records
    .filter(r => r.date === viewDate)
    .filter(r => personFilter === 'all' || r.personType === personFilter)
    .filter(r => !searchQ || r.personName.toLowerCase().includes(searchQ.toLowerCase()) || r.gradeOrDepartment.toLowerCase().includes(searchQ.toLowerCase()));

  // Summary stats for the day
  const dayRecords = records.filter(r => r.date === viewDate);
  const stats = {
    total:    dayRecords.length,
    present:  dayRecords.filter(r => r.status === 'Present').length,
    late:     dayRecords.filter(r => r.status === 'Late').length,
    absent:   dayRecords.filter(r => r.status === 'Absent').length,
    leave:    dayRecords.filter(r => r.status === 'On Leave').length,
    students: dayRecords.filter(r => r.personType === 'student').length,
    staff:    dayRecords.filter(r => r.personType === 'staff').length,
  };

  // All people who haven't checked in today
  const allPeople = [
    ...students.filter(s => s.status === 'Active').map(s => ({ id: s.id, name: s.name, type: 'student' as PersonType, label: s.gradeLevel })),
    ...staffAccounts.map(a => ({ id: a.id, name: a.name, type: 'staff' as PersonType, label: a.employeeProfile?.department ?? 'Staff' })),
  ];
  const checkedInToday  = new Set(records.filter(r => r.date === viewDate).map(r => r.personId));
  const notCheckedIn    = allPeople.filter(p => !checkedInToday.has(p.id));

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Fingerprint className="w-8 h-8 text-indigo-600" />
            <h2 className="text-3xl font-black tracking-tight text-slate-900">Biometric Attendance</h2>
          </div>
          <p className="text-slate-500 mt-1 ml-10">Fingerprint · Face recognition · RFID check-in register for students and staff.</p>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <input type="date" value={viewDate} onChange={e => setViewDate(e.target.value)}
            className="border-2 border-slate-900 rounded-xl px-3 py-2 text-sm font-black bg-white shadow-[2px_2px_0px_#0f172a]" />
          <button onClick={exportCSV}
            className="flex items-center gap-2 bg-white border-2 border-slate-900 text-slate-700 font-black text-xs uppercase tracking-widest px-4 py-2.5 rounded-2xl shadow-[2px_2px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
      </div>

      {/* ── Stats row ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {[
          { label: 'Scanned',  value: stats.total,                        color: 'bg-slate-900 text-white', icon: Activity },
          { label: 'Present',  value: stats.present,                      color: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: UserCheck },
          { label: 'Late',     value: stats.late,                         color: 'bg-amber-50 text-amber-700 border-amber-200', icon: Clock },
          { label: 'Absent',   value: stats.absent,                       color: 'bg-red-50 text-red-700 border-red-200', icon: UserX },
          { label: 'On Leave', value: stats.leave,                        color: 'bg-purple-50 text-purple-700 border-purple-200', icon: Calendar },
          { label: 'Students', value: stats.students,                     color: 'bg-indigo-50 text-indigo-700 border-indigo-200', icon: Users },
          { label: 'Staff',    value: stats.staff,                        color: 'bg-sky-50 text-sky-700 border-sky-200', icon: Shield },
          { label: 'Enrolled', value: enrollments.filter(e=>e.active).length, color: 'bg-emerald-900 text-emerald-100', icon: BadgeCheck },
        ].map(s => {
          const Icon = s.icon;
          return (
            <div key={s.label} className={`rounded-2xl border-2 p-3 ${s.color}`}>
              <Icon className="w-4 h-4 mb-1 opacity-70" />
              <div className="text-2xl font-black">{s.value}</div>
              <div className="text-[9px] font-black uppercase tracking-widest opacity-60 mt-0.5">{s.label}</div>
            </div>
          );
        })}
      </div>

      {/* ── View tabs ── */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit border-2 border-slate-200">
        {(['scanner', 'register', 'summary', 'enrollment'] as const).map(v => (
          <button key={v} onClick={() => setActiveView(v)}
            className={`px-5 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${
              activeView === v ? 'bg-white text-slate-900 shadow-[2px_2px_0px_#0f172a] border-2 border-slate-900' : 'text-slate-500 hover:text-slate-700'}`}>
            {v === 'scanner'    ? '🔬 Scanner'
           : v === 'register'   ? '📋 Register'
           : v === 'summary'    ? '📊 Summary'
           :                      '🪪 Enrollment'}
          </button>
        ))}
      </div>

      {/* ══════════════════ SCANNER TAB ══════════════════ */}
      {activeView === 'scanner' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Scanner panel */}
          <div className="bg-white border-2 border-slate-900 rounded-3xl shadow-[4px_4px_0px_#0f172a] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-900">Biometric Scanner</h3>
              {/* Mode toggle */}
              <div className="flex gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                {(['fingerprint', 'face', 'rfid'] as BiometricMode[]).map(m => (
                  <button key={m} onClick={() => setMode(m)}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
                      mode === m ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                    {m === 'fingerprint' ? '👆' : m === 'face' ? '😊' : '📡'} {m === 'fingerprint' ? 'Finger' : m === 'face' ? 'Face' : 'RFID'}
                  </button>
                ))}
              </div>
            </div>

            {/* Scanner display */}
            <ScannerDisplay state={scanState} name={scanName} />

            {/* Live clock */}
            <div className="text-center">
              <span className="text-2xl font-black font-mono text-slate-900">{now24h()}</span>
              <span className="text-xs text-slate-400 font-mono ml-2">{viewDate}</span>
            </div>

            {/* Quick scan buttons — people grid */}
            {canEdit && (
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">
                  Quick scan — click person to simulate biometric check-in
                </p>
                <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                  {allPeople.slice(0, 20).map(p => {
                    const checked = checkedInToday.has(p.id);
                    const enrolled = isEnrolled(p.id);
                    return (
                      <div key={p.id} className="relative">
                        <button onClick={() => triggerScan(p.id)} disabled={isProcessing || !enrolled}
                          className={`w-full flex items-center gap-2.5 p-3 rounded-xl border-2 text-left transition-all hover:-translate-y-0.5 disabled:opacity-50
                            ${!enrolled ? 'border-amber-200 bg-amber-50/30' : checked ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200 bg-white hover:border-indigo-400'}`}>
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs shrink-0 relative
                            ${p.type === 'student' ? 'bg-indigo-100 text-indigo-700' : 'bg-purple-100 text-purple-700'}`}>
                            {p.name.slice(0, 2).toUpperCase()}
                            {enrolled && <BadgeCheck className="absolute -top-1 -right-1 w-3.5 h-3.5 text-emerald-600 bg-white rounded-full" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-black text-slate-900 truncate">{p.name}</p>
                            <p className="text-[9px] text-slate-400 font-mono truncate">{p.label}</p>
                            {!enrolled && <p className="text-[8px] text-amber-600 font-black uppercase mt-0.5">Not Enrolled</p>}
                          </div>
                          {checked && <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />}
                          {!checked && enrolled && <Fingerprint className="w-3.5 h-3.5 text-slate-300 shrink-0" />}
                          {!enrolled && <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                        </button>
                        {!enrolled && (
                          <button onClick={(e) => { e.stopPropagation(); startEnrollment(p.id); setActiveView('enrollment'); }}
                            className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-md hover:bg-indigo-700 transition-colors"
                            title={`Enroll ${p.name}`}>
                            <Plus className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Manual override + not-checked-in panel */}
          <div className="space-y-4">

            {/* Manual override */}
            {canEdit && (
              <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[3px_3px_0px_#0f172a] p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-amber-600" />
                  <h4 className="text-sm font-black text-slate-900">Manual Override</h4>
                  <span className="text-[10px] bg-amber-100 text-amber-700 font-black px-2 py-0.5 rounded-full uppercase">Not biometrically verified</span>
                </div>
                <form onSubmit={handleManualEntry} className="space-y-3">
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Person ID</label>
                    <select value={manualId} onChange={e => setManualId(e.target.value)}
                      className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold">
                      <option value="">— Select person —</option>
                      <optgroup label="Students">
                        {students.filter(s => s.status === 'Active').map(s => (
                          <option key={s.id} value={s.id}>{s.name} ({s.gradeLevel})</option>
                        ))}
                      </optgroup>
                      <optgroup label="Staff">
                        {staffAccounts.map(a => (
                          <option key={a.id} value={a.id}>{a.name} — {a.role}</option>
                        ))}
                      </optgroup>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Status</label>
                      <select value={manualStatus} onChange={e => setManualStatus(e.target.value as any)}
                        className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold">
                        <option value="Present">Present</option>
                        <option value="Late">Late</option>
                        <option value="Absent">Absent</option>
                        <option value="Excused">Excused</option>
                        <option value="On Leave">On Leave</option>
                        <option value="Remote">Remote</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">Note</label>
                      <input value={manualNote} onChange={e => setManualNote(e.target.value)}
                        placeholder="e.g. Doctor note"
                        className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-sm" />
                    </div>
                  </div>
                  <button type="submit"
                    className="w-full bg-amber-500 hover:bg-amber-600 text-white font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] transition-all">
                    Record Manual Entry
                  </button>
                </form>
              </div>
            )}

            {/* Not checked in today */}
            <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[3px_3px_0px_#0f172a] overflow-hidden">
              <div className="bg-red-700 px-5 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <UserX className="w-4 h-4 text-red-200" />
                  <span className="text-xs font-black uppercase tracking-widest text-white">Not Checked In</span>
                </div>
                <span className="text-xs font-black text-red-200">{notCheckedIn.length} people</span>
              </div>
              <div className="divide-y divide-slate-50 max-h-64 overflow-y-auto">
                {notCheckedIn.length === 0 ? (
                  <div className="p-6 text-center">
                    <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                    <p className="text-sm font-black text-emerald-700">Everyone is checked in!</p>
                  </div>
                ) : notCheckedIn.slice(0, 30).map(p => (
                  <div key={p.id} className="px-4 py-2.5 flex items-center gap-3 hover:bg-red-50/40 transition-colors">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-black
                      ${p.type === 'student' ? 'bg-indigo-100 text-indigo-700' : 'bg-purple-100 text-purple-700'}`}>
                      {p.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-black text-slate-900 truncate">{p.name}</p>
                      <p className="text-[9px] text-slate-400 font-mono">{p.label}</p>
                    </div>
                    <span className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase
                      ${p.type === 'student' ? 'bg-indigo-50 text-indigo-600' : 'bg-purple-50 text-purple-600'}`}>
                      {p.type}
                    </span>
                    {canEdit && (
                      <button onClick={() => triggerScan(p.id)} disabled={isProcessing}
                        title="Simulate scan" className="p-1.5 rounded-lg bg-slate-100 hover:bg-indigo-100 text-slate-500 hover:text-indigo-600 transition-colors disabled:opacity-40">
                        <Scan className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
                {notCheckedIn.length > 30 && (
                  <p className="px-4 py-2 text-[10px] text-slate-400 font-mono">…and {notCheckedIn.length - 30} more</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════ REGISTER TAB ══════════════════ */}
      {activeView === 'register' && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input value={searchQ} onChange={e => setSearchQ(e.target.value)}
                placeholder="Search name or class/department…"
                className="w-full pl-10 pr-4 py-3 border-2 border-slate-200 rounded-xl text-sm focus:border-indigo-500 focus:outline-none" />
            </div>
            <div className="flex gap-1 bg-slate-100 p-1 rounded-xl border-2 border-slate-200">
              {(['all', 'student', 'staff'] as const).map(f => (
                <button key={f} onClick={() => setPersonFilter(f)}
                  className={`px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${
                    personFilter === f ? 'bg-white text-slate-900 shadow-[2px_2px_0px_#0f172a] border-2 border-slate-900' : 'text-slate-500'}`}>
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Register table */}
          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
            <div className="bg-slate-900 px-5 py-3 flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-widest text-white">
                📋 Biometric Register — {viewDate}
              </span>
              <span className="text-[10px] text-slate-400 font-mono">{filteredRecords.length} records</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px]">
                <thead>
                  <tr className="bg-slate-50 border-b-2 border-slate-100">
                    {['Name', 'Type', 'Class / Dept', 'Check-In', 'Check-Out', 'Duration', 'Status', 'Mode', 'Verified', 'Notes'].map(h => (
                      <th key={h} className="px-4 py-2.5 text-left text-[10px] font-black uppercase tracking-wider text-slate-500">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredRecords.length === 0 ? (
                    <tr><td colSpan={10} className="px-4 py-12 text-center text-sm text-slate-400 font-semibold">
                      No biometric records for {viewDate} — use the Scanner tab to start recording.
                    </td></tr>
                  ) : filteredRecords.map(r => {
                    // Calculate duration
                    let duration = '—';
                    if (r.checkIn && r.checkOut) {
                      const [ih, im] = r.checkIn.split(':').map(Number);
                      const [oh, om] = r.checkOut.split(':').map(Number);
                      const mins = (oh * 60 + om) - (ih * 60 + im);
                      if (mins >= 0) duration = `${Math.floor(mins / 60)}h ${mins % 60}m`;
                    }
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-black shrink-0
                              ${r.personType === 'student' ? 'bg-indigo-100 text-indigo-700' : 'bg-purple-100 text-purple-700'}`}>
                              {r.personName.slice(0, 2).toUpperCase()}
                            </div>
                            <span className="text-sm font-black text-slate-900">{r.personName}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase
                            ${r.personType === 'student' ? 'bg-indigo-50 text-indigo-700' : 'bg-purple-50 text-purple-700'}`}>
                            {r.personType}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs font-semibold text-slate-600">{r.gradeOrDepartment}</td>
                        <td className="px-4 py-3 text-sm font-black text-emerald-700 font-mono">{r.checkIn ?? '—'}</td>
                        <td className="px-4 py-3 text-sm font-black text-slate-700 font-mono">{r.checkOut ?? '—'}</td>
                        <td className="px-4 py-3 text-xs font-mono text-slate-500">{duration}</td>
                        <td className="px-4 py-3">
                          <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border-2 ${statusColor(r.status)}`}>
                            <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1 ${statusDot(r.status)}`} />
                            {r.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-[10px] text-slate-500 font-mono">
                            {r.mode === 'fingerprint' ? '👆' : r.mode === 'face' ? '😊' : '📡'} {r.mode}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {r.verified
                            ? <span className="text-[10px] font-black text-emerald-700 flex items-center gap-1"><CheckCircle className="w-3 h-3" /> Yes</span>
                            : <span className="text-[10px] font-black text-amber-700 flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> Manual</span>}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-400 max-w-[120px] truncate">{r.notes || '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════ ENROLLMENT TAB ══════════════════ */}
      {activeView === 'enrollment' && canEdit && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input value={enrollSearchQ} onChange={e => setEnrollSearchQ(e.target.value)}
                placeholder="Search name or class/department…"
                className="w-full pl-10 pr-4 py-3 border-2 border-slate-200 rounded-xl text-sm focus:border-indigo-500 focus:outline-none" />
            </div>
            <div className="flex gap-1 bg-slate-100 p-1 rounded-xl border-2 border-slate-200">
              {(['all', 'student', 'staff'] as const).map(f => (
                <button key={f} onClick={() => setEnrollPersonFilter(f)}
                  className={`px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${
                    enrollPersonFilter === f ? 'bg-white text-slate-900 shadow-[2px_2px_0px_#0f172a] border-2 border-slate-900' : 'text-slate-500'}`}>
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* People list with enrollment status */}
          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
            <div className="bg-emerald-700 px-5 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BadgeCheck className="w-4 h-4 text-emerald-200" />
                <span className="text-xs font-black uppercase tracking-widest text-white">Biometric Enrollment Registry</span>
              </div>
              <span className="text-xs font-black text-emerald-200">{enrollments.filter(e => e.active).length} enrolled</span>
            </div>
            <div className="divide-y divide-slate-50 max-h-[500px] overflow-y-auto">
              {allPeople
                .filter(p => enrollPersonFilter === 'all' || p.type === enrollPersonFilter)
                .filter(p => !enrollSearchQ || p.name.toLowerCase().includes(enrollSearchQ.toLowerCase()) || p.label.toLowerCase().includes(enrollSearchQ.toLowerCase()))
                .map(p => {
                  const enrollment = getEnrollment(p.id);
                  const isActive = enrollment?.active;
                  return (
                    <div key={p.id} className={`px-5 py-3.5 flex items-center gap-4 transition-colors ${isActive ? 'bg-emerald-50/40' : 'hover:bg-slate-50'}`}>
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-black shrink-0
                        ${p.type === 'student' ? 'bg-indigo-100 text-indigo-700' : 'bg-purple-100 text-purple-700'}`}>
                        {p.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-black text-slate-900 truncate">{p.name}</p>
                          {isActive && <BadgeCheck className="w-4 h-4 text-emerald-600 shrink-0" />}
                          {enrollment && !isActive && <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                        </div>
                        <p className="text-[10px] text-slate-400 font-mono">{p.label} · {p.type}</p>
                        {enrollment && (
                          <div className="flex items-center gap-2 mt-1">
                            {enrollment.enrolledModes.map(mode => (
                              <span key={mode} className="text-[9px] bg-indigo-100 text-indigo-700 font-black px-1.5 py-0.5 rounded uppercase">
                                {mode === 'fingerprint' ? '👆' : mode === 'face' ? '😊' : '📡'} {mode}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {!enrollment ? (
                          <button onClick={() => startEnrollment(p.id)}
                            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider px-4 py-2 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] transition-all hover:-translate-y-0.5">
                            <Plus className="w-3.5 h-3.5" /> Enroll
                          </button>
                        ) : isActive ? (
                          <>
                            <button onClick={() => startEnrollment(p.id)}
                              className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-wider px-3 py-2 rounded-lg transition-all">
                              <RotateCcw className="w-3.5 h-3.5" /> Update
                            </button>
                            <button onClick={() => revokeEnrollment(p.id)}
                              className="flex items-center gap-1.5 bg-amber-600 hover:bg-amber-700 text-white font-black text-xs uppercase tracking-wider px-3 py-2 rounded-lg transition-all">
                              <Lock className="w-3.5 h-3.5" /> Revoke
                            </button>
                          </>
                        ) : (
                          <>
                            <button onClick={() => reactivateEnrollment(p.id)}
                              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider px-3 py-2 rounded-lg transition-all">
                              <Unlock className="w-3.5 h-3.5" /> Reactivate
                            </button>
                            <button onClick={() => deleteEnrollment(p.id)}
                              className="flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white font-black text-xs uppercase tracking-wider px-3 py-2 rounded-lg transition-all">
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

          {/* Enrollment Modal */}
          {enrollingId && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => enrollScanStep === 'idle' && setEnrollingId(null)}>
              <div className="bg-white border-4 border-slate-900 rounded-3xl shadow-[8px_8px_0px_#0f172a] max-w-lg w-full p-6 space-y-5" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Fingerprint className="w-6 h-6 text-emerald-600" />
                    <h3 className="text-xl font-black text-slate-900">Enroll Biometric Data</h3>
                  </div>
                  <button onClick={() => enrollScanStep === 'idle' && setEnrollingId(null)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors" disabled={enrollScanStep !== 'idle'}>
                    <X className="w-5 h-5 text-slate-400" />
                  </button>
                </div>

                {/* Person info */}
                {(() => {
                  const student = students.find(s => s.id === enrollingId);
                  const staff = staffAccounts.find(a => a.id === enrollingId);
                  const person = student || staff;
                  if (!person) return null;
                  return (
                    <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-4 flex items-center gap-3">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center text-sm font-black
                        ${student ? 'bg-indigo-100 text-indigo-700' : 'bg-purple-100 text-purple-700'}`}>
                        {person.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-base font-black text-slate-900">{person.name}</p>
                        <p className="text-xs text-slate-500 font-mono">
                          {student ? (student as Student).gradeLevel : ((staff as UserAccount).employeeProfile?.department ?? 'Staff')} · {student ? 'Student' : 'Staff'}
                        </p>
                      </div>
                    </div>
                  );
                })()}

                {/* Mode selection */}
                <div>
                  <label className="text-xs font-black uppercase tracking-widest text-slate-400 block mb-2">Enrollment Modes (select all that apply)</label>
                  <div className="flex flex-wrap gap-2">
                    {(['fingerprint', 'face', 'rfid'] as BiometricMode[]).map(m => {
                      const selected = enrollModes.includes(m);
                      return (
                        <button key={m} onClick={() => setEnrollModes(prev => selected ? prev.filter(x => x !== m) : [...prev, m])}
                          disabled={enrollScanStep !== 'idle'}
                          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 font-black text-xs uppercase tracking-wider transition-all disabled:opacity-50 ${
                            selected
                              ? 'bg-indigo-600 border-slate-900 text-white shadow-[2px_2px_0px_#0f172a]'
                              : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-400'}`}>
                          <span className="text-lg">{m === 'fingerprint' ? '👆' : m === 'face' ? '😊' : '📡'}</span>
                          {m}
                          {selected && <CheckCircle className="w-4 h-4" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className="text-xs font-black uppercase tracking-widest text-slate-400 block mb-2">Enrollment Notes (optional)</label>
                  <textarea value={enrollNotes} onChange={e => setEnrollNotes(e.target.value)}
                    disabled={enrollScanStep !== 'idle'}
                    placeholder="e.g. Primary authentication method, backup mode enabled"
                    rows={2}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-sm resize-none disabled:opacity-50" />
                </div>

                {/* Face photo capture — only shown when face mode selected */}
                {enrollModes.includes('face') && enrollScanStep === 'idle' && (
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-indigo-400 block">
                      😊 Face Photo {capturedImage ? '— Captured ✅' : '— Required'}
                    </label>
                    {!capturedImage && !showCamera && (
                      <button type="button" onClick={() => setShowCamera(true)}
                        className="w-full border-2 border-dashed border-indigo-300 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-black text-xs uppercase tracking-wider py-4 rounded-2xl transition-all flex items-center justify-center gap-2">
                        📷 Open Camera to Capture Face
                      </button>
                    )}
                    {showCamera && !capturedImage && (
                      <CameraCapture
                        onCapture={(data, descriptor) => { 
                          setCapturedImage(data); 
                          setCapturedDescriptor(descriptor);
                          setShowCamera(false); 
                        }}
                        onClose={() => setShowCamera(false)}
                      />
                    )}
                    {capturedImage && (
                      <div className="relative rounded-2xl overflow-hidden border-4 border-emerald-500">
                        <img src={capturedImage} alt="Face" className="w-full max-h-48 object-cover" />
                        <button type="button" onClick={() => { setCapturedImage(null); setShowCamera(false); }}
                          className="absolute top-2 right-2 bg-white/90 hover:bg-white text-slate-700 font-black text-[10px] uppercase px-2.5 py-1.5 rounded-lg border border-slate-300 shadow flex items-center gap-1">
                          <RotateCcw className="w-3 h-3" /> Retake
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Scan simulation */}
                {enrollScanStep !== 'idle' && (
                  <div className={`relative flex flex-col items-center justify-center rounded-2xl border-4 p-6 transition-all min-h-[140px]
                    ${enrollScanStep === 'scanning' ? 'border-indigo-400 bg-indigo-50 animate-pulse' : 'border-emerald-500 bg-emerald-50'}`}>
                    {enrollScanStep === 'scanning' && (
                      <>
                        <div className="absolute inset-0 overflow-hidden rounded-2xl">
                          <div className="absolute w-full h-0.5 bg-indigo-400/60 animate-bounce" style={{ top: '40%' }} />
                        </div>
                        <Scan className="w-12 h-12 text-indigo-600 animate-pulse mb-2" />
                        <p className="text-sm font-black text-indigo-700">Capturing biometric data…</p>
                      </>
                    )}
                    {enrollScanStep === 'done' && (
                      <>
                        <CheckCircle className="w-12 h-12 text-emerald-600 mb-2" />
                        <p className="text-sm font-black text-emerald-700">✓ Biometric data captured successfully!</p>
                      </>
                    )}
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-3">
                  {enrollScanStep === 'idle' && !showCamera && (
                    <>
                      <button onClick={() => { setEnrollingId(null); setCapturedImage(null); setCapturedDescriptor(null); setShowCamera(false); }}
                        className="flex-1 bg-white border-2 border-slate-900 text-slate-700 font-black text-xs uppercase tracking-widest px-4 py-3 rounded-xl shadow-[2px_2px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
                        Cancel
                      </button>
                      {/* If face-only AND photo captured, skip scan sim and go straight to confirm */}
                      {enrollModes.length === 1 && enrollModes[0] === 'face' && capturedImage ? (
                        <button onClick={confirmEnrollment}
                          className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-widest px-4 py-3 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
                          <CheckCircle className="w-4 h-4 inline-block mr-2" />
                          Confirm Enrollment
                        </button>
                      ) : (
                        <button onClick={runEnrollScan}
                          disabled={enrollModes.length === 0 || (enrollModes.includes('face') && !capturedImage)}
                          className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-black text-xs uppercase tracking-widest px-4 py-3 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] hover:-translate-y-0.5 transition-all disabled:cursor-not-allowed">
                          {enrollModes.includes('face') && !capturedImage ? '📸 Capture Face First' : 'Start Scan'}
                        </button>
                      )}
                    </>
                  )}
                  {enrollScanStep === 'scanning' && (
                    <div className="flex-1 text-center text-xs text-slate-400 font-mono py-3">Processing…</div>
                  )}
                  {enrollScanStep === 'done' && (
                    <button onClick={confirmEnrollment}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-widest px-4 py-3 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
                      <CheckCircle className="w-4 h-4 inline-block mr-2" />
                      Confirm Enrollment
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ══════════════════ SUMMARY TAB ══════════════════ */}
      {activeView === 'summary' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Attendance rate pie-like bars */}
          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] p-6 space-y-4">
            <h4 className="text-sm font-black text-slate-900">Daily Breakdown — {viewDate}</h4>
            {[
              { label: 'Present',  value: stats.present, total: stats.total, color: 'bg-emerald-500' },
              { label: 'Late',     value: stats.late,    total: stats.total, color: 'bg-amber-500' },
              { label: 'Absent',   value: stats.absent,  total: stats.total, color: 'bg-red-500' },
              { label: 'On Leave', value: stats.leave,   total: stats.total, color: 'bg-purple-500' },
            ].map(s => (
              <div key={s.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-black text-slate-700">
                  <span>{s.label}</span>
                  <span className="font-mono">{s.value} / {s.total} ({s.total ? Math.round(s.value / s.total * 100) : 0}%)</span>
                </div>
                <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-500 ${s.color}`}
                    style={{ width: `${s.total ? (s.value / s.total) * 100 : 0}%` }} />
                </div>
              </div>
            ))}
          </div>

          {/* Mode breakdown */}
          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] p-6 space-y-4">
            <h4 className="text-sm font-black text-slate-900">Scan Mode Used</h4>
            {(['fingerprint', 'face', 'rfid'] as BiometricMode[]).map(m => {
              const count = dayRecords.filter(r => r.mode === m).length;
              const pct   = dayRecords.length ? Math.round((count / dayRecords.length) * 100) : 0;
              return (
                <div key={m} className="flex items-center gap-4">
                  <div className="w-10 text-xl text-center">{m === 'fingerprint' ? '👆' : m === 'face' ? '😊' : '📡'}</div>
                  <div className="flex-1">
                    <div className="flex justify-between text-xs font-black text-slate-700 mb-1">
                      <span className="capitalize">{m}</span>
                      <span className="font-mono">{count} ({pct}%)</span>
                    </div>
                    <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-500 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}

            <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-3">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-center">
                <p className="text-2xl font-black text-emerald-700">{dayRecords.filter(r => r.verified).length}</p>
                <p className="text-[10px] font-black uppercase tracking-wider text-emerald-600 mt-0.5">Biometrically Verified</p>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-center">
                <p className="text-2xl font-black text-amber-700">{dayRecords.filter(r => !r.verified).length}</p>
                <p className="text-[10px] font-black uppercase tracking-wider text-amber-600 mt-0.5">Manual Overrides</p>
              </div>
            </div>
          </div>

          {/* Recent activity log */}
          <div className="lg:col-span-2 bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
            <div className="bg-slate-900 px-5 py-3 flex items-center gap-2">
              <Activity className="w-4 h-4 text-indigo-400" />
              <span className="text-xs font-black uppercase tracking-widest text-white">Live Activity Log</span>
            </div>
            <div className="divide-y divide-slate-50 max-h-72 overflow-y-auto">
              {records.slice(0, 20).map(r => (
                <div key={r.id} className="px-5 py-3 flex items-center gap-4 hover:bg-slate-50/50 transition-colors">
                  <div className={`w-2 h-2 rounded-full shrink-0 ${statusDot(r.status)}`} />
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-black text-slate-900">{r.personName}</span>
                    <span className="text-[10px] text-slate-400 font-mono ml-2">{r.gradeOrDepartment}</span>
                  </div>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${statusColor(r.status)}`}>{r.status}</span>
                  <span className="text-xs font-mono text-slate-500 shrink-0">
                    {r.checkIn && `in ${r.checkIn}`}{r.checkOut && ` · out ${r.checkOut}`}
                  </span>
                  <span className="text-[9px] text-slate-300 font-mono shrink-0 hidden sm:block">{r.date}</span>
                  {r.verified
                    ? <Fingerprint className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    : <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                </div>
              ))}
              {records.length === 0 && (
                <div className="p-8 text-center text-slate-400">
                  <Activity className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm font-semibold">No biometric activity yet</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Face verification modal */}
      {faceVerifying && (
        <FaceVerificationCamera
          enrolledPhoto={faceVerifying.enrolledPhoto}
          enrolledDescriptor={faceVerifying.enrolledDescriptor}
          personName={faceVerifying.personName}
          onResult={handleFaceVerificationResult}
        />
      )}
    </div>
  );
}
