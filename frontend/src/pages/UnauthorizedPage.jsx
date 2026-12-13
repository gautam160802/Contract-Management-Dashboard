import { Link } from 'react-router-dom';
import { ShieldOff } from 'lucide-react';

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-mesh-light px-4">
      <div className="card max-w-md p-8 text-center">
        <ShieldOff className="mx-auto text-brand-600" size={36} />
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Not allowed</h1>
        <p className="mt-2 text-sm text-slate-500">
          Your role does not include this page. The API still enforces the same rule.
        </p>
        <Link to="/" className="btn-primary mt-6">Back to dashboard</Link>
      </div>
    </div>
  );
}
