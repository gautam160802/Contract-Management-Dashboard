import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Pencil } from 'lucide-react';
import { compareVersions, getActivity, getContract, getVersion, getVersions } from '../api/contract.api';
import StatusBadge from '../components/common/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { canManageContract } from '../utils/permissions';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorState from '../components/common/ErrorState';

export default function ContractDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [tab, setTab] = useState('overview');
  const [contract, setContract] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getContract(id).then(setContract).catch((err) => setError(err.message));
  }, [id]);

  if (error) return <ErrorState message={error} />;
  if (!contract) return <LoadingSpinner label="Loading contract" />;

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'activity', label: 'Activity' },
    { id: 'versions', label: 'Version history' },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="page-title">{contract.title}</h2>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <StatusBadge status={contract.status} />
            <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-medium text-slate-600">
              v{contract.version}
            </span>
          </div>
        </div>
        {canManageContract(user, contract) && (
          <Link to={`/contracts/${id}/edit`} className="btn-secondary">
            <Pencil size={16} /> Edit
          </Link>
        )}
      </div>
      <div className="inline-flex flex-wrap gap-1 rounded-2xl bg-white/70 p-1.5 ring-1 ring-slate-200/80">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`tab-pill capitalize ${tab === item.id ? 'tab-pill-active' : 'tab-pill-idle'}`}
          >
            {item.label}
          </button>
        ))}
      </div>
      {tab === 'overview' && <Overview contract={contract} />}
      {tab === 'activity' && <Activity id={id} />}
      {tab === 'versions' && <Versions id={id} />}
    </div>
  );
}

function Overview({ contract }) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <section className="card p-6 lg:col-span-2">
        <h3 className="font-medium">Overview</h3>
        <p className="mt-3 text-sm leading-6 text-slate-600">{contract.description || 'No description'}</p>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-slate-500">Start</dt><dd>{contract.startDate}</dd></div>
          <div><dt className="text-slate-500">End</dt><dd>{contract.endDate}</dd></div>
          <div><dt className="text-slate-500">Created</dt><dd>{new Date(contract.createdAt).toLocaleString()} by {contract.creator?.name}</dd></div>
          <div><dt className="text-slate-500">Updated</dt><dd>{new Date(contract.updatedAt).toLocaleString()}{contract.updater?.name ? ` by ${contract.updater.name}` : ''}</dd></div>
        </dl>
      </section>
      <section className="card p-6">
        <h3 className="font-semibold text-slate-900">Parties</h3>
        <ul className="mt-3 space-y-3 text-sm">
          {contract.parties.map((party) => (
            <li key={party.id || party.name}>
              <p className="font-medium">{party.name}</p>
              <p className="text-slate-500">{party.partyType || 'Party'} {party.email ? `· ${party.email}` : ''}</p>
            </li>
          ))}
          {contract.parties.length === 0 && <li className="text-slate-500">No parties</li>}
        </ul>
      </section>
    </div>
  );
}

function Activity({ id }) {
  const [events, setEvents] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    getActivity(id).then(setEvents).catch((err) => setError(err.message));
  }, [id]);
  if (error) return <ErrorState message={error} />;
  if (!events) return <LoadingSpinner />;
  return (
    <ol className="space-y-3">
      {events.map((event) => (
        <li key={event.id} className="card p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">{event.action.replaceAll('_', ' ')}</span>
            <span className="text-slate-500">{new Date(event.createdAt).toLocaleString()}</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">{event.user?.name}</p>
          <ul className="mt-2 space-y-1 text-sm text-slate-700">
            {(event.changes || []).map((change, index) => (
              <li key={index}>
                {change.field}: {formatValue(change.old)} → {formatValue(change.new)}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}

function Versions({ id }) {
  const [versions, setVersions] = useState(null);
  const [selected, setSelected] = useState(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [diff, setDiff] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getVersions(id).then((rows) => {
      setVersions(rows);
      if (rows[0]) setTo(String(rows[0].versionNumber));
      if (rows[1]) setFrom(String(rows[1].versionNumber));
      else if (rows[0]) setFrom(String(rows[0].versionNumber));
    }).catch((err) => setError(err.message));
  }, [id]);

  async function openVersion(versionNumber) {
    const version = await getVersion(id, versionNumber);
    setSelected(version);
  }

  async function compare() {
    const result = await compareVersions(id, from, to);
    setDiff(result);
  }

  if (error) return <ErrorState message={error} />;
  if (!versions) return <LoadingSpinner />;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-3">
        {versions.map((version) => (
          <button key={version.id} type="button" onClick={() => openVersion(version.versionNumber)} className="card-interactive block w-full p-4 text-left">
            <p className="font-medium">Version {version.versionNumber}</p>
            <p className="text-sm text-slate-500">{version.changeSummary}</p>
            <p className="text-xs text-slate-400">{version.changedBy?.name} · {new Date(version.createdAt).toLocaleString()}</p>
          </button>
        ))}
        <div className="card p-4">
          <p className="text-sm font-semibold text-slate-900">Compare versions</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <input value={from} onChange={(e) => setFrom(e.target.value)} className="input-field !w-24 !py-2" placeholder="From" />
            <input value={to} onChange={(e) => setTo(e.target.value)} className="input-field !w-24 !py-2" placeholder="To" />
            <button type="button" onClick={compare} className="btn-primary !py-2">Diff</button>
          </div>
          {diff && (
            <ul className="mt-3 space-y-2 text-sm">
              {diff.changes.length === 0 && <li>No field changes.</li>}
              {diff.changes.map((change) => (
                <li key={change.field}>
                  <span className="font-medium">{change.field}</span>
                  <div className="mt-1 rounded bg-red-50 px-2 py-1 text-red-800">{formatValue(change.old)}</div>
                  <div className="mt-1 rounded bg-emerald-50 px-2 py-1 text-emerald-800">{formatValue(change.new)}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="card p-5">
        {!selected && <p className="text-sm text-slate-500">Open a version to see its snapshot.</p>}
        {selected && (
          <div className="space-y-2 text-sm">
            <h3 className="font-medium">Version {selected.versionNumber}</h3>
            <p>{selected.snapshot.title}</p>
            <p className="text-slate-600">{selected.snapshot.description}</p>
            <p>{selected.snapshot.startDate} → {selected.snapshot.endDate}</p>
            <StatusBadge status={selected.snapshot.status} />
            <ul>
              {(selected.snapshot.parties || []).map((party) => (
                <li key={party.name}>{party.name} ({party.partyType || 'Party'})</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

function formatValue(value) {
  if (value == null || value === '') return '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}
