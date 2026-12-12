import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page, totalPages, onPage }) {
  if (!totalPages) return null;
  return (
    <div className="flex items-center justify-between pt-2 text-sm text-slate-600">
      <span className="font-medium">
        Page <span className="text-slate-900">{page}</span> of {totalPages}
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
          className="btn-secondary !px-3 !py-2 disabled:opacity-40"
        >
          <ChevronLeft size={16} /> Previous
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPage(page + 1)}
          className="btn-secondary !px-3 !py-2 disabled:opacity-40"
        >
          Next <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}