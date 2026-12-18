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
      if (window.google?.accounts?.id) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In')), { once: true });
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
 * Official Google button. Config is loaded first so the mount node is visible
 * before renderButton runs (painting into display:none is what caused "fail to render").
 */
export default function GoogleSignInButton({ label = 'signin_with' }) {
  const { loginWithGoogle } = useAuth();
  const mountRef = useRef(null);
  const callbackRef = useRef(null);
  const [clientId, setClientId] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    callbackRef.current = async (response) => {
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
    };
  }, [loginWithGoogle]);

  // Phase 1: discover whether Google sign-in is enabled.
  useEffect(() => {
    let cancelled = false;
    authService
      .googleConfig()
      .then((config) => {
        if (!cancelled && config.enabled && config.clientId) setClientId(config.clientId);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Phase 2: mount node is in the DOM and visible — now render the official button.
  useEffect(() => {
    if (!clientId) return undefined;
    let cancelled = false;

    (async () => {
      try {
        await loadGisScript();
        if (cancelled || !mountRef.current || !window.google?.accounts?.id) {
          if (!cancelled) setFailed(true);
          return;
        }

        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => callbackRef.current?.(response),
          auto_select: false,
          cancel_on_tap_outside: true,
          use_fedcm_for_button: false,
        });

        const width = Math.min(Math.max(mountRef.current.clientWidth || 320, 240), 400);
        mountRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(mountRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: label,
          shape: 'rectangular',
          logo_alignment: 'left',
          width,
        });
      } catch {
        if (!cancelled) {
          setFailed(true);
          toast.error('Google Sign-In failed to load. Please refresh the page.');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [clientId, label]);

  if (!clientId) return null;

  return (
    <div className="space-y-5">
      <div className="relative flex items-center gap-3">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="text-xs font-medium uppercase tracking-wide text-slate-400">Or continue with</span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>

      <div
        ref={mountRef}
        className={`flex min-h-[44px] w-full items-center justify-center overflow-hidden rounded-xl bg-white ${busy ? 'pointer-events-none opacity-60' : ''}`}
      />

      {failed && (
        <p className="text-center text-sm text-red-600">
          Google Sign-In could not render. Hard-refresh the page, or try another browser.
        </p>
      )}
    </div>
  );
}
