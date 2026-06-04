import React, { useState } from 'react';
import { BookOpen, Plus, Sparkles, Download, Trash2, Clock, Users, Target } from 'lucide-react';

// ── Types ──────────────────────────────────────────────────────────────────
export interface LessonPlan {
  id: string;
  title: string;
  subject: string;
  class: string;
  topic: string;
  duration: number; // minutes
  objectives: string[];
  materials: string[];
  introduction: string;
  mainActivity: string;
  conclusion: string;
  assessment: string;
  homework?: string;
  createdBy: string;
  createdAt: string;
  isAIGenerated: boolean;
}

// ── Seed Data ──────────────────────────────────────────────────────────────
const SEED_PLANS: LessonPlan[] = [
  {
    id: 'lp001',
    title: 'Introduction to Quadratic Equations',
    subject: 'Mathematics',
    class: 'Form 3',
    topic: 'Quadratic Equations',
    duration: 80,
    objectives: [
      'Define quadratic equations',
      'Identify coefficients a, b, and c',
      'Solve simple quadratic equations by factorization'
    ],
    materials: ['Textbooks', 'Whiteboard', 'Markers', 'Graph paper', 'Calculator'],
    introduction: 'Begin by reviewing linear equations. Ask students to recall the general form ax + b = 0. Introduce the concept that quadratic equations have x² as the highest power.',
    mainActivity: 'Present the general form ax² + bx + c = 0. Work through 3 examples on the board showing factorization method. Students work in pairs on 5 practice problems. Circulate to provide support.',
    conclusion: 'Recap the key steps in factorization. Ask volunteers to solve one problem on the board. Address common mistakes observed during practice.',
    assessment: 'Exit ticket: Solve 2 quadratic equations using factorization method.',
    homework: 'Textbook page 145, questions 1-10 (even numbers only)',
    createdBy: 'Dr. Kamau',
    createdAt: '2026-05-15',
    isAIGenerated: false
  },
  {
    id: 'lp002',
    title: 'Photosynthesis Process',
    subject: 'Science',
    class: 'Form 2',
    topic: 'Photosynthesis',
    duration: 60,
    objectives: [
      'Explain the process of photosynthesis',
      'Identify the raw materials and products',
      'Describe the role of chlorophyll'
    ],
    materials: ['Plant specimens', 'Microscope', 'Slides', 'Projector', 'Diagram charts'],
    introduction: 'Show a green leaf and ask: How do plants make their own food? Discuss student responses and introduce the term photosynthesis.',
    mainActivity: 'Present the photosynthesis equation: 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂. Explain each component. Show microscope slides of leaf cross-sections highlighting chloroplasts. Students draw and label the process.',
    conclusion: 'Quick quiz using Kahoot on photosynthesis facts. Review the importance of photosynthesis for life on Earth.',
    assessment: 'Students complete a diagram labeling activity and answer 5 short questions.',
    homework: 'Research and write a short paragraph on how deforestation affects photosynthesis globally.',
    createdBy: 'Ms. Wanjiru',
    createdAt: '2026-05-18',
    isAIGenerated: false
  },
];

const SUBJECTS = ['Mathematics', 'Science', 'English', 'Kiswahili', 'History', 'Geography', 'Computer Studies', 'Agriculture'];
const CLASSES = ['Form 1', 'Form 2', 'Form 3', 'Form 4', 'Grade 8', 'Grade 9'];

// ── Component ──────────────────────────────────────────────────────────────
interface Props { currentUserRole: string; currentUserName: string; }

export default function LessonPlanModule({ currentUserRole, currentUserName }: Props) {
  const [plans, setPlans] = useState<LessonPlan[]>(SEED_PLANS);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<LessonPlan | null>(null);
  const [aiForm, setAiForm] = useState({
    subject: 'Mathematics',
    class: 'Form 3',
    topic: '',
    duration: '80',
    objectives: ''
  });

  const canEdit = ['Super Admin', 'Administrator', 'Teacher'].includes(currentUserRole);

  const handleGenerateAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiForm.topic) {
      alert('Please enter a topic');
      return;
    }

    setIsGenerating(true);
    
    // Simulate AI generation
    setTimeout(() => {
      const newPlan: LessonPlan = {
        id: 'lp' + Date.now(),
        title: `${aiForm.topic} - ${aiForm.class}`,
        subject: aiForm.subject,
        class: aiForm.class,
        topic: aiForm.topic,
        duration: Number(aiForm.duration),
        objectives: aiForm.objectives.split('\n').filter(o => o.trim()),
        materials: ['Textbooks', 'Whiteboard', 'Markers', 'Handouts', 'Projector'],
        introduction: `Begin the lesson by engaging students with a real-world example related to ${aiForm.topic}. Ask probing questions to assess prior knowledge and create interest in the topic.`,
        mainActivity: `Present the core concepts of ${aiForm.topic} using visual aids and interactive demonstrations. Break down complex ideas into manageable chunks. Facilitate group discussions and hands-on activities. Provide guided practice with immediate feedback.`,
        conclusion: `Summarize the key points covered in the lesson. Use questioning techniques to reinforce understanding. Connect the lesson to upcoming topics and real-world applications.`,
        assessment: `Formative assessment through observation during activities, exit tickets with 3-5 questions, and student presentations. Check for understanding using thumbs up/down technique.`,
        homework: `Complete worksheet on ${aiForm.topic}. Read textbook pages related to the topic and prepare 3 questions for next class.`,
        createdBy: currentUserName + ' (AI-Generated)',
        createdAt: new Date().toISOString().slice(0, 10),
        isAIGenerated: true
      };

      setPlans(prev => [newPlan, ...prev]);
      fetch('/api/lesson-plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: newPlan.id, subject: newPlan.subject, topic: newPlan.topic,
          gradeLevel: newPlan.class, objectives: newPlan.objectives.join('\n'),
          materials: newPlan.materials.join('\n'),
          activities: newPlan.mainActivity, assessment: newPlan.assessment,
          duration: newPlan.duration, createdBy: newPlan.createdBy,
          createdAt: newPlan.createdAt,
        }),
      }).catch(err => console.error('LessonPlan save error:', err));
      setIsGenerating(false);
      setSelectedPlan(newPlan);
      setAiForm({ subject: 'Mathematics', class: 'Form 3', topic: '', duration: '80', objectives: '' });
      alert('✨ AI Lesson Plan Generated Successfully!');
    }, 2000);
  };

  const handleDelete = (id: string) => {
    if (confirm('Delete this lesson plan?')) {
      setPlans(prev => prev.filter(p => p.id !== id));
      if (selectedPlan?.id === id) setSelectedPlan(null);
      fetch(`/api/lesson-plans/${id}`, { method: 'DELETE' })
        .catch(err => console.error('LessonPlan delete error:', err));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-slate-900">AI Lesson Plans</h2>
          <p className="text-slate-500 mt-1">Generate comprehensive lesson plans with AI assistance</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Plans', value: plans.length, color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
          { label: 'AI Generated', value: plans.filter(p => p.isAIGenerated).length, color: 'bg-purple-50 text-purple-700 border-purple-200' },
          { label: 'Manual Plans', value: plans.filter(p => !p.isAIGenerated).length, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
          { label: 'Subjects', value: new Set(plans.map(p => p.subject)).size, color: 'bg-amber-50 text-amber-700 border-amber-200' },
        ].map(stat => (
          <div key={stat.label} className={`rounded-2xl border-2 p-4 ${stat.color}`}>
            <div className="text-2xl font-black">{stat.value}</div>
            <div className="text-xs font-black uppercase tracking-wider mt-1 opacity-70">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* AI Generator Form */}
        <div className="lg:col-span-1">
          <div className="bg-gradient-to-br from-indigo-600 to-purple-600 border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] p-6 text-white space-y-4 sticky top-24">
            <div className="flex items-center gap-2">
              <Sparkles className="w-6 h-6" />
              <h3 className="text-lg font-black">AI Generator</h3>
            </div>
            
            {canEdit ? (
              <form onSubmit={handleGenerateAI} className="space-y-3">
                <div>
                  <label className="text-xs font-black uppercase tracking-wider block mb-1">Subject</label>
                  <select value={aiForm.subject} onChange={e => setAiForm(f => ({ ...f, subject: e.target.value }))}
                    className="w-full border-2 border-white/20 rounded-xl px-3 py-2 text-sm font-black bg-white/10 text-white">
                    {SUBJECTS.map(s => <option key={s} value={s} className="text-slate-900">{s}</option>)}
                  </select>
                </div>
                
                <div>
                  <label className="text-xs font-black uppercase tracking-wider block mb-1">Class</label>
                  <select value={aiForm.class} onChange={e => setAiForm(f => ({ ...f, class: e.target.value }))}
                    className="w-full border-2 border-white/20 rounded-xl px-3 py-2 text-sm font-black bg-white/10 text-white">
                    {CLASSES.map(c => <option key={c} value={c} className="text-slate-900">{c}</option>)}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-black uppercase tracking-wider block mb-1">Topic *</label>
                  <input value={aiForm.topic} onChange={e => setAiForm(f => ({ ...f, topic: e.target.value }))}
                    placeholder="e.g., Quadratic Equations"
                    className="w-full border-2 border-white/20 rounded-xl px-3 py-2 text-sm bg-white/10 text-white placeholder-white/50" />
                </div>

                <div>
                  <label className="text-xs font-black uppercase tracking-wider block mb-1">Duration (minutes)</label>
                  <input type="number" value={aiForm.duration} onChange={e => setAiForm(f => ({ ...f, duration: e.target.value }))}
                    className="w-full border-2 border-white/20 rounded-xl px-3 py-2 text-sm bg-white/10 text-white" />
                </div>

                <div>
                  <label className="text-xs font-black uppercase tracking-wider block mb-1">Learning Objectives (one per line)</label>
                  <textarea value={aiForm.objectives} onChange={e => setAiForm(f => ({ ...f, objectives: e.target.value }))}
                    rows={3}
                    placeholder="Students will be able to..."
                    className="w-full border-2 border-white/20 rounded-xl px-3 py-2 text-sm bg-white/10 text-white placeholder-white/50 resize-none" />
                </div>

                <button type="submit" disabled={isGenerating}
                  className="w-full bg-white text-indigo-700 font-black text-xs uppercase tracking-widest px-4 py-3 rounded-xl border-2 border-slate-900 flex items-center justify-center gap-2 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                  {isGenerating ? (
                    <>
                      <div className="w-4 h-4 border-2 border-indigo-700 border-t-transparent rounded-full animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" /> Generate Plan
                    </>
                  )}
                </button>
              </form>
            ) : (
              <p className="text-sm text-white/80">Only teachers and administrators can generate lesson plans.</p>
            )}
          </div>
        </div>

        {/* Plans List & Detail */}
        <div className="lg:col-span-2 space-y-4">
          {plans.length === 0 ? (
            <div className="bg-white border-2 border-dashed border-slate-300 rounded-2xl p-12 text-center">
              <BookOpen className="w-12 h-12 mx-auto text-slate-300 mb-3" />
              <p className="text-sm font-black text-slate-500">No lesson plans yet</p>
              <p className="text-xs text-slate-400 mt-1">Use the AI generator to create your first plan</p>
            </div>
          ) : selectedPlan ? (
            // Detail View
            <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
              <div className={`h-2 ${selectedPlan.isAIGenerated ? 'bg-gradient-to-r from-indigo-600 to-purple-600' : 'bg-emerald-600'}`} />
              <div className="p-6 space-y-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      {selectedPlan.isAIGenerated && (
                        <span className="text-xs font-black bg-purple-100 text-purple-700 px-2 py-1 rounded-full flex items-center gap-1">
                          <Sparkles className="w-3 h-3" /> AI Generated
                        </span>
                      )}
                      <span className="text-xs font-black bg-indigo-50 text-indigo-700 px-2 py-1 rounded-full">{selectedPlan.subject}</span>
                      <span className="text-xs font-black bg-slate-100 text-slate-600 px-2 py-1 rounded-full">{selectedPlan.class}</span>
                    </div>
                    <h3 className="text-xl font-black text-slate-900">{selectedPlan.title}</h3>
                    <p className="text-sm text-slate-500 mt-1">Created by {selectedPlan.createdBy} on {selectedPlan.createdAt}</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setSelectedPlan(null)}
                      className="text-xs font-black text-slate-600 hover:text-slate-900 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors">
                      ← Back
                    </button>
                    {canEdit && (
                      <button onClick={() => handleDelete(selectedPlan.id)}
                        className="text-red-600 hover:text-red-700 p-2 rounded-lg bg-red-50 hover:bg-red-100 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3">
                    <Clock className="w-4 h-4 text-indigo-600 mb-1" />
                    <div className="text-lg font-black text-indigo-900">{selectedPlan.duration} min</div>
                    <div className="text-[10px] font-black text-indigo-600 uppercase tracking-wider">Duration</div>
                  </div>
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                    <Target className="w-4 h-4 text-emerald-600 mb-1" />
                    <div className="text-lg font-black text-emerald-900">{selectedPlan.objectives.length}</div>
                    <div className="text-[10px] font-black text-emerald-600 uppercase tracking-wider">Objectives</div>
                  </div>
                  <div className="bg-purple-50 border border-purple-200 rounded-xl p-3">
                    <BookOpen className="w-4 h-4 text-purple-600 mb-1" />
                    <div className="text-lg font-black text-purple-900">{selectedPlan.materials.length}</div>
                    <div className="text-[10px] font-black text-purple-600 uppercase tracking-wider">Materials</div>
                  </div>
                </div>

                <div className="space-y-4">
                  <Section title="Learning Objectives" icon="🎯">
                    <ul className="list-disc list-inside space-y-1">
                      {selectedPlan.objectives.map((obj, idx) => (
                        <li key={idx} className="text-sm text-slate-700">{obj}</li>
                      ))}
                    </ul>
                  </Section>

                  <Section title="Materials Needed" icon="📦">
                    <div className="flex flex-wrap gap-2">
                      {selectedPlan.materials.map((mat, idx) => (
                        <span key={idx} className="text-xs font-black bg-slate-100 text-slate-700 px-3 py-1 rounded-full">{mat}</span>
                      ))}
                    </div>
                  </Section>

                  <Section title="Introduction" icon="🚀">
                    <p className="text-sm text-slate-700 leading-relaxed">{selectedPlan.introduction}</p>
                  </Section>

                  <Section title="Main Activity" icon="⚡">
                    <p className="text-sm text-slate-700 leading-relaxed">{selectedPlan.mainActivity}</p>
                  </Section>

                  <Section title="Conclusion" icon="🎬">
                    <p className="text-sm text-slate-700 leading-relaxed">{selectedPlan.conclusion}</p>
                  </Section>

                  <Section title="Assessment" icon="✅">
                    <p className="text-sm text-slate-700 leading-relaxed">{selectedPlan.assessment}</p>
                  </Section>

                  {selectedPlan.homework && (
                    <Section title="Homework" icon="📝">
                      <p className="text-sm text-slate-700 leading-relaxed">{selectedPlan.homework}</p>
                    </Section>
                  )}
                </div>

                <button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest px-4 py-3 rounded-xl border-2 border-slate-900 flex items-center justify-center gap-2 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
                  <Download className="w-4 h-4" /> Download as PDF
                </button>
              </div>
            </div>
          ) : (
            // List View
            <div className="space-y-3">
              {plans.map(plan => (
                <div key={plan.id} onClick={() => setSelectedPlan(plan)}
                  className="bg-white border-2 border-slate-900 rounded-2xl shadow-[3px_3px_0px_#0f172a] p-4 hover:shadow-[6px_6px_0px_#0f172a] hover:-translate-y-0.5 transition-all cursor-pointer">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        {plan.isAIGenerated && (
                          <span className="text-[10px] font-black bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <Sparkles className="w-2.5 h-2.5" /> AI
                          </span>
                        )}
                        <span className="text-[10px] font-black bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full">{plan.subject}</span>
                        <span className="text-[10px] font-black bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">{plan.class}</span>
                        <span className="text-[10px] text-slate-400 font-mono">{plan.duration} min</span>
                      </div>
                      <h4 className="text-sm font-black text-slate-900">{plan.title}</h4>
                      <p className="text-xs text-slate-500 mt-0.5">{plan.topic} • {plan.objectives.length} objectives</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Section({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
      <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-2">
        <span>{icon}</span> {title}
      </h4>
      {children}
    </div>
  );
}
