import React, { useState } from 'react';
import { Video, Users, Clock, Calendar, Plus, Trash2, ExternalLink, Play, Radio, X } from 'lucide-react';

export interface LiveSession {
  id: string; title: string; subject: string; instructor: string;
  scheduledDate: string; scheduledTime: string; duration: number;
  status: 'Upcoming' | 'Live' | 'Completed' | 'Cancelled';
  meetingLink?: string; description: string; maxParticipants: number;
  enrolledCount: number; class: string; recordingUrl?: string;
}

export interface Tutorial {
  id: string; title: string; subject: string; instructor: string;
  uploadedDate: string; duration: number; views: number;
  videoUrl: string; description: string; class: string; thumbnail: string;
}

const SEED_SESSIONS: LiveSession[] = [
  { id: 'ls001', title: 'Mastering Quadratic Equations', subject: 'Mathematics', instructor: 'Dr. Kamau', scheduledDate: '2026-05-30', scheduledTime: '14:00', duration: 60, status: 'Upcoming', meetingLink: 'https://meet.google.com/abc-defg-hij', description: 'Learn advanced techniques for solving quadratic equations including factorization, completing the square, and using the quadratic formula.', maxParticipants: 50, enrolledCount: 32, class: 'Form 3' },
  { id: 'ls002', title: 'KCSE Biology Revision - Cell Structure', subject: 'Science', instructor: 'Ms. Wanjiru', scheduledDate: '2026-05-29', scheduledTime: '16:00', duration: 90, status: 'Live', meetingLink: 'https://zoom.us/j/123456789', description: 'Comprehensive revision of cell structure and function for KCSE preparation. Includes diagrams, past paper questions, and Q&A.', maxParticipants: 100, enrolledCount: 87, class: 'Form 4' },
  { id: 'ls003', title: 'English Literature - Poetry Analysis', subject: 'English', instructor: 'Mr. Omondi', scheduledDate: '2026-05-28', scheduledTime: '10:00', duration: 75, status: 'Completed', meetingLink: 'https://meet.google.com/xyz-abcd-efg', description: 'Deep dive into analyzing poetry themes, literary devices, and exam techniques.', maxParticipants: 60, enrolledCount: 45, class: 'Form 3', recordingUrl: 'https://example.com/recording/ls003' },
  { id: 'ls004', title: 'Kiswahili Fasihi - Riwaya', subject: 'Kiswahili', instructor: 'Ms. Akinyi', scheduledDate: '2026-06-02', scheduledTime: '11:00', duration: 60, status: 'Upcoming', meetingLink: 'https://meet.google.com/kiswahili-class', description: 'Kujadili mbinu za uchambuzi wa riwaya kwa mtihani wa KCSE. Tutazungumzia wahusika, mandhari, na ujumbe.', maxParticipants: 40, enrolledCount: 28, class: 'Form 4' },
];

const SEED_TUTORIALS: Tutorial[] = [
  { id: 'tut001', title: 'Introduction to Calculus', subject: 'Mathematics', instructor: 'Dr. Kamau', uploadedDate: '2026-05-15', duration: 45, views: 234, videoUrl: 'https://youtube.com/watch?v=example1', description: 'Learn the basics of differentiation and integration with practical examples.', class: 'Form 4', thumbnail: '📐' },
  { id: 'tut002', title: 'Photosynthesis Explained', subject: 'Science', instructor: 'Ms. Wanjiru', uploadedDate: '2026-05-10', duration: 30, views: 456, videoUrl: 'https://youtube.com/watch?v=example2', description: 'Complete breakdown of the photosynthesis process with animations and diagrams.', class: 'Form 2', thumbnail: '🌱' },
  { id: 'tut003', title: 'Essay Writing Techniques', subject: 'English', instructor: 'Mr. Omondi', uploadedDate: '2026-05-20', duration: 50, views: 189, videoUrl: 'https://youtube.com/watch?v=example3', description: 'Master the art of writing compelling essays with proper structure and argumentation.', class: 'Form 3', thumbnail: '✍️' },
  { id: 'tut004', title: 'Trigonometry Basics', subject: 'Mathematics', instructor: 'Dr. Kamau', uploadedDate: '2026-05-12', duration: 40, views: 312, videoUrl: 'https://youtube.com/watch?v=example4', description: 'Understanding sine, cosine, and tangent with real-world applications.', class: 'Form 3', thumbnail: '📊' },
  { id: 'tut005', title: 'Electricity and Circuits', subject: 'Science', instructor: 'Dr. Njoroge', uploadedDate: '2026-05-18', duration: 55, views: 278, videoUrl: 'https://youtube.com/watch?v=example5', description: 'Learn about current, voltage, resistance, and how to solve circuit problems.', class: 'Form 3', thumbnail: '⚡' },
];

const SUBJECTS = ['All', 'Mathematics', 'Science', 'English', 'Kiswahili', 'History', 'Geography'];

interface Props { currentUserRole: string; currentUserName: string; }

export default function LiveTutorialModule({ currentUserRole, currentUserName }: Props) {
  const [sessions, setSessions] = useState<LiveSession[]>(SEED_SESSIONS);
  const [tutorials] = useState<Tutorial[]>(SEED_TUTORIALS);
  const [activeView, setActiveView] = useState<'live' | 'recordings'>('live');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [isScheduling, setIsScheduling] = useState(false);
  const [sessionForm, setSessionForm] = useState({
    title: '', subject: 'Mathematics', class: 'Form 3',
    scheduledDate: '', scheduledTime: '14:00', duration: '60',
    description: '', meetingLink: '', maxParticipants: '50'
  });

  const canEdit = ['Super Admin', 'Administrator', 'Teacher'].includes(currentUserRole);

  const filteredSessions = subjectFilter === 'All' ? sessions : sessions.filter(s => s.subject === subjectFilter);
  const filteredTutorials = subjectFilter === 'All' ? tutorials : tutorials.filter(t => t.subject === subjectFilter);
  const upcomingSessions = sessions.filter(s => s.status === 'Upcoming').length;
  const liveSessions = sessions.filter(s => s.status === 'Live').length;
  const totalEnrolled = sessions.reduce((sum, s) => sum + s.enrolledCount, 0);

  const handleJoinSession = (session: LiveSession) => {
    if (session.meetingLink) window.open(session.meetingLink, '_blank');
    else alert('Meeting link not available yet.');
  };

  const handleScheduleSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionForm.title || !sessionForm.scheduledDate) { alert('Title and date are required'); return; }
    const newSession: LiveSession = {
      id: 'ls' + Date.now(), title: sessionForm.title, subject: sessionForm.subject,
      instructor: currentUserName, scheduledDate: sessionForm.scheduledDate,
      scheduledTime: sessionForm.scheduledTime, duration: Number(sessionForm.duration),
      status: 'Upcoming', meetingLink: sessionForm.meetingLink || undefined,
      description: sessionForm.description, maxParticipants: Number(sessionForm.maxParticipants),
      enrolledCount: 0, class: sessionForm.class
    };
    setSessions(prev => [newSession, ...prev]);
    setIsScheduling(false);
    setSessionForm({ title: '', subject: 'Mathematics', class: 'Form 3', scheduledDate: '', scheduledTime: '14:00', duration: '60', description: '', meetingLink: '', maxParticipants: '50' });
  };

  const handleDeleteSession = (id: string) => {
    if (confirm('Delete this session?')) setSessions(prev => prev.filter(s => s.id !== id));
  };

  const handleWatchTutorial = (tutorial: Tutorial) => window.open(tutorial.videoUrl, '_blank');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-slate-900">Live Tutorials</h2>
          <p className="text-slate-500 mt-1">Join live classes and watch recorded sessions</p>
        </div>
        {canEdit && (
          <button onClick={() => setIsScheduling(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest px-4 py-3 rounded-2xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
            <Plus className="w-4 h-4" /> Schedule Session
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Live Now', value: liveSessions, color: 'bg-red-50 text-red-700 border-red-200', icon: Radio },
          { label: 'Upcoming', value: upcomingSessions, color: 'bg-indigo-50 text-indigo-700 border-indigo-200', icon: Calendar },
          { label: 'Total Enrolled', value: totalEnrolled, color: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: Users },
          { label: 'Recordings', value: tutorials.length, color: 'bg-purple-50 text-purple-700 border-purple-200', icon: Video },
        ].map(stat => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className={`rounded-2xl border-2 p-4 ${stat.color}`}>
              <Icon className="w-5 h-5 mb-2 opacity-70" />
              <div className="text-2xl font-black">{stat.value}</div>
              <div className="text-xs font-black uppercase tracking-wider mt-1 opacity-70">{stat.label}</div>
            </div>
          );
        })}
      </div>

      {/* View Tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit border-2 border-slate-200 flex-wrap">
        {(['live', 'recordings'] as const).map(v => (
          <button key={v} onClick={() => setActiveView(v)}
            className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${activeView === v ? 'bg-white text-slate-900 shadow-[2px_2px_0px_#0f172a] border-2 border-slate-900' : 'text-slate-500 hover:text-slate-700'}`}>
            {v === 'live' ? '🔴 Live Sessions' : '📹 Recordings'}
          </button>
        ))}
      </div>

      {/* Subject Filter */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {SUBJECTS.map(sub => (
          <button key={sub} onClick={() => setSubjectFilter(sub)}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest whitespace-nowrap transition-all border-2 ${subjectFilter === sub ? 'bg-indigo-600 text-white border-slate-900 shadow-[3px_3px_0px_#0f172a]' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'}`}>
            {sub}
          </button>
        ))}
      </div>

      {/* ── LIVE SESSIONS VIEW ── */}
      {activeView === 'live' && (
        <div className="space-y-4">
          {filteredSessions.length === 0 ? (
            <div className="bg-white border-2 border-dashed border-slate-300 rounded-2xl p-12 text-center">
              <Video className="w-12 h-12 mx-auto text-slate-300 mb-3" />
              <p className="text-sm font-black text-slate-500">No sessions scheduled</p>
            </div>
          ) : filteredSessions.map(session => (
            <div key={session.id} className="bg-white border-2 border-slate-900 rounded-2xl shadow-[3px_3px_0px_#0f172a] overflow-hidden">
              <div className={`h-2 ${session.status === 'Live' ? 'bg-red-600 animate-pulse' : session.status === 'Upcoming' ? 'bg-indigo-600' : session.status === 'Completed' ? 'bg-emerald-600' : 'bg-slate-400'}`} />
              <div className="p-5">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-2">
                      <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-full border-2 flex items-center gap-1 ${session.status === 'Live' ? 'bg-red-50 text-red-700 border-red-200 animate-pulse' : session.status === 'Upcoming' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : session.status === 'Completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-50 text-slate-700 border-slate-200'}`}>
                        {session.status === 'Live' && <Radio className="w-3 h-3" />}
                        {session.status}
                      </span>
                      <span className="text-[10px] font-black bg-purple-50 text-purple-700 px-2 py-1 rounded-full">{session.subject}</span>
                      <span className="text-[10px] font-black bg-slate-100 text-slate-600 px-2 py-1 rounded-full">{session.class}</span>
                    </div>
                    <h3 className="text-lg font-black text-slate-900 mb-1">{session.title}</h3>
                    <p className="text-sm text-slate-600 mb-3">{session.description}</p>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                      <div className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /><span className="font-semibold">{session.instructor}</span></div>
                      <div className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /><span className="font-mono">{session.scheduledDate}</span></div>
                      <div className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /><span className="font-mono">{session.scheduledTime} ({session.duration} min)</span></div>
                      <div className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /><span className="font-semibold">{session.enrolledCount}/{session.maxParticipants} enrolled</span></div>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    {session.status === 'Live' && (
                      <button onClick={() => handleJoinSession(session)}
                        className="bg-red-600 hover:bg-red-700 text-white font-black text-xs uppercase tracking-widest px-6 py-3 rounded-xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
                        <Radio className="w-4 h-4" /> Join Live
                      </button>
                    )}
                    {session.status === 'Upcoming' && (
                      <button onClick={() => handleJoinSession(session)}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest px-6 py-3 rounded-xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
                        <ExternalLink className="w-4 h-4" /> View Link
                      </button>
                    )}
                    {session.status === 'Completed' && session.recordingUrl && (
                      <button onClick={() => window.open(session.recordingUrl, '_blank')}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-widest px-6 py-3 rounded-xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
                        <Play className="w-4 h-4" /> Watch Recording
                      </button>
                    )}
                    {canEdit && (
                      <button onClick={() => handleDeleteSession(session.id)}
                        className="text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 px-4 py-2 rounded-xl border-2 border-red-200 transition-colors flex items-center justify-center gap-1">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── RECORDINGS VIEW ── */}
      {activeView === 'recordings' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTutorials.map(tutorial => (
            <div key={tutorial.id} className="bg-white border-2 border-slate-900 rounded-2xl shadow-[3px_3px_0px_#0f172a] overflow-hidden flex flex-col">
              <div className="h-32 bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-6xl">
                {tutorial.thumbnail}
              </div>
              <div className="p-4 flex-1 flex flex-col">
                <div className="flex items-center gap-2 flex-wrap mb-2">
                  <span className="text-[10px] font-black bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full">{tutorial.subject}</span>
                  <span className="text-[10px] font-black bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">{tutorial.class}</span>
                </div>
                <h4 className="text-sm font-black text-slate-900 mb-1">{tutorial.title}</h4>
                <p className="text-xs text-slate-500 mb-3 line-clamp-2">{tutorial.description}</p>
                <div className="flex items-center gap-3 text-[10px] text-slate-400 font-mono mb-3">
                  <span>{tutorial.duration} min</span><span>•</span><span>{tutorial.views} views</span>
                </div>
                <p className="text-[10px] text-slate-400 mb-3">By {tutorial.instructor}</p>
                <button onClick={() => handleWatchTutorial(tutorial)}
                  className="mt-auto w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest px-4 py-2.5 rounded-xl border-2 border-slate-900 flex items-center justify-center gap-2 shadow-[2px_2px_0px_#0f172a] transition-all">
                  <Play className="w-3.5 h-3.5" /> Watch Now
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── SCHEDULE SESSION MODAL ── */}
      {isScheduling && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[6px_6px_0px_#0f172a] w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-900">Schedule Live Session</h3>
              <button onClick={() => setIsScheduling(false)} className="p-2 hover:bg-slate-100 rounded-lg"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleScheduleSession} className="space-y-3">
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Session Title *</label>
                <input value={sessionForm.title} onChange={e => setSessionForm(f => ({ ...f, title: e.target.value }))}
                  className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" placeholder="e.g. KCSE Maths Revision" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Subject</label>
                  <select value={sessionForm.subject} onChange={e => setSessionForm(f => ({ ...f, subject: e.target.value }))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                    {SUBJECTS.filter(s => s !== 'All').map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Class</label>
                  <select value={sessionForm.class} onChange={e => setSessionForm(f => ({ ...f, class: e.target.value }))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                    {['Form 1','Form 2','Form 3','Form 4','Grade 8','Grade 9','All Classes'].map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Date *</label>
                  <input type="date" value={sessionForm.scheduledDate} onChange={e => setSessionForm(f => ({ ...f, scheduledDate: e.target.value }))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Time</label>
                  <input type="time" value={sessionForm.scheduledTime} onChange={e => setSessionForm(f => ({ ...f, scheduledTime: e.target.value }))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Duration (min)</label>
                  <input type="number" value={sessionForm.duration} onChange={e => setSessionForm(f => ({ ...f, duration: e.target.value }))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Max Participants</label>
                  <input type="number" value={sessionForm.maxParticipants} onChange={e => setSessionForm(f => ({ ...f, maxParticipants: e.target.value }))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Meeting Link (Google Meet / Zoom)</label>
                <input value={sessionForm.meetingLink} onChange={e => setSessionForm(f => ({ ...f, meetingLink: e.target.value }))}
                  className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" placeholder="https://meet.google.com/..." />
              </div>
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Description</label>
                <textarea value={sessionForm.description} onChange={e => setSessionForm(f => ({ ...f, description: e.target.value }))}
                  rows={3} className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm resize-none" placeholder="What will be covered in this session?" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setIsScheduling(false)}
                  className="flex-1 py-3 rounded-xl border-2 border-slate-200 text-sm font-black text-slate-600 hover:bg-slate-50 transition-colors">Cancel</button>
                <button type="submit"
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-sm py-3 rounded-xl border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] transition-all">
                  Schedule Session
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
