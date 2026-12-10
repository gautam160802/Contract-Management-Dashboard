import { NavLink, useNavigate } from 'react-router-dom';
import { FileText, LayoutDashboard, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const linkClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-slate-800 text-white' : 'text-slate-300 hover:bg-slate-800'}`;

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen md:grid md:grid-cols-[240px_1fr]">
      <aside className="bg-slate-900 text-white md:min-h-screen">
        <div className="flex items-center justify-between px-5 py-5 md:block">
          <div>
            <p className="text-xs uppercase tracking-widest text-slate-400">Contracts</p>
            <h1 className="text-lg font-semibold">Control Room</h1>
          </div>
        </div>
        <nav className="flex gap-2 px-3 pb-4 md:block md:space-y-1 md:px-3">
          <NavLink to="/" end className={linkClass}><LayoutDashboard size={16} /> Dashboard</NavLink>
          <NavLink to="/contracts" className={linkClass}><FileText size={16} /> Contracts</NavLink>
        </nav>
      </aside>
      <div className="min-w-0">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <p className="text-sm font-medium">{user?.name}</p>
            <p className="text-xs text-slate-500">{user?.role}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <LogOut size={16} /> Log out
          </button>
        </header>
        <main className="px-4 py-6 md:px-8">{children}</main>
      </div>
    </div>
  );
}
