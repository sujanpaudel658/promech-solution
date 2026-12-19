import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Package,
  Phone,
  Search,
  Heart,
  ShoppingCart,
  Truck,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import Logo from './Logo';

const LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/products', label: 'Shop' },
  { to: '/cctv', label: 'CCTV Cameras' },
  { to: '/products?onSale=true', label: 'Offers' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export function SearchBox({ className = '', onDone }) {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const submit = (e) => {
    e.preventDefault();
    navigate(`/products${q.trim() ? `?search=${encodeURIComponent(q.trim())}` : ''}`);
    onDone?.();
  };
  return (
    <form onSubmit={submit} className={`relative ${className}`} role="search">
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search cameras, headphones, chargers..."
        className="input !rounded-xl !py-2.5 pr-12 pl-4"
        aria-label="Search products"
      />
      <button type="submit" className="absolute top-1/2 right-1.5 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg bg-accent-500 text-white transition hover:bg-accent-600" aria-label="Search">
        <Search size={15} />
      </button>
    </form>
  );
}

function AccountMenu() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  if (!user) {
    return (
      <Link to="/login" className="btn-ghost hidden !px-3 whitespace-nowrap sm:inline-flex !rounded-xl">
        <User size={18} /> Sign in
      </Link>
    );
  }

  const handleLogout = async () => {
    setOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-xl py-1 pr-2 pl-1 transition hover:bg-ink-100" aria-expanded={open}>
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink-900 text-sm font-semibold text-white">{user.name[0]?.toUpperCase()}</span>
        <span className="hidden max-w-[7rem] truncate text-sm font-semibold text-ink-700 lg:block">{user.name.split(' ')[0]}</span>
        <ChevronDown size={14} className="hidden text-ink-400 lg:block" />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-ink-200/80 bg-surface-elevated py-1 shadow-[0_16px_40px_rgba(20,20,22,0.12)] animate-fade-in">
          <div className="border-b border-ink-100 px-4 py-3">
            <p className="truncate text-sm font-semibold text-ink-900">{user.name}</p>
            <p className="truncate text-xs text-ink-500">{user.email}</p>
          </div>
          {isAdmin ? (
            <Link to="/admin" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-slate-50">
              <LayoutDashboard size={16} /> Admin dashboard
            </Link>
          ) : (
            <>
              <Link to="/account" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-slate-50">
                <User size={16} /> My account
              </Link>
              <Link to="/account/orders" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-slate-50">
                <Package size={16} /> My orders
              </Link>
            </>
          )}
          <button onClick={handleLogout} className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50">
            <LogOut size={16} /> Logout
          </button>
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const { itemCount } = useCart();
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const onSale = new URLSearchParams(location.search).get('onSale') === 'true';
  const isLinkActive = (link, isActive) => {
    if (link.to.startsWith('/products')) {
      const wantsSale = link.to.includes('onSale=true');
      return location.pathname === '/products' && onSale === wantsSale;
    }
    return isActive;
  };

  const linkClass = (link) => ({ isActive }) =>
    `relative whitespace-nowrap px-1 py-2 text-sm font-semibold tracking-tight transition-colors after:absolute after:bottom-0 after:left-0 after:h-0.5 after:bg-accent-500 after:transition-all ${
      isLinkActive(link, isActive) ? 'text-ink-900 after:w-full' : 'text-ink-500 after:w-0 hover:text-ink-900 hover:after:w-full'
    }`;

  return (
    <header className="sticky top-0 z-40">
      <div className="hidden bg-ink-950 text-xs text-ink-200 md:block">
        <div className="container-x flex h-9 items-center justify-between">
          <div className="flex items-center gap-5">
            <a href="tel:+9779813959085" className="flex items-center gap-1.5 hover:text-accent-400"><Phone size={12} /> +977 9813959085</a>
            <a href="mailto:promechsolutionhq@gmail.com" className="flex items-center gap-1.5 hover:text-accent-400"><Mail size={12} /> promechsolutionhq@gmail.com</a>
          </div>
          <span className="flex items-center gap-1.5"><Truck size={12} className="text-accent-400" /> Free delivery on orders above Rs. 5,000</span>
        </div>
      </div>

      <nav className={`border-b bg-surface-elevated/90 backdrop-blur-md transition-[box-shadow,border-color] ${scrolled ? 'border-transparent shadow-[0_8px_30px_rgba(20,20,22,0.06)]' : 'border-ink-200/80'}`}>
        <div className="container-x flex h-[3.75rem] items-center gap-4 md:h-16 lg:h-[4.5rem] lg:gap-8">
          <Logo className="h-10 sm:h-11 lg:h-14" />
          <div className="hidden items-center gap-4 xl:gap-6 lg:flex">
            {LINKS.map((l) => (
              <NavLink key={l.label} to={l.to} end={l.end} className={linkClass(l)}>
                {l.label}
              </NavLink>
            ))}
          </div>
          <SearchBox className="ml-auto hidden w-full max-w-[12rem] md:block lg:max-w-[14rem] xl:max-w-xs" />

          <div className="ml-auto flex items-center gap-0.5 md:ml-0 md:gap-1">
            {user?.role !== 'admin' && (
              <Link to={user ? '/wishlist' : '/login'} className="grid h-10 w-10 place-items-center rounded-xl text-ink-700 transition hover:bg-ink-100" aria-label="Wishlist">
                <Heart size={20} />
              </Link>
            )}
            {user?.role !== 'admin' && (
              <Link to="/cart" className="relative grid h-10 w-10 place-items-center rounded-xl text-ink-700 transition hover:bg-ink-100" aria-label="Cart">
                <ShoppingCart size={20} />
                {itemCount > 0 && (
                  <span className="absolute top-1 right-1 grid h-4.5 min-w-4.5 place-items-center rounded-md bg-accent-500 px-1 text-[10px] font-bold text-white">
                    {itemCount > 99 ? '99+' : itemCount}
                  </span>
                )}
              </Link>
            )}
            <AccountMenu />
            <button className="grid h-10 w-10 place-items-center rounded-xl text-ink-800 hover:bg-ink-100 lg:hidden" onClick={() => setMobileOpen((o) => !o)} aria-label="Toggle menu">
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-ink-100 bg-surface-elevated lg:hidden animate-fade-in">
            <div className="container-x space-y-1 py-4">
              <SearchBox className="mb-3 md:hidden" />
              {LINKS.map((l) => (
                <NavLink key={l.label} to={l.to} end={l.end} className={({ isActive }) => `block rounded-xl px-3 py-3 text-sm font-semibold ${isLinkActive(l, isActive) ? 'bg-ink-900 text-white' : 'text-ink-600 hover:bg-ink-100'}`}>
                  {l.label}
                </NavLink>
              ))}
              {!user && (
                <div className="grid grid-cols-2 gap-2 pt-3">
                  <Link to="/login" className="btn-outline">Sign in</Link>
                  <Link to="/register" className="btn-primary">Register</Link>
                </div>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
