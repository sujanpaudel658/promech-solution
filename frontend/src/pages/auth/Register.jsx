import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { UserPlus } from 'lucide-react';
import GoogleSignInButton from '../../components/GoogleSignInButton';
import PasswordInput, { passwordError } from '../../components/PasswordInput';
import { FormField, Spinner } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { getErrorMessage } from '../../services/api';
import AuthShell from './AuthShell';

export default function Register() {
  useDocumentTitle('Create account');
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const v = {};
    if (form.name.trim().length < 2) v.name = 'Please enter your full name';
    const pw = passwordError(form.password);
    if (pw) v.password = pw;
    if (form.password !== form.confirm) v.confirm = 'Passwords do not match';
    if (form.phone && !/^\+?[0-9\s-]{7,20}$/.test(form.phone)) v.phone = 'Please enter a valid phone number';
    setErrors(v);
    if (Object.keys(v).length) return;

    setLoading(true);
    try {
      await register({ name: form.name, email: form.email, phone: form.phone, password: form.password });
      toast.success('Account created successfully!');
    } catch (err) {
      toast.error(getErrorMessage(err));
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Create your account" subtitle="It only takes a minute to get started.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormField label="Full name" error={errors.name}>
          <input className="input" value={form.name} onChange={set('name')} autoComplete="name" placeholder="Ram Bahadur" />
        </FormField>
        <FormField label="Email address">
          <input type="email" required className="input" value={form.email} onChange={set('email')} autoComplete="email" placeholder="you@example.com" />
        </FormField>
        <FormField label="Phone number (optional)" error={errors.phone}>
          <input className="input" value={form.phone} onChange={set('phone')} autoComplete="tel" placeholder="98XXXXXXXX" />
        </FormField>
        <FormField label="Password" error={errors.password} hint="At least 8 characters with a letter and a number">
          <PasswordInput value={form.password} onChange={set('password')} autoComplete="new-password" />
        </FormField>
        <FormField label="Confirm password" error={errors.confirm}>
          <PasswordInput value={form.confirm} onChange={set('confirm')} autoComplete="new-password" />
        </FormField>
        <button className="btn-primary w-full !py-3" disabled={loading}>
          {loading ? <Spinner size={18} /> : <UserPlus size={18} />} Create account
        </button>
      </form>
      <div className="mt-5">
        <GoogleSignInButton label="signup_with" />
      </div>
      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account? <Link to="/login" className="font-semibold text-accent-600 hover:underline">Sign in</Link>
      </p>
    </AuthShell>
  );
}
