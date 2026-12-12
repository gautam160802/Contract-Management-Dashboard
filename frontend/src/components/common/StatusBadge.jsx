const tones = {
  DRAFT: 'bg-slate-100 text-slate-700 ring-slate-200/80',
  ACTIVE: 'bg-emerald-50 text-emerald-800 ring-emerald-200/80',
  EXECUTED: 'bg-blue-50 text-blue-800 ring-blue-200/80',
  EXPIRED: 'bg-amber-50 text-amber-900 ring-amber-200/80',
};

const dots = {
  DRAFT: 'bg-slate-400',
  ACTIVE: 'bg-emerald-500',
  EXECUTED: 'bg-blue-500',
  EXPIRED: 'bg-amber-500',
};

export default function StatusBadge({ status }) {
  const tone = tones[status] || tones.DRAFT;
  const dot = dots[status] || dots.DRAFT;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${tone}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {status}
    </span>
  );
}