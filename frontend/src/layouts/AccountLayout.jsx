import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { KeyRound, LayoutDashboard, LogOut, Package, RotateCcw, UserCog } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const LINKS = [
  { to: '/account', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/account/orders', label: 'My orders', icon: Package },
  { to: '/account/returns', label: 'Returns', icon: RotateCcw },
  { to: '/account/profile', label: 'Edit profile', icon: UserCog },
  { to: '/account/password', label: 'Change password', icon: KeyRound },
];

export default function AccountLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="container-x py-10">
      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="space-y-4">
          <div className="card flex items-center gap-3 p-5">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-ink-900 text-lg font-bold text-white">{user.name[0]?.toUpperCase()}</span>
            <div className="min-w-0">
              <p className="truncate font-semibold text-ink-900">{user.name}</p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>
          </div>
          <nav className="card flex gap-1 overflow-x-auto p-2 lg:flex-col">
            {LINKS.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex shrink-0 items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition ${isActive ? 'bg-ink-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
                <Icon size={18} /> {label}
              </NavLink>
            ))}
            <button onClick={handleLogout} className="flex shrink-0 items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50">
              <LogOut size={18} /> Logout
            </button>
          </nav>
        </aside>
        <section className="min-w-0">
          <Outlet />
        </section>
      </div>
    </div>
  );
}
