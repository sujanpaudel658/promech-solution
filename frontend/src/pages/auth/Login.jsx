import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { LogIn } from 'lucide-react';
import GoogleSignInButton from '../../components/GoogleSignInButton';
import PasswordInput from '../../components/PasswordInput';
import { FormField, Spinner } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { getErrorMessage } from '../../services/api';
import AuthShell from './AuthShell';

export default function Login() {
  useDocumentTitle('Sign in');
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  // Redirect after success is handled by GuestRoute using location.state.from.
  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to your ProMech Solutions account.">
      <form onSubmit={submit} className="space-y-5">
        <FormField label="Email address">
          <input type="email" required className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" placeholder="you@example.com" />
        </FormField>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-sm font-medium text-slate-700">Password</label>
            <Link to="/forgot-password" className="text-sm font-medium text-accent-600 hover:underline">Forgot password?</Link>
          </div>
          <PasswordInput required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <button className="btn-primary w-full !py-3" disabled={loading}>
          {loading ? <Spinner size={18} /> : <LogIn size={18} />} Sign in
        </button>
      </form>
      <div className="mt-5">
        <GoogleSignInButton label="signin_with" />
      </div>
      <p className="mt-6 text-center text-sm text-slate-500">
        New to ProMech Solutions? <Link to="/register" className="font-semibold text-accent-600 hover:underline">Create an account</Link>
      </p>
    </AuthShell>
  );
}
