import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const KEY = 'promech_cookie_notice';

export default function CookieNotice() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(localStorage.getItem(KEY) !== '1');
  }, []);

  if (!open) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-ink-200 bg-white/95 p-4 shadow-[0_-8px_30px_rgba(20,20,22,0.08)] backdrop-blur">
      <div className="container-x flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-600">
          This store uses a sign-in cookie and local cart storage so checkout works. See the{' '}
          <Link to="/privacy" className="font-semibold text-accent-600">privacy policy</Link>.
        </p>
        <button
          className="btn-primary shrink-0"
          onClick={() => {
            localStorage.setItem(KEY, '1');
            setOpen(false);
          }}
        >
          Accept
        </button>
      </div>
    </div>
  );
}
