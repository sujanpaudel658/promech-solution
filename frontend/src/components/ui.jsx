import { useEffect } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, Loader2, PackageOpen, X } from 'lucide-react';
import { STATUS_STYLES } from '../utils/format';

export function Spinner({ size = 20, className = '' }) {
  return <Loader2 size={size} className={`animate-spin ${className}`} />;
}

export function PageLoader({ label = 'Loading...' }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-slate-500">
      <Spinner size={32} className="text-accent-500" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon = PackageOpen, title, message, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center animate-fade-in">
      <div className="mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-ink-50 text-ink-700">
        <Icon size={30} />
      </div>
      <h3 className="text-lg font-semibold text-ink-900">{title}</h3>
      {message && <p className="mt-1 max-w-md text-sm text-slate-500">{message}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function StatusBadge({ status }) {
  return <span className={`badge ${STATUS_STYLES[status] || 'bg-slate-100 text-slate-700'}`}>{status}</span>;
}

export function Modal({ open, onClose, title, children, size = 'max-w-lg' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div role="dialog" aria-modal="true" className={`relative w-full ${size} max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl animate-fade-up`}>
        {title && (
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h3 className="text-lg font-semibold text-ink-900">{title}</h3>
            <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close">
              <X size={20} />
            </button>
          </div>
        )}
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', onConfirm, onCancel, loading, disabled, danger = true, children }) {
  return (
    <Modal open={open} onClose={loading ? undefined : onCancel} size="max-w-md">
      <div className="flex gap-4">
        <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-full ${danger ? 'bg-red-100 text-red-600' : 'bg-accent-100 text-accent-600'}`}>
          <AlertTriangle size={22} />
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-ink-900">{title}</h3>
          <p className="mt-1 text-sm text-slate-500">{message}</p>
          {children}
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-3">
        <button className="btn-outline" onClick={onCancel} disabled={loading}>
          Cancel
        </button>
        <button className={danger ? 'btn-danger' : 'btn-primary'} onClick={onConfirm} disabled={loading || disabled}>
          {loading && <Spinner size={16} />}
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function Pagination({ page, pages, onChange }) {
  if (!pages || pages <= 1) return null;
  const nums = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(pages, start + 4);
  for (let i = Math.max(1, end - 4); i <= end; i += 1) nums.push(i);

  const base = 'grid h-10 min-w-10 place-items-center rounded-lg px-3 text-sm font-medium transition';
  return (
    <nav className="flex items-center justify-center gap-1.5" aria-label="Pagination">
      <button className={`${base} border border-slate-200 bg-white hover:border-ink-900 disabled:opacity-40`} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page">
        <ChevronLeft size={16} />
      </button>
      {nums.map((n) => (
        <button
          key={n}
          onClick={() => onChange(n)}
          className={`${base} ${n === page ? 'bg-ink-900 text-white' : 'border border-slate-200 bg-white text-slate-700 hover:border-ink-900'}`}
          aria-current={n === page ? 'page' : undefined}
        >
          {n}
        </button>
      ))}
      <button className={`${base} border border-slate-200 bg-white hover:border-ink-900 disabled:opacity-40`} disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page">
        <ChevronRight size={16} />
      </button>
    </nav>
  );
}

export function QuantitySelector({ value, onChange, max, min = 1, size = 'md', disabled }) {
  const dim = size === 'sm' ? 'h-8 w-8' : 'h-11 w-11';
  return (
    <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white">
      <button type="button" className={`${dim} grid place-items-center text-lg text-slate-600 hover:text-ink-900 disabled:opacity-40`} onClick={() => onChange(value - 1)} disabled={disabled || value <= min} aria-label="Decrease quantity">
        −
      </button>
      <span className={`min-w-10 text-center font-semibold text-ink-900 ${size === 'sm' ? 'text-sm' : ''}`}>{value}</span>
      <button type="button" className={`${dim} grid place-items-center text-lg text-slate-600 hover:text-ink-900 disabled:opacity-40`} onClick={() => onChange(value + 1)} disabled={disabled || value >= max} aria-label="Increase quantity">
        +
      </button>
    </div>
  );
}

export function SectionHeading({ eyebrow, title, subtitle, action, center = false }) {
  return (
    <div className={`mb-8 flex flex-col gap-4 sm:mb-10 ${center ? 'items-center text-center' : 'sm:flex-row sm:items-end sm:justify-between'}`}>
      <div className={center ? 'max-w-2xl' : 'max-w-2xl'}>
        {eyebrow && <p className="mb-2 text-[11px] font-bold tracking-[0.28em] text-accent-600 uppercase sm:text-xs">{eyebrow}</p>}
        <h2 className="text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl md:text-[2.05rem]">{title}</h2>
        {subtitle && <p className="mt-2 text-sm leading-relaxed text-ink-500 sm:text-base">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, tone = 'ink', hint }) {
  const tones = {
    ink: 'bg-ink-50 text-ink-700',
    orange: 'bg-accent-50 text-accent-600',
    green: 'bg-emerald-50 text-emerald-600',
    red: 'bg-red-50 text-red-600',
    amber: 'bg-amber-50 text-amber-600',
    violet: 'bg-violet-50 text-violet-600',
  };
  return (
    <div className="card flex items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-md">
      <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${tones[tone]}`}>
        <Icon size={22} />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-slate-500">{label}</p>
        <p className="truncate text-2xl font-bold text-ink-900">{value}</p>
        {hint && <p className="text-xs text-slate-400">{hint}</p>}
      </div>
    </div>
  );
}

export function FormField({ label, error, children, hint }) {
  return (
    <div>
      {label && <label className="label">{label}</label>}
      {children}
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : hint ? <p className="mt-1 text-xs text-slate-400">{hint}</p> : null}
    </div>
  );
}
