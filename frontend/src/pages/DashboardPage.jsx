import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, CheckCircle2, Clock, FileStack, Plus, Sparkles } from 'lucide-react';
import { getStats } from '../api/contract.api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorState from '../components/common/ErrorState';
import StatusBadge from '../components/common/StatusBadge';

const cards = [
  { key: 'total', label: 'Total', icon: FileStack, accent: 'from-brand-500 to-violet-500', bg: 'bg-brand-50 text-brand-700' },
  { key: 'draft', label: 'Draft', icon: Clock, accent: 'from-slate-400 to-slate-600', bg: 'bg-slate-100 text-slate-700' },
  { key: 'active', label: 'Active', icon: Activity, accent: 'from-emerald-400 to-teal-600', bg: 'bg-emerald-50 text-emerald-700' },
  { key: 'executed', label: 'Executed', icon: CheckCircle2, accent: 'from-blue-400 to-indigo-600', bg: 'bg-blue-50 text-blue-700' },
  { key: 'expired', label: 'Expired', icon: Sparkles, accent: 'from-amber-400 to-orange-500', bg: 'bg-amber-50 text-amber-800' },
];

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  function load() {
    setError('');
    getStats().then(setStats).catch((err) => setError(err.message));
  }

  useEffect(() => { load(); }, []);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!stats) return <LoadingSpinner label="Loading dashboard" />;

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="page-title">Dashboard</h2>
          <p className="page-subtitle">Live metrics from PostgreSQL, scoped to your role.</p>
        </div>
        <Link to="/contracts/new" className="btn-primary">
          <Plus size={18} /> New contract
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map(({ key, label, icon: Icon, accent, bg }) => (
          <div key={key} className="card-interactive group relative overflow-hidden p-5">
            <div className={`absolute right-0 top-0 h-24 w-24 -translate-y-4 translate-x-4 rounded-full bg-gradient-to-br ${accent} opacity-20 blur-2xl transition group-hover:opacity-30`} />
            <StatCard label={label} Icon={Icon} bg={bg} value={stats[key]} />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Recent title="Recently created" rows={stats.recentlyCreated} />
        <Recent title="Recently updated" rows={stats.recentlyUpdated} />
      </div>
    </div>
  );
}

function StatCard({ label, Icon, bg, value }) {
  return (
    <>
      <div className="relative flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${bg}`}>
          <Icon size={18} />
        </span>
      </div>
      <p className="relative mt-4 text-4xl font-bold tracking-tight text-slate-900">{value}</p>
    </>
  );
}

function Recent({ title, rows }) {
  return (
    <section className="card p-5">
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      <ul className="mt-3 divide-y divide-slate-100">
        {rows.length === 0 && <li className="py-6 text-center text-sm text-slate-500">Nothing yet — create your first contract.</li>}
        {rows.map((row) => (
          <li key={row.id} className="flex items-center justify-between gap-3 py-3.5 text-sm">
            <Link to={`/contracts/${row.id}`} className="font-medium text-slate-900 transition hover:text-brand-600">
              {row.title}
            </Link>
            <StatusBadge status={row.status} />
          </li>
        ))}
      </ul>
    </section>
  );
}