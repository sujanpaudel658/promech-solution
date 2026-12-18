import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services';
import { getErrorMessage } from '../services/api';

const GIS_SRC = 'https://accounts.google.com/gsi/client';

let gisScriptPromise;

function loadGisScript() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (gisScriptPromise) return gisScriptPromise;
  gisScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GIS_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In')));
      return;
    }
    const script = document.createElement('script');
    script.src = GIS_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Google Sign-In'));
    document.head.appendChild(script);
  });
  return gisScriptPromise;
}

/**
 * Renders the official Google button when GOOGLE_CLIENT_ID is configured on the API.
 * Hidden (returns null) when Google sign-in is disabled.
 */
export default function GoogleSignInButton({ label = 'signin_with' }) {
  const { loginWithGoogle } = useAuth();
  const buttonRef = useRef(null);
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const config = await authService.googleConfig();
        if (cancelled || !config.enabled || !config.clientId) return;

        await loadGisScript();
        if (cancelled || !buttonRef.current || !window.google?.accounts?.id) return;

        window.google.accounts.id.initialize({
          client_id: config.clientId,
          callback: async (response) => {
            if (!response?.credential) {
              toast.error('Google sign-in was cancelled');
              return;
            }
            setBusy(true);
            try {
              const user = await loginWithGoogle(response.credential);
              toast.success(`Welcome, ${user.name.split(' ')[0]}!`);
            } catch (err) {
              toast.error(getErrorMessage(err));
              setBusy(false);
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        buttonRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(buttonRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: label,
          shape: 'rectangular',
          logo_alignment: 'left',
          width: Math.min(buttonRef.current.offsetWidth || 384, 400),
        });

        if (!cancelled) setEnabled(true);
      } catch {
        // Google not configured or script blocked — keep email/password only.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [label, loginWithGoogle]);

  return (
    <div className={enabled ? 'space-y-5' : 'hidden'} aria-hidden={!enabled}>
      <div className="relative flex items-center gap-3">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="text-xs font-medium uppercase tracking-wide text-slate-400">Or continue with</span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>
      <div
        ref={buttonRef}
        className={`flex min-h-[44px] w-full justify-center overflow-hidden rounded-xl ${busy ? 'pointer-events-none opacity-60' : ''}`}
      />
    </div>
  );
}
