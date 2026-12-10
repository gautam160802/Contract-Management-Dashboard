const tones = {
  DRAFT: 'bg-slate-100 text-slate-700',
  ACTIVE: 'bg-emerald-50 text-emerald-700',
  EXECUTED: 'bg-blue-50 text-blue-700',
  EXPIRED: 'bg-amber-50 text-amber-800',
};

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${tones[status] || tones.DRAFT}`}>
      {status}
    </span>
  );
}
