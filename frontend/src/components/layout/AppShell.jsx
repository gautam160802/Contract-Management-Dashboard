import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { FileSignature, FileText, LayoutDashboard, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { isAdmin } from '../../utils/permissions';

function navClass({ isActive }) {
  return `nav-link ${isActive ? 'nav-link-active' : 'nav-link-idle'}`;
}

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const pageHint = location.pathname.startsWith('/contracts')
    ? 'Manage agreements, filters, and lifecycle'
    : 'Overview of your contract portfolio';

  return (
    <div className="min-h-screen bg-mesh-light md:grid md:grid-cols-[260px_1fr]">
      <aside className="relative border-b border-white/10 bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950 text-white md:min-h-screen md:border-b-0 md:border-r md:border-white/5">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(99,102,241,0.2),transparent_50%)]" />
        <div className="relative flex h-full flex-col px-4 py-6">
          <div className="px-2">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-500 shadow-lg shadow-indigo-900/50">
                <FileSignature size={20} />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-300">ContractOS</p>
                <p className="text-sm font-semibold">Control Room</p>
              </div>
            </div>
          </div>
          <nav className="mt-8 flex gap-2 md:block md:space-y-1">
            <NavLink to="/" end className={navClass}>
              <LayoutDashboard size={18} /> Dashboard
            </NavLink>
            <NavLink to="/contracts" className={navClass}>
              <FileText size={18} /> Contracts
            </NavLink>
          </nav>
          <div className="mt-auto hidden rounded-2xl bg-white/5 p-4 text-xs text-slate-300 ring-1 ring-white/10 md:block">
            <p className="font-medium text-white">{user?.name}</p>
            <p className="mt-1 capitalize text-indigo-200/80">
              {isAdmin(user) ? 'Admin · all contracts' : 'User · own contracts'}
            </p>
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/80 bg-white/80 px-6 py-4 backdrop-blur-md">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">Workspace</p>
            <p className="text-sm text-slate-600">{pageHint}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-slate-900">{user?.name}</p>
              <p className="text-xs text-slate-500">{user?.role}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="btn-secondary !py-2"
            >
              <LogOut size={16} /> Log out
            </button>
          </div>
        </header>
        <main className="app-canvas flex-1 px-4 py-8 md:px-8">{children}</main>
      </div>
    </div>
  );
}