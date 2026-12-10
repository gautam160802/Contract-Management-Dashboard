import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import FormInput from '../components/forms/FormInput';

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function setField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function onSubmit(event) {
    event.preventDefault();
    setError('');
    if (form.name.trim().length < 2) return setError('Name must be at least 2 characters');
    if (!form.email.includes('@')) return setError('Enter a valid email');
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      return setError('Password must be at least 8 characters and include a letter and a number');
    }
    if (form.password !== form.confirm) return setError('Passwords do not match');
    setBusy(true);
    try {
      await signup({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <form onSubmit={onSubmit} className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-semibold">Create account</h1>
        <p className="mt-1 text-sm text-slate-500">New accounts are standard users.</p>
        <div className="mt-6 space-y-4">
          <FormInput label="Name" value={form.name} onChange={(e) => setField('name', e.target.value)} />
          <FormInput label="Email" type="email" value={form.email} onChange={(e) => setField('email', e.target.value)} />
          <FormInput label="Password" type="password" value={form.password} onChange={(e) => setField('password', e.target.value)} />
          <FormInput label="Confirm password" type="password" value={form.confirm} onChange={(e) => setField('confirm', e.target.value)} />
        </div>
        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={busy} className="mt-6 w-full rounded-lg bg-slate-900 py-2.5 text-sm font-medium text-white disabled:opacity-60">
          {busy ? 'Creating account...' : 'Create account'}
        </button>
        <p className="mt-4 text-sm text-slate-500">
          Already registered? <Link className="text-slate-900 underline" to="/login">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
