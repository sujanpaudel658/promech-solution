import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { MailCheck } from 'lucide-react';
import { FormField, Spinner } from '../../components/ui';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { getErrorMessage } from '../../services/api';
import { authService } from '../../services';
import AuthShell from './AuthShell';

export default function ForgotPassword() {
  useDocumentTitle('Forgot password');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authService.forgotPassword(email);
      setSent(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Forgot your password?" subtitle="Enter your email and we'll send you a link to reset it.">
      {sent ? (
        <div className="card p-6 text-center">
          <MailCheck size={40} className="mx-auto text-emerald-600" />
          <p className="mt-4 text-slate-600">If an account exists for <strong>{email}</strong>, a password reset link has been sent. The link expires in 30 minutes.</p>
          <Link to="/login" className="btn-primary mt-6">Back to sign in</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <FormField label="Email address">
            <input type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </FormField>
          <button className="btn-primary w-full !py-3" disabled={loading}>
            {loading && <Spinner size={18} />} Send reset link
          </button>
          <p className="text-center text-sm text-slate-500">
            Remembered it? <Link to="/login" className="font-semibold text-accent-600 hover:underline">Sign in</Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
