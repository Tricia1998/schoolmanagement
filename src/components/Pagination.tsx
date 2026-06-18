import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (p: number) => void;
  label?: string;
}

export default function Pagination({ page, totalPages, totalItems, pageSize, onPageChange, label = 'items' }: PaginationProps) {
  if (totalPages <= 1) return null;

  const from = (page - 1) * pageSize + 1;
  const to   = Math.min(page * pageSize, totalItems);

  // Build visible page numbers with ellipsis
  const pages: (number | '...')[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (page > 3) pages.push('...');
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i);
    if (page < totalPages - 2) pages.push('...');
    pages.push(totalPages);
  }

  return (
    <div className="flex items-center justify-between px-4 py-3 border-t-2 border-slate-200 bg-slate-50">
      <span className="text-[11px] font-black text-slate-400 font-mono">
        {from}–{to} of {totalItems} {label}
      </span>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border-2 border-slate-300 text-[11px] font-black text-slate-600 hover:border-indigo-500 hover:text-indigo-700 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        {pages.map((p, i) =>
          p === '...' ? (
            <span key={`e${i}`} className="px-1 text-slate-400 text-xs">…</span>
          ) : (
            <button
              key={p}
              onClick={() => onPageChange(p as number)}
              className={`w-8 h-8 rounded-xl text-[11px] font-black border-2 transition-all ${
                p === page
                  ? 'bg-indigo-600 text-white border-slate-900 shadow-[1px_1px_0px_#0f172a]'
                  : 'bg-white text-slate-600 border-slate-300 hover:border-indigo-400'
              }`}
            >
              {p}
            </button>
          )
        )}

        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border-2 border-slate-300 text-[11px] font-black text-slate-600 hover:border-indigo-500 hover:text-indigo-700 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

/** Helper hook — takes any array and returns paginated slice + pagination props */
export function usePagination<T>(items: T[], pageSize: number) {
  const [page, setPage] = React.useState(1);

  // Reset to page 1 whenever the items list changes (e.g. search filter)
  const prevLength = React.useRef(items.length);
  React.useEffect(() => {
    if (items.length !== prevLength.current) {
      setPage(1);
      prevLength.current = items.length;
    }
  }, [items.length]);

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage   = Math.min(page, totalPages);
  const slice      = items.slice((safePage - 1) * pageSize, safePage * pageSize);

  return {
    page: safePage,
    totalPages,
    totalItems: items.length,
    pageSize,
    slice,
    setPage,
  };
}
