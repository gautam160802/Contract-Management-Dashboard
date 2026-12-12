import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { createContract, getContract, updateContract } from '../api/contract.api';
import FormInput from '../components/forms/FormInput';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorState from '../components/common/ErrorState';
import { useToast } from '../context/ToastContext';

const emptyParty = { name: '', email: '', partyType: 'Client' };

function emptyForm() {
  return {
    title: '',
    description: '',
    startDate: '',
    endDate: '',
    status: 'DRAFT',
    parties: [{ ...emptyParty }],
    expectedVersion: 1,
  };
}

export default function ContractFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(editing);
  const [busy, setBusy] = useState(false);
  const [conflict, setConflict] = useState(false);

  useEffect(() => {
    if (!editing) return;
    getContract(id).then((contract) => {
      setForm({
        title: contract.title,
        description: contract.description || '',
        startDate: contract.startDate,
        endDate: contract.endDate,
        status: contract.status,
        parties: contract.parties.length ? contract.parties.map((party) => ({
          name: party.name,
          email: party.email || '',
          partyType: party.partyType || '',
        })) : [{ ...emptyParty }],
        expectedVersion: contract.version,
      });
    }).catch((err) => setLoadError(err.message)).finally(() => setLoading(false));
  }, [editing, id]);

  function validate() {
    const next = {};
    if (!form.title.trim()) next.title = 'Title is required';
    if (!form.startDate || !form.endDate) next.dates = 'Start and end dates are required';
    else if (form.endDate < form.startDate) next.dates = 'End date must not be earlier than start date';
    if (form.parties.some((party) => !party.name.trim())) next.parties = 'Every party needs a name';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(event) {
    event.preventDefault();
    if (!validate()) return;
    setBusy(true);
    setConflict(false);
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      startDate: form.startDate,
      endDate: form.endDate,
      status: form.status,
      parties: form.parties.map((party) => ({
        name: party.name.trim(),
        email: party.email.trim(),
        partyType: party.partyType,
      })),
    };
    try {
      if (editing) {
        const updated = await updateContract(id, { ...payload, expectedVersion: form.expectedVersion });
        toast.success('Contract saved');
        navigate(`/contracts/${updated.id}`);
      } else {
        const created = await createContract(payload);
        toast.success('Contract created');
        navigate(`/contracts/${created.id}`);
      }
    } catch (err) {
      if (err.status === 409) setConflict(true);
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <LoadingSpinner label="Loading contract" />;
  if (loadError) return <ErrorState message={loadError} />;

  const statusOptions = editing ? ['DRAFT', 'ACTIVE', 'EXECUTED', 'EXPIRED'] : ['DRAFT', 'ACTIVE'];

  return (
    <form onSubmit={onSubmit} className="card mx-auto max-w-3xl space-y-5 p-8">
      <FormHeader editing={editing} onCancel={() => navigate(-1)} />
      {conflict && (
        <div className="rounded-xl border border-amber-200/80 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Another update landed first. Reload the latest version before saving again.
          <button type="button" className="ml-2 underline" onClick={() => window.location.reload()}>Reload</button>
        </div>
      )}
      <FormInput label="Title" value={form.title} error={errors.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      <FormInput label="Description" type="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      <div className="grid gap-4 md:grid-cols-3">
        <FormInput label="Start date" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
        <FormInput label="End date" type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-700">Status</span>
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="input-field">
            {statusOptions.map((status) => <option key={status}>{status}</option>)}
          </select>
        </label>
      </div>
      {errors.dates && <p className="text-xs text-red-600">{errors.dates}</p>}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">Parties</h3>
          <button type="button" className="text-sm font-semibold text-brand-600 hover:text-brand-700" onClick={() => setForm({ ...form, parties: [...form.parties, { ...emptyParty }] })}>Add party</button>
        </div>
        {errors.parties && <p className="text-xs text-red-600">{errors.parties}</p>}
        {form.parties.map((party, index) => (
          <div key={index} className="grid gap-2 md:grid-cols-4">
            <input placeholder="Name" value={party.name} onChange={(e) => updateParty(index, 'name', e.target.value)} className="input-field" />
            <input placeholder="Email" value={party.email} onChange={(e) => updateParty(index, 'email', e.target.value)} className="input-field" />
            <select value={party.partyType} onChange={(e) => updateParty(index, 'partyType', e.target.value)} className="input-field">
              {['Client', 'Vendor', 'Partner', 'Other'].map((type) => <option key={type}>{type}</option>)}
            </select>
            <button type="button" className="btn-ghost-danger justify-self-start" onClick={() => setForm({ ...form, parties: form.parties.filter((_, item) => item !== index) })}>Remove</button>
          </div>
        ))}
      </div>
      <button type="submit" disabled={busy} className="btn-primary">
        {busy ? 'Saving...' : 'Save contract'}
      </button>
    </form>
  );

  function updateParty(index, key, value) {
    const parties = form.parties.map((party, item) => item === index ? { ...party, [key]: value } : party);
    setForm({ ...form, parties });
  }
}

function FormHeader({ editing, onCancel }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-100 pb-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">{editing ? 'Edit contract' : 'Create contract'}</h2>
        <p className="text-sm text-slate-500">{editing ? 'Changes create a new version snapshot' : 'Add parties and lifecycle status'}</p>
      </div>
      <button type="button" onClick={onCancel} className="btn-secondary !py-2">
        Cancel
      </button>
    </div>
  );
}
