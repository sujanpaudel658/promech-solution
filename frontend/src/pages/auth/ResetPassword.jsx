import { useState } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import PasswordInput, { passwordError } from '../../components/PasswordInput';
import { FormField, Spinner } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { getErrorMessage } from '../../services/api';
import { authService } from '../../services';
import AuthShell from './AuthShell';

export default function ResetPassword() {
  useDocumentTitle('Reset password');
  const { token } = useParams();
  const { setUser } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const pw = passwordError(password);
    if (pw) return setError(pw);
    if (password !== confirm) return setError('Passwords do not match');
    setError('');
    setLoading(true);
    try {
      const res = await authService.resetPassword(token, password);
      toast.success('Password reset successfully. You are now signed in.');
      setUser(res.user);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Set a new password" subtitle="Choose a strong password you haven't used before.">
      <form onSubmit={submit} className="space-y-5">
        <FormField label="New password" error={error}>
          <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        </FormField>
        <FormField label="Confirm new password">
          <PasswordInput value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
        </FormField>
        <button className="btn-primary w-full !py-3" disabled={loading}>
          {loading && <Spinner size={18} />} Reset password
        </button>
      </form>
    </AuthShell>
  );
}
