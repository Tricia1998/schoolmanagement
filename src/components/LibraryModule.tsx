import React, { useState, useRef } from 'react';
import { BookOpen, Plus, Search, Check, Upload, Download, Eye, Trash2, FileText, File } from 'lucide-react';
import { Student } from '../types';

// ── Types ──────────────────────────────────────────────────────────────────
export interface DigitalFile {
  name: string;
  size: number;       // bytes
  type: string;       // MIME
  dataUrl: string;    // base64 data URL for in-browser preview/download
  uploadedAt: string;
  uploadedBy: string;
}

export interface LibraryBook {
  id: string;
  title: string;
  author: string;
  isbn: string;
  subject: string;
  copies: number;
  availableCopies: number;
  publisher: string;
  year: number;
  location: string;
  digitalFile?: DigitalFile;   // soft-copy attachment
  description?: string;
}

export interface BorrowRecord {
  id: string;
  bookId: string;
  studentId: string;
  borrowDate: string;
  dueDate: string;
  returnDate?: string;
  status: 'Borrowed' | 'Returned' | 'Overdue';
  fine: number;
}

// ── Seed data ──────────────────────────────────────────────────────────────
const SEED_BOOKS: LibraryBook[] = [
  { id: 'bk001', title: 'New General Mathematics Form 3', author: 'J.B. Channon', isbn: '978-0-582-60338-3', subject: 'Mathematics', copies: 30, availableCopies: 18, publisher: 'Longman', year: 2018, location: 'Shelf A1', description: 'Comprehensive secondary mathematics covering algebra, geometry and statistics.' },
  { id: 'bk002', title: 'Comprehensive Biology', author: 'E.O. Eze', isbn: '978-978-175-000-1', subject: 'Science', copies: 25, availableCopies: 12, publisher: 'A-Johnson', year: 2020, location: 'Shelf B2', description: 'Full biology curriculum for secondary school students.' },
  { id: 'bk003', title: 'Longman English Grammar', author: 'L.G. Alexander', isbn: '978-0-582-55892-6', subject: 'English', copies: 40, availableCopies: 30, publisher: 'Longman', year: 2019, location: 'Shelf C1' },
  { id: 'bk004', title: 'History of East Africa', author: 'B.A. Ogot', isbn: '978-9966-46-000-2', subject: 'History', copies: 20, availableCopies: 15, publisher: 'EAEP', year: 2017, location: 'Shelf D3' },
  { id: 'bk005', title: 'Kiswahili Fasaha', author: 'M.A. Mohamed', isbn: '978-9966-25-000-5', subject: 'Kiswahili', copies: 35, availableCopies: 22, publisher: 'Oxford', year: 2021, location: 'Shelf E1' },
  { id: 'bk006', title: 'Certificate Geography', author: 'P.O. Ochieng', isbn: '978-9966-46-001-9', subject: 'Geography', copies: 22, availableCopies: 10, publisher: 'EAEP', year: 2019, location: 'Shelf D1' },
  { id: 'bk007', title: 'Computer Studies for Secondary', author: 'J. Kamau', isbn: '978-9966-25-002-9', subject: 'Computer Studies', copies: 15, availableCopies: 8, publisher: 'Oxford', year: 2022, location: 'Shelf F2' },
  { id: 'bk008', title: 'Practical Agriculture', author: 'S.N. Mwangi', isbn: '978-9966-46-003-3', subject: 'Agriculture', copies: 18, availableCopies: 14, publisher: 'EAEP', year: 2020, location: 'Shelf G1' },
  { id: 'bk009', title: 'Things Fall Apart', author: 'Chinua Achebe', isbn: '978-0-385-47454-2', subject: 'Literature', copies: 25, availableCopies: 20, publisher: 'Heinemann', year: 1958, location: 'Shelf C3', description: 'Classic African novel set in pre-colonial Igbo society.' },
  { id: 'bk010', title: "Weep Not, Child", author: "Ngũgĩ wa Thiong'o", isbn: '978-0-14-118716-5', subject: 'Literature', copies: 20, availableCopies: 16, publisher: 'Penguin', year: 1964, location: 'Shelf C4', description: 'First East African novel published in English.' },
];

const today = '2026-05-29';
const SEED_BORROWS: BorrowRecord[] = [
  { id: 'br001', bookId: 'bk001', studentId: 'std001', borrowDate: '2026-05-10', dueDate: '2026-05-24', status: 'Overdue', fine: 50 },
  { id: 'br002', bookId: 'bk003', studentId: 'std002', borrowDate: '2026-05-20', dueDate: '2026-06-03', status: 'Borrowed', fine: 0 },
  { id: 'br003', bookId: 'bk005', studentId: 'std003', borrowDate: '2026-05-15', dueDate: '2026-05-29', status: 'Borrowed', fine: 0 },
  { id: 'br004', bookId: 'bk002', studentId: 'std004', borrowDate: '2026-05-01', dueDate: '2026-05-15', returnDate: '2026-05-14', status: 'Returned', fine: 0 },
  { id: 'br005', bookId: 'bk009', studentId: 'std006', borrowDate: '2026-05-22', dueDate: '2026-06-05', status: 'Borrowed', fine: 0 },
  { id: 'br006', bookId: 'bk004', studentId: 'std007', borrowDate: '2026-05-05', dueDate: '2026-05-19', status: 'Overdue', fine: 100 },
];

const SUBJECTS_LIB = ['Mathematics', 'Science', 'English', 'History', 'Kiswahili', 'Geography', 'Computer Studies', 'Agriculture', 'Literature', 'Religious Education', 'Other'];

function formatBytes(bytes: number) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

// ── Component ──────────────────────────────────────────────────────────────
interface Props { students: Student[]; currentUserRole: string; currentUserName: string; }

export default function LibraryModule({ students, currentUserRole, currentUserName }: Props) {
  const [books, setBooks] = useState<LibraryBook[]>(SEED_BOOKS);
  const [borrows, setBorrows] = useState<BorrowRecord[]>(SEED_BORROWS);
  const [activeView, setActiveView] = useState<'catalog' | 'digital' | 'borrows'>('catalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [isAddingBook, setIsAddingBook] = useState(false);
  const [isBorrowing, setIsBorrowing] = useState(false);
  const [previewBook, setPreviewBook] = useState<LibraryBook | null>(null);
  const [uploadingBookId, setUploadingBookId] = useState<string | null>(null);
  const [bookForm, setBookForm] = useState({ title: '', author: '', isbn: '', subject: 'Mathematics', copies: '1', publisher: '', year: '2024', location: '', description: '' });
  const [borrowForm, setBorrowForm] = useState({ bookId: '', studentId: '', dueDate: '' });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const addBookFileRef = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<DigitalFile | null>(null);

  // Librarian + Admin + Super Admin can edit
  const canEdit = ['Super Admin', 'Administrator', 'Librarian'].includes(currentUserRole);
  // Students/Parents can only read digital books
  const canReadDigital = true;

  const filteredBooks = books.filter(b => {
    const matchSearch = b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.subject.toLowerCase().includes(searchQuery.toLowerCase());
    const matchSubject = subjectFilter === 'All' || b.subject === subjectFilter;
    return matchSearch && matchSubject;
  });

  const digitalBooks = books.filter(b => b.digitalFile);
  const activeBorrows = borrows.filter(b => b.status !== 'Returned');
  const overdueBorrows = borrows.filter(b => b.status === 'Overdue');

  // ── File reading helper ──────────────────────────────────────────────────
  const readFileAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  // ── Upload soft copy to existing book ───────────────────────────────────
  const handleUploadToBook = async (e: React.ChangeEvent<HTMLInputElement>, bookId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ['application/pdf', 'application/epub+zip', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
    if (!allowed.includes(file.type) && !file.name.endsWith('.epub')) {
      alert('Only PDF, EPUB, DOCX, or TXT files are supported.'); return;
    }
    if (file.size > 50 * 1024 * 1024) { alert('File must be under 50 MB.'); return; }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const df: DigitalFile = { name: file.name, size: file.size, type: file.type, dataUrl, uploadedAt: today, uploadedBy: currentUserName };
      setBooks(prev => prev.map(b => b.id === bookId ? { ...b, digitalFile: df } : b));
      setUploadingBookId(null);
    } catch { alert('Failed to read file.'); }
    e.target.value = '';
  };

  // ── Capture file during Add Book flow ───────────────────────────────────
  const handleAddBookFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) { alert('File must be under 50 MB.'); return; }
    const dataUrl = await readFileAsDataUrl(file);
    setPendingFile({ name: file.name, size: file.size, type: file.type, dataUrl, uploadedAt: today, uploadedBy: currentUserName });
    e.target.value = '';
  };

  // ── Add book ─────────────────────────────────────────────────────────────
  const handleAddBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookForm.title || !bookForm.author) { alert('Title and author are required.'); return; }
    const copies = Number(bookForm.copies);
    const newBook: LibraryBook = {
      id: 'bk' + Date.now(), title: bookForm.title, author: bookForm.author, isbn: bookForm.isbn,
      subject: bookForm.subject, copies, availableCopies: copies, publisher: bookForm.publisher,
      year: Number(bookForm.year), location: bookForm.location, description: bookForm.description,
      digitalFile: pendingFile ?? undefined,
    };
    setBooks(prev => [...prev, newBook]);
    fetch('/api/library-books', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: newBook.id, title: newBook.title, author: newBook.author, isbn: newBook.isbn,
        category: newBook.subject, copies: newBook.copies, available: newBook.availableCopies,
      }),
    }).catch(err => console.error('LibraryBook save error:', err));
    setIsAddingBook(false);
    setPendingFile(null);
    setBookForm({ title: '', author: '', isbn: '', subject: 'Mathematics', copies: '1', publisher: '', year: '2024', location: '', description: '' });
  };

  // ── Remove digital file ──────────────────────────────────────────────────
  const handleRemoveDigital = (bookId: string) => {
    if (confirm('Remove the digital copy of this book?'))
      setBooks(prev => prev.map(b => b.id === bookId ? { ...b, digitalFile: undefined } : b));
  };

  // ── Download / open digital file ────────────────────────────────────────
  const handleDownload = (df: DigitalFile) => {
    const a = document.createElement('a');
    a.href = df.dataUrl;
    a.download = df.name;
    a.click();
  };

  // ── Borrow ───────────────────────────────────────────────────────────────
  const handleBorrow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!borrowForm.bookId || !borrowForm.studentId || !borrowForm.dueDate) { alert('All fields required.'); return; }
    const book = books.find(b => b.id === borrowForm.bookId);
    if (!book || book.availableCopies < 1) { alert('No physical copies available.'); return; }
    setBorrows(prev => [...prev, { id: 'br' + Date.now(), bookId: borrowForm.bookId, studentId: borrowForm.studentId, borrowDate: today, dueDate: borrowForm.dueDate, status: 'Borrowed', fine: 0 }]);
    setBooks(prev => prev.map(b => b.id === borrowForm.bookId ? { ...b, availableCopies: b.availableCopies - 1 } : b));
    setIsBorrowing(false);
    setBorrowForm({ bookId: '', studentId: '', dueDate: '' });
  };

  const handleReturn = (borrowId: string) => {
    const borrow = borrows.find(b => b.id === borrowId);
    if (!borrow) return;
    setBorrows(prev => prev.map(b => b.id === borrowId ? { ...b, status: 'Returned', returnDate: today } : b));
    setBooks(prev => prev.map(b => b.id === borrow.bookId ? { ...b, availableCopies: b.availableCopies + 1 } : b));
  };

  const getStudentName = (id: string) => students.find(s => s.id === id)?.name ?? 'Unknown';
  const getBookTitle = (id: string) => books.find(b => b.id === id)?.title ?? 'Unknown';

  const fileIcon = (mime: string) => mime.includes('pdf') ? '📄' : mime.includes('epub') ? '📖' : mime.includes('word') ? '📝' : '📃';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-slate-900">Library Management</h2>
          <p className="text-slate-500 mt-1">Physical catalog, digital e-books, and borrowing records.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canEdit && (
            <>
              <button onClick={() => setIsBorrowing(true)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-widest px-4 py-3 rounded-2xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
                <BookOpen className="w-4 h-4" /> Issue Book
              </button>
              <button onClick={() => setIsAddingBook(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest px-4 py-3 rounded-2xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all">
                <Plus className="w-4 h-4" /> Add Book
              </button>
            </>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Titles', value: books.length, color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
          { label: 'Digital Books', value: digitalBooks.length, color: 'bg-purple-50 text-purple-700 border-purple-200' },
          { label: 'Currently Borrowed', value: activeBorrows.length, color: 'bg-amber-50 text-amber-700 border-amber-200' },
          { label: 'Overdue', value: overdueBorrows.length, color: 'bg-red-50 text-red-700 border-red-200' },
        ].map(stat => (
          <div key={stat.label} className={`rounded-2xl border-2 p-4 ${stat.color}`}>
            <div className="text-2xl font-black">{stat.value}</div>
            <div className="text-xs font-black uppercase tracking-wider mt-1 opacity-70">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* View tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit border-2 border-slate-200 flex-wrap">
        {(['catalog', 'digital', 'borrows'] as const).map(v => (
          <button key={v} onClick={() => setActiveView(v)}
            className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${activeView === v ? 'bg-white text-slate-900 shadow-[2px_2px_0px_#0f172a] border-2 border-slate-900' : 'text-slate-500 hover:text-slate-700'}`}>
            {v === 'catalog' ? '📚 Catalog' : v === 'digital' ? '💻 E-Books' : '📋 Borrows'}
          </button>
        ))}
      </div>

      {/* ── CATALOG VIEW ── */}
      {activeView === 'catalog' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search title, author, subject…"
                className="w-full pl-10 pr-4 py-3 border-2 border-slate-200 rounded-xl text-sm focus:border-indigo-500 focus:outline-none" />
            </div>
            <select value={subjectFilter} onChange={e => setSubjectFilter(e.target.value)}
              className="border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-black bg-white">
              <option value="All">All Subjects</option>
              {SUBJECTS_LIB.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>

          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px]">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    {['Title & Author', 'Subject', 'Location', 'Copies', 'Available', 'Digital', 'Status', canEdit ? 'Upload' : ''].filter(Boolean).map(h => (
                      <th key={h} className="px-4 py-3 text-left text-[10px] font-black uppercase tracking-widest">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredBooks.map(book => (
                    <tr key={book.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="text-sm font-black text-slate-900">{book.title}</div>
                        <div className="text-xs text-slate-400 font-semibold">{book.author} · {book.year}</div>
                      </td>
                      <td className="px-4 py-3"><span className="text-xs font-black bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full">{book.subject}</span></td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-600">{book.location}</td>
                      <td className="px-4 py-3 text-sm font-black text-slate-700 text-center">{book.copies}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`text-sm font-black ${book.availableCopies > 0 ? 'text-emerald-600' : 'text-red-600'}`}>{book.availableCopies}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {book.digitalFile ? (
                          <button onClick={() => setPreviewBook(book)} title="View digital copy"
                            className="inline-flex items-center gap-1 text-[10px] font-black text-purple-700 bg-purple-50 hover:bg-purple-100 px-2 py-1 rounded-lg border border-purple-200 transition-colors">
                            <Eye className="w-3 h-3" /> {fileIcon(book.digitalFile.type)}
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-300 font-semibold">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-full ${book.availableCopies > 5 ? 'bg-emerald-50 text-emerald-700' : book.availableCopies > 0 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'}`}>
                          {book.availableCopies > 5 ? 'Available' : book.availableCopies > 0 ? 'Low Stock' : 'All Issued'}
                        </span>
                      </td>
                      {canEdit && (
                        <td className="px-4 py-3">
                          <input type="file" accept=".pdf,.epub,.docx,.txt" className="hidden"
                            ref={uploadingBookId === book.id ? fileInputRef : undefined}
                            onChange={e => handleUploadToBook(e, book.id)} />
                          <button onClick={() => { setUploadingBookId(book.id); setTimeout(() => fileInputRef.current?.click(), 50); }}
                            className="flex items-center gap-1 text-xs font-black text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1.5 rounded-lg border border-indigo-200 transition-colors">
                            <Upload className="w-3 h-3" /> {book.digitalFile ? 'Replace' : 'Upload'}
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {/* Hidden file input for row-level upload */}
          <input type="file" accept=".pdf,.epub,.docx,.txt" className="hidden" ref={fileInputRef}
            onChange={e => uploadingBookId ? handleUploadToBook(e, uploadingBookId) : undefined} />
        </div>
      )}

      {/* ── DIGITAL / E-BOOKS VIEW ── */}
      {activeView === 'digital' && (
        <div className="space-y-4">
          {digitalBooks.length === 0 ? (
            <div className="bg-white border-2 border-dashed border-slate-300 rounded-2xl p-12 text-center space-y-3">
              <Upload className="w-10 h-10 mx-auto text-slate-300" />
              <p className="text-sm font-black text-slate-500">No digital books uploaded yet</p>
              {canEdit && <p className="text-xs text-slate-400">Go to the Catalog tab and click Upload on any book to attach a PDF, EPUB, or DOCX.</p>}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {digitalBooks.map(book => (
                <div key={book.id} className="bg-white border-2 border-slate-900 rounded-2xl shadow-[3px_3px_0px_#0f172a] overflow-hidden flex flex-col">
                  {/* Book colour band */}
                  <div className="h-2 bg-indigo-600" />
                  <div className="p-5 flex-1 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-3xl">{fileIcon(book.digitalFile!.type)}</div>
                      <span className="text-[10px] font-black bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full border border-purple-200 uppercase tracking-wider">Digital</span>
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-slate-900 leading-tight">{book.title}</h4>
                      <p className="text-xs text-slate-400 font-semibold mt-0.5">{book.author} · {book.year}</p>
                    </div>
                    {book.description && <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">{book.description}</p>}
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-black bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full">{book.subject}</span>
                      <span className="text-[10px] text-slate-400 font-mono">{formatBytes(book.digitalFile!.size)}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 font-mono">Uploaded {book.digitalFile!.uploadedAt} by {book.digitalFile!.uploadedBy}</p>
                  </div>
                  <div className="px-5 pb-4 flex gap-2">
                    <button onClick={() => handleDownload(book.digitalFile!)}
                      className="flex-1 flex items-center justify-center gap-1.5 text-xs font-black text-white bg-indigo-600 hover:bg-indigo-700 py-2.5 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] transition-all">
                      <Download className="w-3.5 h-3.5" /> Download
                    </button>
                    {canEdit && (
                      <button onClick={() => handleRemoveDigital(book.id)}
                        className="w-10 flex items-center justify-center text-red-500 hover:text-red-700 bg-red-50 hover:bg-red-100 rounded-xl border-2 border-red-200 transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── BORROWS VIEW ── */}
      {activeView === 'borrows' && (
        <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[4px_4px_0px_#0f172a] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead>
                <tr className="bg-slate-900 text-white">
                  {['Student', 'Book', 'Borrowed', 'Due Date', 'Status', 'Fine (USD)', 'Action'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-[10px] font-black uppercase tracking-widest">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {borrows.map(b => (
                  <tr key={b.id} className={`hover:bg-slate-50/50 transition-colors ${b.status === 'Overdue' ? 'bg-red-50/30' : ''}`}>
                    <td className="px-4 py-3 text-sm font-black text-slate-900">{getStudentName(b.studentId)}</td>
                    <td className="px-4 py-3 text-sm text-slate-700 font-semibold max-w-[180px] truncate">{getBookTitle(b.bookId)}</td>
                    <td className="px-4 py-3 text-xs font-mono text-slate-500">{b.borrowDate}</td>
                    <td className="px-4 py-3 text-xs font-mono text-slate-500">{b.dueDate}</td>
                    <td className="px-4 py-3">
                      <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-full ${b.status === 'Returned' ? 'bg-emerald-50 text-emerald-700' : b.status === 'Overdue' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>
                        {b.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm font-black text-red-600">{b.fine > 0 ? b.fine : '—'}</td>
                    <td className="px-4 py-3">
                      {b.status !== 'Returned' && canEdit && (
                        <button onClick={() => handleReturn(b.id)}
                          className="flex items-center gap-1 text-xs font-black text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg border border-emerald-200 transition-colors">
                          <Check className="w-3 h-3" /> Return
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── ADD BOOK MODAL ── */}
      {isAddingBook && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[6px_6px_0px_#0f172a] w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-black text-slate-900">Add Book to Catalog</h3>
            <form onSubmit={handleAddBook} className="space-y-3">
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Title *</label>
                <input value={bookForm.title} onChange={e => setBookForm(f => ({ ...f, title: e.target.value }))} className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" placeholder="Book title" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Author *</label>
                  <input value={bookForm.author} onChange={e => setBookForm(f => ({ ...f, author: e.target.value }))} className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" placeholder="Author name" />
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">ISBN</label>
                  <input value={bookForm.isbn} onChange={e => setBookForm(f => ({ ...f, isbn: e.target.value }))} className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" placeholder="ISBN" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Subject</label>
                  <select value={bookForm.subject} onChange={e => setBookForm(f => ({ ...f, subject: e.target.value }))} className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                    {SUBJECTS_LIB.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Physical Copies</label>
                  <input type="number" value={bookForm.copies} onChange={e => setBookForm(f => ({ ...f, copies: e.target.value }))} className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" min="0" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Publisher</label>
                  <input value={bookForm.publisher} onChange={e => setBookForm(f => ({ ...f, publisher: e.target.value }))} className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" placeholder="Publisher" />
                </div>
                <div>
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Year</label>
                  <input type="number" value={bookForm.year} onChange={e => setBookForm(f => ({ ...f, year: e.target.value }))} className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Shelf Location</label>
                <input value={bookForm.location} onChange={e => setBookForm(f => ({ ...f, location: e.target.value }))} className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" placeholder="e.g. Shelf A1" />
              </div>
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Description</label>
                <textarea value={bookForm.description} onChange={e => setBookForm(f => ({ ...f, description: e.target.value }))} rows={2} className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm resize-none" placeholder="Short description (optional)" />
              </div>
              {/* Digital file upload */}
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Attach Digital Copy (PDF / EPUB / DOCX)</label>
                <div className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-colors ${pendingFile ? 'border-indigo-400 bg-indigo-50' : 'border-slate-300 hover:border-indigo-400 hover:bg-indigo-50/30'}`}
                  onClick={() => addBookFileRef.current?.click()}>
                  {pendingFile ? (
                    <div className="flex items-center justify-center gap-2">
                      <span className="text-xl">{fileIcon(pendingFile.type)}</span>
                      <div className="text-left">
                        <p className="text-xs font-black text-indigo-700">{pendingFile.name}</p>
                        <p className="text-[10px] text-slate-400">{formatBytes(pendingFile.size)}</p>
                      </div>
                      <button type="button" onClick={e => { e.stopPropagation(); setPendingFile(null); }}
                        className="ml-2 text-red-500 hover:text-red-700">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <Upload className="w-6 h-6 mx-auto text-slate-400" />
                      <p className="text-xs font-semibold text-slate-500">Click to upload soft copy</p>
                      <p className="text-[10px] text-slate-400">PDF, EPUB, DOCX, TXT · max 50 MB</p>
                    </div>
                  )}
                </div>
                <input type="file" accept=".pdf,.epub,.docx,.txt" className="hidden" ref={addBookFileRef} onChange={handleAddBookFileSelect} />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" className="flex-1 bg-indigo-600 text-white font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a]">Add Book</button>
                <button type="button" onClick={() => { setIsAddingBook(false); setPendingFile(null); }} className="flex-1 bg-slate-100 text-slate-700 font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-200">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── ISSUE BOOK MODAL ── */}
      {isBorrowing && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[6px_6px_0px_#0f172a] w-full max-w-sm p-6 space-y-4">
            <h3 className="text-lg font-black text-slate-900">Issue Physical Book</h3>
            <form onSubmit={handleBorrow} className="space-y-3">
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Student</label>
                <select value={borrowForm.studentId} onChange={e => setBorrowForm(f => ({ ...f, studentId: e.target.value }))} className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                  <option value="">— Select Student —</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Book</label>
                <select value={borrowForm.bookId} onChange={e => setBorrowForm(f => ({ ...f, bookId: e.target.value }))} className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold">
                  <option value="">— Select Book —</option>
                  {books.filter(b => b.availableCopies > 0).map(b => <option key={b.id} value={b.id}>{b.title} ({b.availableCopies} left)</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-black text-slate-500 uppercase tracking-wider block mb-1">Due Date</label>
                <input type="date" value={borrowForm.dueDate} onChange={e => setBorrowForm(f => ({ ...f, dueDate: e.target.value }))} className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm" min={today} />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" className="flex-1 bg-emerald-600 text-white font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a]">Issue Book</button>
                <button type="button" onClick={() => setIsBorrowing(false)} className="flex-1 bg-slate-100 text-slate-700 font-black text-xs uppercase tracking-widest py-3 rounded-xl border-2 border-slate-200">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── DIGITAL PREVIEW MODAL ── */}
      {previewBook?.digitalFile && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4">
          <div className="bg-white border-2 border-slate-900 rounded-2xl shadow-[6px_6px_0px_#0f172a] w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="bg-slate-900 px-5 py-3 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <span className="text-lg">{fileIcon(previewBook.digitalFile.type)}</span>
                <div>
                  <p className="text-xs font-black text-white">{previewBook.title}</p>
                  <p className="text-[10px] text-slate-400">{previewBook.digitalFile.name} · {formatBytes(previewBook.digitalFile.size)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => handleDownload(previewBook.digitalFile!)}
                  className="flex items-center gap-1.5 text-xs font-black text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 rounded-lg border border-indigo-400 transition-colors">
                  <Download className="w-3.5 h-3.5" /> Download
                </button>
                <button onClick={() => setPreviewBook(null)}
                  className="w-7 h-7 flex items-center justify-center text-slate-400 hover:text-white border border-slate-700 rounded-lg transition-colors">
                  ✕
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-hidden">
              {previewBook.digitalFile.type === 'application/pdf' ? (
                <iframe src={previewBook.digitalFile.dataUrl} className="w-full h-full min-h-[500px]" title={previewBook.title} />
              ) : (
                <div className="flex flex-col items-center justify-center h-64 space-y-4 p-8">
                  <span className="text-5xl">{fileIcon(previewBook.digitalFile.type)}</span>
                  <p className="text-sm font-black text-slate-700">{previewBook.digitalFile.name}</p>
                  <p className="text-xs text-slate-400 text-center">In-browser preview is only available for PDF files. Download the file to open it in your device's reader.</p>
                  <button onClick={() => handleDownload(previewBook.digitalFile!)}
                    className="flex items-center gap-2 bg-indigo-600 text-white font-black text-xs uppercase tracking-widest px-5 py-3 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a]">
                    <Download className="w-4 h-4" /> Download to Read
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
