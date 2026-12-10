import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { deleteContract, listContracts } from '../api/contract.api';
import DataTable from '../components/tables/DataTable';
import SearchInput from '../components/common/SearchInput';
import Pagination from '../components/common/Pagination';
import StatusBadge from '../components/common/StatusBadge';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import ConfirmationModal from '../components/modals/ConfirmationModal';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../context/ToastContext';

export default function ContractListPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search);
  const [status, setStatus] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [order, setOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { setPage(1); }, [debouncedSearch, status, startDate, endDate, sortBy, order]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    listContracts({
      page,
      limit: 8,
      search: debouncedSearch || undefined,
      status: status || undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      sortBy,
      order,
    }).then((response) => {
      if (active) setResult(response);
    }).catch((err) => {
      if (active) setError(err.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [page, debouncedSearch, status, startDate, endDate, sortBy, order]);

  async function confirmDelete() {
    setBusy(true);
    try {
      await deleteContract(pendingDelete.id);
      toast.success('Contract deleted');
      setPendingDelete(null);
      setPage(1);
      const response = await listContracts({ page: 1, limit: 8, sortBy, order });
      setResult(response);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  const columns = [
    { key: 'title', header: 'Title', render: (row) => <Link className="font-medium text-slate-900 hover:underline" to={`/contracts/${row.id}`}>{row.title}</Link> },
    { key: 'parties', header: 'Parties', render: (row) => row.parties.map((party) => party.name).join(', ') || '—' },
    { key: 'start', header: 'Start', render: (row) => row.startDate },
    { key: 'end', header: 'End', render: (row) => row.endDate },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    { key: 'version', header: 'Version', render: (row) => row.version },
    { key: 'created', header: 'Created', render: (row) => new Date(row.createdAt).toLocaleDateString() },
    { key: 'updated', header: 'Updated', render: (row) => new Date(row.updatedAt).toLocaleDateString() },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex gap-2">
          <button type="button" className="text-slate-700 underline" onClick={() => navigate(`/contracts/${row.id}`)}>View</button>
          <button type="button" className="text-slate-700 underline" onClick={() => navigate(`/contracts/${row.id}/edit`)}>Edit</button>
          <button type="button" className="text-red-700 underline" onClick={() => setPendingDelete(row)}>Delete</button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold">Contracts</h2>
        <Link to="/contracts/new" className="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white">Create contract</Link>
      </div>
      <div className="grid gap-3 md:grid-cols-5">
        <SearchInput value={search} onChange={setSearch} />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
          <option value="">All statuses</option>
          {['DRAFT', 'ACTIVE', 'EXECUTED', 'EXPIRED'].map((item) => <option key={item}>{item}</option>)}
        </select>
        <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <select value={`${sortBy}:${order}`} onChange={(e) => { const [nextSort, nextOrder] = e.target.value.split(':'); setSortBy(nextSort); setOrder(nextOrder); }} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
          <option value="createdAt:desc">Newest created</option>
          <option value="createdAt:asc">Oldest created</option>
          <option value="updatedAt:desc">Recently updated</option>
          <option value="updatedAt:asc">Least recently updated</option>
        </select>
      </div>
      {loading && <div className="space-y-2">{[1, 2, 3].map((item) => <div key={item} className="h-12 animate-pulse rounded-lg bg-slate-200" />)}</div>}
      {!loading && error && <ErrorState message={error} onRetry={() => setPage(page)} />}
      {!loading && !error && result?.data?.length === 0 && (
        <EmptyState title="No contracts found" description="Adjust filters or create a contract." />
      )}
      {!loading && !error && result?.data?.length > 0 && (
        <>
          <DataTable columns={columns} rows={result.data} rowKey={(row) => row.id} />
          <Pagination page={result.pagination.page} totalPages={result.pagination.totalPages} onPage={setPage} />
        </>
      )}
      <ConfirmationModal
        open={Boolean(pendingDelete)}
        title="Delete contract"
        message="This soft-deletes the contract. History stays in the database."
        confirmLabel="Delete"
        busy={busy}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
