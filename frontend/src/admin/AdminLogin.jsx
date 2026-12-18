import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ShieldCheck } from 'lucide-react';
import Logo from '../components/Logo';
import PasswordInput from '../components/PasswordInput';
import { FormField, Spinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { getErrorMessage } from '../services/api';

export default function AdminLogin() {
  useDocumentTitle('Admin sign in');
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form.email, form.password, 'admin');
      toast.success('Welcome to the admin panel');
    } catch (err) {
      toast.error(getErrorMessage(err));
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink-950 p-4">
      <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-accent-500/20 blur-3xl" />
      <div className="absolute -right-32 -bottom-32 h-96 w-96 rounded-full bg-accent-500/10 blur-3xl" />
      <div className="relative w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl animate-fade-up sm:p-10">
        <div className="flex justify-center"><Logo className="h-16" /></div>
        <div className="mt-6 flex items-center justify-center gap-2 text-sm font-semibold text-ink-700">
          <ShieldCheck size={18} className="text-accent-500" /> Administrator access
        </div>
        <form onSubmit={submit} className="mt-8 space-y-5">
          <FormField label="Admin email">
            <input type="email" required className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="username" />
          </FormField>
          <FormField label="Password">
            <PasswordInput required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </FormField>
          <button className="btn-ink w-full !py-3" disabled={loading}>{loading && <Spinner size={18} />} Sign in to dashboard</button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500"><Link to="/" className="hover:text-accent-600">← Back to store</Link></p>
      </div>
    </div>
  );
}
