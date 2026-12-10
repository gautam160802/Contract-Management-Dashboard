import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getStats } from '../api/contract.api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorState from '../components/common/ErrorState';
import StatusBadge from '../components/common/StatusBadge';

const cards = [
  ['total', 'Total'],
  ['draft', 'Draft'],
  ['active', 'Active'],
  ['executed', 'Executed'],
  ['expired', 'Expired'],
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Dashboard</h2>
          <p className="text-sm text-slate-500">Counts come from your accessible contracts.</p>
        </div>
        <Link to="/contracts/new" className="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white">New contract</Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map(([key, label]) => (
          <div key={key} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
            <p className="mt-2 text-3xl font-semibold">{stats[key]}</p>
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

function Recent({ title, rows }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="font-medium">{title}</h3>
      <ul className="mt-3 divide-y divide-slate-100">
        {rows.length === 0 && <li className="py-4 text-sm text-slate-500">Nothing yet.</li>}
        {rows.map((row) => (
          <li key={row.id} className="flex items-center justify-between py-3 text-sm">
            <Link to={`/contracts/${row.id}`} className="font-medium text-slate-900 hover:underline">{row.title}</Link>
            <StatusBadge status={row.status} />
          </li>
        ))}
      </ul>
    </section>
  );
}
