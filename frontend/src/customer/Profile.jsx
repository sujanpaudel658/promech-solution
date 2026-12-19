import { useState } from 'react';
import toast from 'react-hot-toast';
import { Save } from 'lucide-react';
import { FormField, Spinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { getErrorMessage } from '../services/api';
import { authService } from '../services';

export default function Profile() {
  useDocumentTitle('Edit profile');
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({
    name: user.name || '',
    phone: user.phone || '',
    street: user.address?.street || '',
    city: user.address?.city || '',
    district: user.address?.district || '',
    province: user.address?.province || '',
    postalCode: user.address?.postalCode || '',
  });
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (form.phone && !/^\+?[0-9\s-]{7,20}$/.test(form.phone)) return toast.error('Please enter a valid phone number');
    setSaving(true);
    try {
      const res = await authService.updateProfile({
        name: form.name,
        phone: form.phone,
        address: { street: form.street, city: form.city, district: form.district, province: form.province, postalCode: form.postalCode },
      });
      setUser(res.user);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card p-6 sm:p-8">
      <h1 className="text-2xl font-bold text-ink-900">Edit profile</h1>
      <p className="mt-1 text-sm text-slate-500">Your saved details are used to pre-fill checkout.</p>
      <form onSubmit={submit} className="mt-8 space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Full name"><input required minLength={2} className="input" value={form.name} onChange={set('name')} /></FormField>
          <FormField label="Email address" hint="Email cannot be changed"><input className="input" value={user.email} disabled /></FormField>
          <FormField label="Phone number"><input className="input" value={form.phone} onChange={set('phone')} placeholder="98XXXXXXXX" /></FormField>
        </div>
        <div>
          <h2 className="mb-4 font-semibold text-ink-900">Delivery address</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><FormField label="Street address"><input className="input" value={form.street} onChange={set('street')} /></FormField></div>
            <FormField label="City"><input className="input" value={form.city} onChange={set('city')} /></FormField>
            <FormField label="District"><input className="input" value={form.district} onChange={set('district')} /></FormField>
            <FormField label="Province"><input className="input" value={form.province} onChange={set('province')} /></FormField>
            <FormField label="Postal code"><input className="input" value={form.postalCode} onChange={set('postalCode')} /></FormField>
          </div>
        </div>
        <button className="btn-primary" disabled={saving}>{saving ? <Spinner size={16} /> : <Save size={16} />} Save changes</button>
      </form>
    </div>
  );
}
