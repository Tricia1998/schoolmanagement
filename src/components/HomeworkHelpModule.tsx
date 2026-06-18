import React, { useState, useRef, useEffect } from 'react';
import {
  Brain, Send, RefreshCw, BookOpen, Sparkles, Copy, CheckCircle,
  ChevronDown, AlertTriangle, X, Lightbulb, Calculator, FlaskConical,
  Globe, Music, Palette, History, MessageSquare, User, Bot,
} from 'lucide-react';

// ── Types ──────────────────────────────────────────────────────────────────
interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  subject?: string;
}

interface QuickPrompt {
  label: string;
  icon: React.ReactNode;
  text: string;
}

// ── Constants ──────────────────────────────────────────────────────────────
const SUBJECTS = [
  { value: 'mathematics',  label: 'Mathematics',  icon: '📐', color: 'bg-blue-100 text-blue-700 border-blue-300' },
  { value: 'science',      label: 'Science',       icon: '🔬', color: 'bg-green-100 text-green-700 border-green-300' },
  { value: 'english',      label: 'English',       icon: '📖', color: 'bg-purple-100 text-purple-700 border-purple-300' },
  { value: 'history',      label: 'History',       icon: '🏛️', color: 'bg-amber-100 text-amber-700 border-amber-300' },
  { value: 'geography',    label: 'Geography',     icon: '🌍', color: 'bg-teal-100 text-teal-700 border-teal-300' },
  { value: 'physics',      label: 'Physics',       icon: '⚛️', color: 'bg-indigo-100 text-indigo-700 border-indigo-300' },
  { value: 'chemistry',    label: 'Chemistry',     icon: '⚗️', color: 'bg-red-100 text-red-700 border-red-300' },
  { value: 'biology',      label: 'Biology',       icon: '🧬', color: 'bg-emerald-100 text-emerald-700 border-emerald-300' },
  { value: 'art',          label: 'Art',           icon: '🎨', color: 'bg-pink-100 text-pink-700 border-pink-300' },
  { value: 'music',        label: 'Music',         icon: '🎵', color: 'bg-violet-100 text-violet-700 border-violet-300' },
  { value: 'general',      label: 'General',       icon: '💡', color: 'bg-slate-100 text-slate-700 border-slate-300' },
];

const GRADE_LEVELS = [
  'ECD / Grade R', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4',
  'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9',
  'Grade 10', 'Grade 11', 'Grade 12',
];

const now = () => new Date().toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' });

// ── Message bubble component ───────────────────────────────────────────────
function MessageBubble({ msg, onCopy }: { msg: Message; onCopy: (text: string) => void }) {
  const isUser = msg.role === 'user';
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    onCopy(msg.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Render markdown-like formatting (bold, code blocks, numbered lists)
  const renderContent = (text: string) => {
    const lines = text.split('\n');
    return lines.map((line, i) => {
      // Code block line
      if (line.startsWith('```') || line.startsWith('    ')) {
        return <code key={i} className="block bg-slate-800 text-emerald-300 text-[11px] font-mono px-3 py-1 rounded my-0.5">{line.replace(/^```\w*/, '').replace(/^    /, '')}</code>;
      }
      // Heading
      if (line.startsWith('## ')) return <p key={i} className="font-black text-slate-900 text-sm mt-3 mb-1">{line.slice(3)}</p>;
      if (line.startsWith('# '))  return <p key={i} className="font-black text-slate-900 text-base mt-3 mb-1">{line.slice(2)}</p>;
      // Bullet
      if (line.startsWith('- ') || line.startsWith('* ')) {
        return <li key={i} className="ml-4 text-sm list-disc">{formatInline(line.slice(2))}</li>;
      }
      // Numbered list
      if (/^\d+\.\s/.test(line)) {
        return <li key={i} className="ml-4 text-sm list-decimal">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>;
      }
      // Empty line
      if (!line.trim()) return <br key={i} />;
      return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>;
    });
  };

  const formatInline = (text: string) => {
    // Bold **text**
    const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**'))
        return <strong key={i} className="font-black">{part.slice(2, -2)}</strong>;
      if (part.startsWith('`') && part.endsWith('`'))
        return <code key={i} className="bg-slate-200 text-indigo-700 text-[11px] font-mono px-1.5 py-0.5 rounded">{part.slice(1, -1)}</code>;
      return part;
    });
  };

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'} items-start group`}>
      {/* Avatar */}
      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1 border-2 ${
        isUser ? 'bg-indigo-600 border-indigo-700' : 'bg-slate-900 border-slate-700'
      }`}>
        {isUser ? <User className="w-4 h-4 text-white" /> : <Bot className="w-4 h-4 text-white" />}
      </div>

      {/* Bubble */}
      <div className={`max-w-[80%] rounded-2xl px-4 py-3 relative border-2 shadow-[2px_2px_0px_#0f172a] ${
        isUser
          ? 'bg-indigo-600 text-white border-indigo-800 rounded-tr-sm'
          : 'bg-white text-slate-800 border-slate-900 rounded-tl-sm'
      }`}>
        {msg.subject && !isUser && (
          <span className="text-[9px] font-black uppercase tracking-widest text-indigo-500 block mb-1">
            {SUBJECTS.find(s => s.value === msg.subject)?.icon} {msg.subject}
          </span>
        )}
        <div className={isUser ? 'text-white [&_strong]:text-white [&_code]:bg-indigo-500 [&_code]:text-white' : ''}>
          {renderContent(msg.content)}
        </div>
        <div className={`flex items-center justify-between mt-2 pt-1 border-t ${isUser ? 'border-indigo-500' : 'border-slate-100'}`}>
          <span className={`text-[9px] font-mono ${isUser ? 'text-indigo-300' : 'text-slate-400'}`}>{msg.timestamp}</span>
          {!isUser && (
            <button onClick={handleCopy} className="opacity-0 group-hover:opacity-100 transition-opacity">
              {copied
                ? <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                : <Copy className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600" />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Typing indicator ───────────────────────────────────────────────────────
function TypingIndicator() {
  return (
    <div className="flex gap-3 items-start">
      <div className="w-8 h-8 rounded-full bg-slate-900 border-2 border-slate-700 flex items-center justify-center shrink-0">
        <Bot className="w-4 h-4 text-white" />
      </div>
      <div className="bg-white border-2 border-slate-900 rounded-2xl rounded-tl-sm px-4 py-3 shadow-[2px_2px_0px_#0f172a]">
        <div className="flex items-center gap-1.5 py-1">
          <div className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '0ms' }} />
          <div className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '150ms' }} />
          <div className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────
interface Props {
  studentName?: string;
  gradeLevel?: string;
  currentUserRole: string;
}

export default function HomeworkHelpModule({ studentName, gradeLevel, currentUserRole }: Props) {
  const [messages, setMessages]     = useState<Message[]>([]);
  const [input, setInput]           = useState('');
  const [subject, setSubject]       = useState('general');
  const [grade, setGrade]           = useState(gradeLevel || 'Grade 7');
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState<string | null>(null);
  const [showSubjects, setShowSubjects] = useState(false);
  const [copiedText, setCopiedText] = useState('');
  const messagesEndRef              = useRef<HTMLDivElement>(null);
  const inputRef                    = useRef<HTMLTextAreaElement>(null);

  const selectedSubject = SUBJECTS.find(s => s.value === subject) || SUBJECTS[SUBJECTS.length - 1];

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Welcome message on mount
  useEffect(() => {
    setMessages([{
      id: 'welcome',
      role: 'assistant',
      content: `Hello${studentName ? ` ${studentName}` : ''}! 👋 I'm your AI homework helper. I can help you with:\n\n- **Explaining concepts** step by step\n- **Solving problems** with full working shown\n- **Checking your answers** and explaining mistakes\n- **Essay writing** tips and structure\n- **Study tips** for exams\n\nJust type your question below, select your subject, and let's get started! 🚀`,
      timestamp: now(),
    }]);
  }, []);

  const QUICK_PROMPTS: QuickPrompt[] = [
    { label: 'Explain this',     icon: <Lightbulb className="w-3 h-3" />, text: 'Can you explain this concept to me: ' },
    { label: 'Show working',     icon: <Calculator className="w-3 h-3" />, text: 'Show me step by step how to solve: ' },
    { label: 'Check my answer',  icon: <CheckCircle className="w-3 h-3" />, text: 'Check my answer: my question was [question] and I got [answer]' },
    { label: 'Write an essay',   icon: <BookOpen className="w-3 h-3" />, text: 'Help me write an essay about: ' },
    { label: 'Study tips',       icon: <Brain className="w-3 h-3" />, text: 'Give me study tips for ' },
    { label: 'Make it simpler',  icon: <Sparkles className="w-3 h-3" />, text: 'Explain this in simpler terms for a student: ' },
  ];

  const sendMessage = async (text?: string) => {
    const question = (text ?? input).trim();
    if (!question || loading) return;

    const userMsg: Message = {
      id: `user_${Date.now()}`,
      role: 'user',
      content: question,
      timestamp: now(),
      subject,
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    setError(null);

    // Build chat history for context (last 6 messages)
    const history = messages.slice(-6).map(m => ({
      role: m.role,
      content: m.content,
    }));

    try {
      const res = await fetch('/api/homework-help', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, subject, grade, history }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || `Server error ${res.status}`);
      }

      const data = await res.json();
      const aiMsg: Message = {
        id: `ai_${Date.now()}`,
        role: 'assistant',
        content: data.text,
        timestamp: now(),
        subject,
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setMessages([{
      id: `welcome_${Date.now()}`,
      role: 'assistant',
      content: 'Chat cleared. Ask me anything! 😊',
      timestamp: now(),
    }]);
    setError(null);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedText(text);
    setTimeout(() => setCopiedText(''), 2000);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-180px)] min-h-[600px] space-y-4">

      {/* Header */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a]">
            <Brain className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900 uppercase tracking-widest">AI Homework Help</h2>
            <p className="text-[10px] text-slate-500 font-black uppercase tracking-wider">Powered by Gemini AI</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Grade selector */}
          <select
            value={grade}
            onChange={e => setGrade(e.target.value)}
            className="border-2 border-slate-900 rounded-xl px-3 py-2 text-xs font-black bg-white shadow-[2px_2px_0px_#0f172a] focus:outline-none focus:border-indigo-500"
          >
            {GRADE_LEVELS.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
          {/* Clear */}
          <button onClick={clearChat}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border-2 border-slate-900 bg-white text-slate-700 font-black text-xs uppercase tracking-widest shadow-[2px_2px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
            <RefreshCw className="w-3.5 h-3.5" /> Clear
          </button>
        </div>
      </div>

      {/* Subject selector */}
      <div className="flex flex-wrap gap-1.5 flex-shrink-0">
        {SUBJECTS.map(s => (
          <button key={s.value} onClick={() => setSubject(s.value)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 text-[11px] font-black transition-all ${
              subject === s.value
                ? 'bg-indigo-600 text-white border-slate-900 shadow-[2px_2px_0px_#0f172a]'
                : 'bg-white text-slate-600 border-slate-300 hover:border-indigo-400 hover:text-indigo-700'
            }`}>
            <span>{s.icon}</span> {s.label}
          </button>
        ))}
      </div>

      {/* Chat window */}
      <div className="flex-1 bg-slate-50 border-2 border-slate-900 rounded-2xl shadow-[3px_3px_0px_#0f172a] overflow-hidden flex flex-col min-h-0">

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth">
          {messages.map(msg => (
            <MessageBubble key={msg.id} msg={msg} onCopy={copyToClipboard} />
          ))}
          {loading && <TypingIndicator />}
          {error && (
            <div className="flex items-start gap-2 bg-red-50 border-2 border-red-300 rounded-2xl p-3">
              <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-xs font-black text-red-700">
                  {error.includes('busy') || error.includes('503') ? '⏳ AI is temporarily busy' : 'Something went wrong'}
                </p>
                <p className="text-[11px] text-red-600">{error}</p>
              </div>
              <div className="flex gap-1">
                {(error.includes('busy') || error.includes('503') || error.includes('UNAVAILABLE')) && (
                  <button onClick={() => { setError(null); sendMessage(messages[messages.length - 1]?.role === 'user' ? messages[messages.length - 1].content : undefined); }}
                    className="text-[10px] font-black text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-2 py-1 rounded-lg border border-indigo-200 transition-colors whitespace-nowrap">
                    Retry
                  </button>
                )}
                <button onClick={() => setError(null)}><X className="w-4 h-4 text-red-400 hover:text-red-600" /></button>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick prompts */}
        <div className="px-4 py-2 border-t border-slate-200 bg-white flex gap-2 overflow-x-auto flex-shrink-0">
          {QUICK_PROMPTS.map(q => (
            <button key={q.label} onClick={() => setInput(q.text)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-[10px] font-black text-slate-600 whitespace-nowrap hover:border-indigo-400 hover:text-indigo-700 hover:bg-indigo-50 transition-all shrink-0">
              {q.icon} {q.label}
            </button>
          ))}
        </div>

        {/* Input area */}
        <div className="p-4 border-t-2 border-slate-900 bg-white flex-shrink-0">
          <div className="flex gap-3 items-end">
            {/* Subject badge */}
            <div className={`flex items-center gap-1 px-2 py-1.5 rounded-xl border-2 text-[10px] font-black shrink-0 ${selectedSubject.color} border-current`}>
              <span>{selectedSubject.icon}</span>
            </div>

            {/* Text area */}
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={`Ask a ${selectedSubject.label} question… (Enter to send, Shift+Enter for new line)`}
                rows={2}
                disabled={loading}
                className="w-full border-2 border-slate-300 rounded-xl px-4 py-2.5 text-sm resize-none focus:outline-none focus:border-indigo-500 disabled:opacity-50 pr-12"
              />
              <span className="absolute bottom-2 right-3 text-[9px] text-slate-300 font-mono">
                {input.length > 0 ? `${input.length}` : 'Enter ↵'}
              </span>
            </div>

            {/* Send button */}
            <button
              onClick={() => sendMessage()}
              disabled={loading || !input.trim()}
              className="w-11 h-11 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] flex items-center justify-center transition-all hover:-translate-y-0.5 disabled:translate-y-0 shrink-0"
            >
              {loading
                ? <RefreshCw className="w-4 h-4 animate-spin" />
                : <Send className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-[9px] text-slate-400 mt-2 text-center font-mono">
            AI can make mistakes — always verify important answers with your teacher
          </p>
        </div>
      </div>
    </div>
  );
}
