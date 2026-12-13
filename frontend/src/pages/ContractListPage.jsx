import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Download, Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { deleteContract, exportContracts, listContracts } from '../api/contract.api';
import { useAuth } from '../context/AuthContext';
import { canManageContract, contractScopeLabel } from '../utils/permissions';
import DataTable from '../components/tables/DataTable';
import SearchInput from '../components/common/SearchInput';
import Pagination from '../components/common/Pagination';
import StatusBadge from '../components/common/StatusBadge';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import ConfirmationModal from '../components/modals/ConfirmationModal';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../context/ToastContext';

const selectClass = 'input-field';

export default function ContractListPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const [exporting, setExporting] = useState(false);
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

  async function downloadCsv() {
    setExporting(true);
    try {
      const blob = await exportContracts({
        search: debouncedSearch || undefined,
        status: status || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        sortBy,
        order,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `contracts-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setExporting(false);
    }
  }

  const columns = [
    {
      key: 'title',
      header: 'Title',
      render: (row) => (
        <Link className="font-semibold text-slate-900 transition hover:text-brand-600" to={`/contracts/${row.id}`}>
          {row.title}
        </Link>
      ),
    },
    { key: 'parties', header: 'Parties', render: (row) => <span className="text-slate-600">{row.parties.map((party) => party.name).join(', ') || '—'}</span> },
    { key: 'start', header: 'Start', render: (row) => row.startDate },
    { key: 'end', header: 'End', render: (row) => row.endDate },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    { key: 'version', header: 'Ver.', render: (row) => <span className="font-mono text-xs text-slate-500">v{row.version}</span> },
    { key: 'created', header: 'Created', render: (row) => new Date(row.createdAt).toLocaleDateString() },
    { key: 'updated', header: 'Updated', render: (row) => new Date(row.updatedAt).toLocaleDateString() },
    {
      key: 'actions',
      header: '',
      render: (row) => (
        <div className="flex justify-end gap-0.5">
          <button type="button" className="btn-ghost" title="View" onClick={() => navigate(`/contracts/${row.id}`)}>
            <Eye size={16} />
          </button>
          {canManageContract(user, row) && (
            <>
              <button type="button" className="btn-ghost" title="Edit" onClick={() => navigate(`/contracts/${row.id}/edit`)}>
                <Pencil size={16} />
              </button>
              <button type="button" className="btn-ghost-danger" title="Delete" onClick={() => setPendingDelete(row)}>
                <Trash2 size={16} />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="page-title">Contracts</h2>
          <p className="page-subtitle">{contractScopeLabel(user)}</p>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-secondary" disabled={exporting} onClick={downloadCsv}>
            <Download size={16} /> {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
          <Link to="/contracts/new" className="btn-primary">
            <Plus size={18} /> Create contract
          </Link>
        </div>
      </div>
      <FilterBar
        search={search}
        setSearch={setSearch}
        status={status}
        setStatus={setStatus}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
        sortBy={sortBy}
        order={order}
        setSortBy={setSortBy}
        setOrder={setOrder}
      />
      {loading && (
        <div className="space-y-3" data-testid="contracts-loading">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="h-14 animate-pulse rounded-2xl bg-white/60 ring-1 ring-slate-200/80" />
          ))}
        </div>
      )}
      {!loading && error && <ErrorState message={error} onRetry={() => setPage(page)} />}
      {!loading && !error && result?.data?.length === 0 && (
        <EmptyState
          title="No contracts found"
          description="Adjust filters or create a new contract to get started."
          action={<Link to="/contracts/new" className="btn-primary">Create contract</Link>}
        />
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

function FilterBar(props) {
  const {
    search, setSearch, status, setStatus, startDate, setStartDate, endDate, setEndDate,
    sortBy, order, setSortBy, setOrder,
  } = props;
  return (
    <div className="card grid gap-3 p-4 md:grid-cols-5">
      <SearchInput value={search} onChange={setSearch} />
      <select value={status} onChange={(e) => setStatus(e.target.value)} className={selectClass}>
        <option value="">All statuses</option>
        {['DRAFT', 'ACTIVE', 'EXECUTED', 'EXPIRED'].map((item) => <option key={item}>{item}</option>)}
      </select>
      <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={selectClass} />
      <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={selectClass} />
      <select
        value={`${sortBy}:${order}`}
        onChange={(e) => {
          const [nextSort, nextOrder] = e.target.value.split(':');
          setSortBy(nextSort);
          setOrder(nextOrder);
        }}
        className={selectClass}
      >
        <option value="createdAt:desc">Newest created</option>
        <option value="createdAt:asc">Oldest created</option>
        <option value="updatedAt:desc">Recently updated</option>
        <option value="updatedAt:asc">Least recently updated</option>
      </select>
    </div>
  );
}