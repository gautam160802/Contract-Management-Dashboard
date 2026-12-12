import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import FormInput from '../components/forms/FormInput';
import AuthLayout from '../components/layout/AuthLayout';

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
    <AuthLayout title="Create your account" subtitle="New accounts are registered as standard users">
      <form onSubmit={onSubmit} className="space-y-4">
        <FormInput label="Name" value={form.name} onChange={(e) => setField('name', e.target.value)} />
        <FormInput label="Email" type="email" value={form.email} onChange={(e) => setField('email', e.target.value)} />
        <FormInput label="Password" type="password" value={form.password} onChange={(e) => setField('password', e.target.value)} />
        <FormInput label="Confirm password" type="password" value={form.confirm} onChange={(e) => setField('confirm', e.target.value)} />
        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        )}
        <button type="submit" disabled={busy} className="btn-primary mt-2 w-full">
          {busy ? 'Creating account...' : 'Create account'}
        </button>
        <p className="text-center text-sm text-slate-500">
          Already registered?{' '}
          <Link className="font-semibold text-brand-600 hover:text-brand-700" to="/login">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}