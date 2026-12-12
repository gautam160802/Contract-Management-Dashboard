import { FileSignature, ShieldCheck, Sparkles } from 'lucide-react';

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-auth-panel p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-24 -left-16 h-80 w-80 rounded-full bg-violet-400/20 blur-3xl" />
        <div className="relative">
          <LogoMark light />
          <h1 className="mt-12 max-w-md text-4xl font-bold leading-tight tracking-tight">
            Contract lifecycle, versioned and audit-ready.
          </h1>
          <p className="mt-4 max-w-sm text-base text-indigo-100/90">
            Search, filter, and manage agreements with role-based access and full history.
          </p>
        </div>
        <ul className="relative space-y-4 text-sm text-indigo-100">
          <li className="flex items-center gap-3">
            <ShieldCheck className="shrink-0 text-emerald-300" size={18} />
            JWT auth with admin and user roles
          </li>
          <li className="flex items-center gap-3">
            <Sparkles className="shrink-0 text-amber-200" size={18} />
            Optimistic concurrency on every edit
          </li>
        </ul>
      </aside>
      <div className="flex items-center justify-center bg-mesh-light px-4 py-10">
        <div className="w-full max-w-md">
          <div className="mb-6 lg:hidden"><LogoMark /></div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h2>
          {subtitle ? <p className="mt-1 text-sm text-slate-500">{subtitle}</p> : null}
          <div className="card mt-8 p-8">{children}</div>
        </div>
      </div>
    </div>
  );
}

function LogoMark({ light }) {
  const iconBox = light
    ? 'flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20'
    : 'flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-violet-600 text-white shadow-glow';
  const titleClass = light ? 'text-indigo-200' : 'text-brand-600';
  const subtitleClass = light ? 'text-lg font-semibold text-white' : 'font-semibold text-slate-900';

  return (
    <div className="flex items-center gap-3">
      <div className={iconBox}>
        <FileSignature size={light ? 22 : 20} />
      </div>
      <div>
        <p className={`text-xs font-semibold uppercase tracking-[0.15em] ${titleClass}`}>ContractOS</p>
        <p className={subtitleClass}>Control Room</p>
      </div>
    </div>
  );
}