import React, { useState } from 'react';
import { CheckCircle, Plus, Search, Trash2, X, Eye, EyeOff } from 'lucide-react';

// ── Types ──────────────────────────────────────────────────────────────────
export interface PracticeQuestion {
  id: string;
  subject: string;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  class: string;
  createdBy: string;
  createdAt: string;
}

// ── Seed Data ──────────────────────────────────────────────────────────────
const SEED_QUESTIONS: PracticeQuestion[] = [
  {
    id: 'pq001',
    subject: 'Mathematics',
    topic: 'Quadratic Equations',
    difficulty: 'Medium',
    class: 'Form 3',
    question: 'Solve for x: x² - 5x + 6 = 0',
    options: ['x = 2 or x = 3', 'x = 1 or x = 6', 'x = -2 or x = -3', 'x = 0 or x = 5'],
    correctAnswer: 'x = 2 or x = 3',
    explanation: 'Factor the equation: (x - 2)(x - 3) = 0, therefore x = 2 or x = 3',
    createdBy: 'Dr. Kamau',
    createdAt: '2026-05-20'
  },
  {
    id: 'pq002',
    subject: 'Science',
    topic: 'Photosynthesis',
    difficulty: 'Easy',
    class: 'Form 2',
    question: 'What is the main product of photosynthesis?',
    options: ['Oxygen', 'Carbon dioxide', 'Glucose', 'Water'],
    correctAnswer: 'Glucose',
    explanation: 'Plants produce glucose (sugar) as the main product, with oxygen as a byproduct.',
    createdBy: 'Ms. Wanjiru',
    createdAt: '2026-05-18'
  },
  {
    id: 'pq003',
    subject: 'Mathematics',
    topic: 'Trigonometry',
    difficulty: 'Hard',
    class: 'Form 4',
    question: 'If sin θ = 3/5 and θ is acute, find cos θ',
    options: ['4/5', '3/4', '5/3', '5/4'],
    correctAnswer: '4/5',
    explanation: 'Using Pythagoras: cos²θ = 1 - sin²θ = 1 - 9/25 = 16/25, so cos θ = 4/5',
    createdBy: 'Dr. Kamau',
    createdAt: '2026-05-15'
  },
  {
    id: 'pq004',
    subject: 'English',
    topic: 'Grammar',
    difficulty: 'Easy',
    class: 'Form 1',
    question: 'Identify the verb in: "The students study hard every day."',
    options: ['students', 'study', 'hard', 'every'],
    correctAnswer: 'study',
    explanation: 'Study is the action word (verb) in this sentence.',
    createdBy: 'Mr. Omondi',
    createdAt: '2026-05-12'
  },
  {
    id: 'pq005',
    subject: 'Kiswahili',
    topic: 'Sarufi',
    difficulty: 'Medium',
    class: 'Form 2',
    question: 'Ainisha neno "mtoto" kwa wingi',
    options: ['watoto', 'mitoto', 'matoto', 'vitoto'],
    correctAnswer: 'watoto',
    explanation: 'Neno "mtoto" ni nomino ya ngeli ya M-WA, kwa hivyo wingi wake ni "watoto"',
    createdBy: 'Ms. Akinyi',
    createdAt: '2026-05-10'
  },
  {
    id: 'pq006',
    subject: 'Science',
    topic: 'Electricity',
    difficulty: 'Medium',
    class: 'Form 3',
    question: 'Calculate the resistance if V = 12V and I = 3A',
    options: ['4Ω', '9Ω', '36Ω', '15Ω'],
    correctAnswer: '4Ω',
    explanation: 'Using Ohm\'s Law: R = V/I = 12/3 = 4Ω',
    createdBy: 'Dr. Njoroge',
    createdAt: '2026-05-08'
  }
];

const SUBJECTS = ['All', 'Mathematics', 'Science', 'English', 'Kiswahili', 'History', 'Geography', 'Computer Studies', 'Agriculture'];
const CLASSES = ['All', 'Form 1', 'Form 2', 'Form 3', 'Form 4', 'Grade 8', 'Grade 9'];

// ── Component ──────────────────────────────────────────────────────────────
interface Props {
  currentUserRole: string;
  currentUserName: string;
}

export default function PracticeQuestionsModule({ currentUserRole, currentUserName }: Props) {
  const [questions, setQuestions] = useState<PracticeQuestion[]>(SEED_QUESTIONS);
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [classFilter, setClassFilter] = useState('All');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [revealedAnswers, setRevealedAnswers] = useState<Set<string>>(new Set());
  const [isAddingQuestion, setIsAddingQuestion] = useState(false);
  const [questionForm, setQuestionForm] = useState({
    subject: 'Mathematics',
    topic: '',
    difficulty: 'Medium' as PracticeQuestion['difficulty'],
    class: 'Form 3',
    question: '',
    optionA: '',
    optionB: '',
    optionC: '',
    optionD: '',
    correctAnswer: '',
    explanation: ''
  });

  const canEdit = ['Super Admin', 'Administrator', 'Teacher'].includes(currentUserRole);

  const filteredQuestions = questions.filter(q => {
    const matchSearch = q.question.toLowerCase().includes(searchQuery.toLowerCase()) || 
                       q.topic.toLowerCase().includes(searchQuery.toLowerCase());
    const matchSubject = subjectFilter === 'All' || q.subject === subjectFilter;
    const matchClass = classFilter === 'All' || q.class === classFilter;
    return matchSearch && matchSubject && matchClass;
  });

  const handleSelectAnswer = (questionId: string, answer: string) => {
    setSelectedAnswers(prev => ({ ...prev, [questionId]: answer }));
  };

  const handleRevealAnswer = (questionId: string) => {
    if (selectedAnswers[questionId]) {
      setRevealedAnswers(prev => new Set([...prev, questionId]));
    }
  };

  const handleAddQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionForm.question || !questionForm.correctAnswer) {
      alert('Question and correct answer are required');
      return;
    }

    const options = [
      questionForm.optionA,
      questionForm.optionB,
      questionForm.optionC,
      questionForm.optionD
    ].filter(Boolean);

    if (options.length < 2) {
      alert('At least 2 options are required');
      return;
    }

    const newQuestion: PracticeQuestion = {
      id: 'pq' + Date.now(),
      subject: questionForm.subject,
      topic: questionForm.topic,
      difficulty: questionForm.difficulty,
      class: questionForm.class,
      question: questionForm.question,
      options,
      correctAnswer: questionForm.correctAnswer,
      explanation: questionForm.explanation,
      createdBy: currentUserName,
      createdAt: new Date().toISOString().slice(0, 10)
    };

    setQuestions(prev => [newQuestion, ...prev]);
    fetch('/api/practice-questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...newQuestion, options: newQuestion.options }),
    }).catch(err => console.error('PracticeQuestion save error:', err));
    setIsAddingQuestion(false);
    setQuestionForm({
      subject: 'Mathematics',
      topic: '',
      difficulty: 'Medium',
      class: 'Form 3',
      question: '',
      optionA: '',
      optionB: '',
      optionC: '',
      optionD: '',
      correctAnswer: '',
      explanation: ''
    });
  };

  const handleDeleteQuestion = (id: string) => {
    if (confirm('Delete this question?')) {
      setQuestions(prev => prev.filter(q => q.id !== id));
      fetch(`/api/practice-questions/${id}`, { method: 'DELETE' })
        .catch(err => console.error('PracticeQuestion delete error:', err));
    }
  };

  const getAnswerStatus = (questionId: string, option: string) => {
    const question = questions.find(q => q.id === questionId);
    const selected = selectedAnswers[questionId];
    const revealed = revealedAnswers.has(questionId);

    if (!revealed) {
      return selected === option ? 'selected' : 'default';
    }

    if (option === question?.correctAnswer) {
      return 'correct';
    }
    if (selected === option && option !== question?.correctAnswer) {
      return 'incorrect';
    }
    return 'default';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-slate-900">Practice Questions</h2>
          <p className="text-slate-500 mt-1">Interactive practice questions with instant feedback</p>
        </div>
        {canEdit && (
          <button onClick={() => setIsAddingQuestion(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-widest px-4 py-3 rounded-2xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
            <Plus className="w-4 h-4" /> Add Question
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Questions', value: questions.length, color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
          { label: 'Attempted', value: Object.keys(selectedAnswers).length, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
          { label: 'Completed', value: revealedAnswers.size, color: 'bg-purple-50 text-purple-700 border-purple-200' },
          { label: 'Correct Rate', value: `${revealedAnswers.size > 0 ? Math.round((Array.from(revealedAnswers).filter(id => {
            const q = questions.find(question => question.id === id);
            return selectedAnswers[id] === q?.correctAnswer;
          }).length / revealedAnswers.size) * 100) : 0}%`, color: 'bg-amber-50 text-amber-700 border-amber-200' },
        ].map(stat => (
          <div key={stat.label} className={`rounded-2xl border-2 p-4 ${stat.color}`}>
            <div className="text-2xl font-black">{stat.value}</div>
            <div className="text-xs font-black uppercase tracking-wider mt-1 opacity-70">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search questions or topics..."
            className="w-full pl-10 pr-4 py-3 border-2 border-slate-200 rounded-xl text-sm focus:border-indigo-500 focus:outline-none" />
        </div>
        <select value={subjectFilter} onChange={e => setSubjectFilter(e.target.value)}
          className="border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-black bg-white">
          {SUBJECTS.map(s => <option key={s}>{s}</option>)}
        </select>
        <select value={classFilter} onChange={e => setClassFilter(e.target.value)}
          className="border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-black bg-white">
          {CLASSES.map(c => <option key={c}>{c}</option>)}
        </select>
      </div>

      {/* Questions List */}
      <div className="space-y-6">
        {filteredQuestions.map(question => {
          const isRevealed = revealedAnswers.has(question.id);
          const selectedAnswer = selectedAnswers[question.id];
          const isCorrect = selectedAnswer === question.correctAnswer;

          return (
            <div key={question.id} className="bg-white border-2 border-slate-900 rounded-2xl shadow-[3px_3px_0px_#0f172a] p-6 space-y-4">
              {/* Question Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-3">
                    <span className="text-[10px] font-black bg-indigo-50 text-indigo-700 px-2 py-1 rounded-full uppercase tracking-wider">{question.subject}</span>
                    <span className="text-[10px] font-black bg-purple-50 text-purple-700 px-2 py-1 rounded-full">{question.topic}</span>
                    <span className="text-[10px] font-black bg-slate-100 text-slate-600 px-2 py-1 rounded-full">{question.class}</span>
                    <span className={`text-[10px] font-black px-2 py-1 rounded-full ${
                      question.difficulty === 'Easy' ? 'bg-emerald-50 text-emerald-700' : 
                      question.difficulty === 'Medium' ? 'bg-amber-50 text-amber-700' : 
                      'bg-red-50 text-red-700'
                    }`}>
                      {question.difficulty}
                    </span>
                  </div>
                  <h3 className="text-lg font-black text-slate-900 leading-tight">{question.question}</h3>
                </div>
                {canEdit && (
                  <button onClick={() => handleDeleteQuestion(question.id)}
                    className="p-2 text-red-500 hover:text-red-700 bg-red-50 hover:bg-red-100 rounded-lg border border-red-200 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Options */}
              <div className="space-y-3">
                {question.options.map((option, idx) => {
                  const status = getAnswerStatus(question.id, option);
                  return (
                    <button
                      key={idx}
                      onClick={() => !isRevealed && handleSelectAnswer(question.id, option)}
                      disabled={isRevealed}
                      className={`w-full text-left p-4 rounded-xl border-2 transition-all flex items-center gap-3 ${
                        status === 'correct' ? 'bg-emerald-50 border-emerald-500 text-emerald-900' :
                        status === 'incorrect' ? 'bg-red-50 border-red-500 text-red-900' :
                        status === 'selected' ? 'bg-indigo-50 border-indigo-500 text-indigo-900' :
                        'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      } ${!isRevealed ? 'cursor-pointer' : 'cursor-default'}`}
                    >
                      <span className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-black ${
                        status === 'correct' ? 'bg-emerald-500 text-white' :
                        status === 'incorrect' ? 'bg-red-500 text-white' :
                        status === 'selected' ? 'bg-indigo-500 text-white' :
                        'bg-white border-2 border-slate-300 text-slate-600'
                      }`}>
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="font-semibold">{option}</span>
                      {status === 'correct' && <CheckCircle className="w-5 h-5 text-emerald-600 ml-auto" />}
                    </button>
                  );
                })}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2">
                {!isRevealed ? (
                  <button
                    onClick={() => handleRevealAnswer(question.id)}
                    disabled={!selectedAnswer}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 text-sm font-black transition-all ${
                      selectedAnswer 
                        ? 'bg-indigo-600 hover:bg-indigo-700 text-white border-slate-900 shadow-[2px_2px_0px_#0f172a]'
                        : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                    }`}
                  >
                    <Eye className="w-4 h-4" />
                    Show Answer
                  </button>
                ) : (
                  <div className="flex items-center gap-2 text-sm">
                    <span className={`px-3 py-1.5 rounded-full font-black text-xs uppercase tracking-wider ${
                      isCorrect ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                    }`}>
                      {isCorrect ? '✓ Correct' : '✗ Incorrect'}
                    </span>
                  </div>
                )}
              </div>

              {/* Explanation (shown after revealing answer) */}
              {isRevealed && (
                <div className="bg-slate-50 border-2 border-slate-200 rounded-xl p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black text-slate-700 uppercase tracking-wider">💡 Explanation:</span>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">{question.explanation}</p>
                  <div className="text-xs text-slate-400 pt-2 border-t border-slate-200">
                    Created by {question.createdBy} on {question.createdAt}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add Question Modal */}
      {isAddingQuestion && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[6px_6px_0px_#0f172a] w-full max-w-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-black text-slate-900">Add Practice Question</h3>
              <button onClick={() => setIsAddingQuestion(false)} className="p-2 hover:bg-slate-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddQuestion} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-2">Subject</label>
                  <select value={questionForm.subject} onChange={e => setQuestionForm(f => ({ ...f, subject: e.target.value }))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                    {SUBJECTS.filter(s => s !== 'All').map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-2">Class</label>
                  <select value={questionForm.class} onChange={e => setQuestionForm(f => ({ ...f, class: e.target.value }))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                    {CLASSES.filter(c => c !== 'All').map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-2">Topic</label>
                  <input value={questionForm.topic} onChange={e => setQuestionForm(f => ({ ...f, topic: e.target.value }))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" placeholder="e.g. Quadratic Equations" />
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-2">Difficulty</label>
                  <select value={questionForm.difficulty} onChange={e => setQuestionForm(f => ({ ...f, difficulty: e.target.value as any }))}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                    <option>Easy</option><option>Medium</option><option>Hard</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-2">Question *</label>
                <textarea value={questionForm.question} onChange={e => setQuestionForm(f => ({ ...f, question: e.target.value }))}
                  rows={3} className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm resize-none" placeholder="Enter the question..." />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {(['optionA', 'optionB', 'optionC', 'optionD'] as const).map((opt, idx) => (
                  <div key={opt}>
                    <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-2">Option {String.fromCharCode(65 + idx)}</label>
                    <input value={questionForm[opt]} onChange={e => setQuestionForm(f => ({ ...f, [opt]: e.target.value }))}
                      className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" placeholder={`Option ${String.fromCharCode(65 + idx)}`} />
                  </div>
                ))}
              </div>

              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-2">Correct Answer *</label>
                <input value={questionForm.correctAnswer} onChange={e => setQuestionForm(f => ({ ...f, correctAnswer: e.target.value }))}
                  className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" placeholder="Enter the correct answer exactly as written in options" />
              </div>

              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-2">Explanation</label>
                <textarea value={questionForm.explanation} onChange={e => setQuestionForm(f => ({ ...f, explanation: e.target.value }))}
                  rows={2} className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm resize-none" placeholder="Explain why this is the correct answer..." />
              </div>

              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setIsAddingQuestion(false)}
                  className="flex-1 py-3 rounded-xl border-2 border-slate-200 text-sm font-black text-slate-600 hover:bg-slate-50 transition-colors">
                  Cancel
                </button>
                <button type="submit"
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm py-3 rounded-xl border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] transition-all">
                  Add Question
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}