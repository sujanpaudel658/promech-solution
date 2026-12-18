import { useState } from 'react';
import toast from 'react-hot-toast';
import { KeyRound } from 'lucide-react';
import PasswordInput, { passwordError } from '../components/PasswordInput';
import { FormField, Spinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { getErrorMessage } from '../services/api';
import { authService } from '../services';

export default function ChangePassword({ embedded = false }) {
  useDocumentTitle('Change password');
  const { setUser } = useAuth();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const pw = passwordError(form.newPassword);
    if (pw) return setError(pw);
    if (form.newPassword !== form.confirm) return setError('New passwords do not match');
    setError('');
    setSaving(true);
    try {
      const res = await authService.changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword });
      setUser(res.user);
      setForm({ currentPassword: '', newPassword: '', confirm: '' });
      toast.success('Password changed successfully');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={embedded ? '' : 'card p-6 sm:p-8'}>
      <h1 className="text-2xl font-bold text-ink-900">Change password</h1>
      <p className="mt-1 text-sm text-slate-500">Other sessions will be signed out after you change your password.</p>
      <form onSubmit={submit} className="mt-8 max-w-md space-y-4">
        <FormField label="Current password"><PasswordInput required value={form.currentPassword} onChange={set('currentPassword')} /></FormField>
        <FormField label="New password" hint="At least 8 characters with a letter and a number"><PasswordInput required value={form.newPassword} onChange={set('newPassword')} autoComplete="new-password" /></FormField>
        <FormField label="Confirm new password" error={error}><PasswordInput required value={form.confirm} onChange={set('confirm')} autoComplete="new-password" /></FormField>
        <button className="btn-primary" disabled={saving}>{saving ? <Spinner size={16} /> : <KeyRound size={16} />} Update password</button>
      </form>
    </div>
  );
}
