import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { PageLoader, Spinner, StatusBadge } from '../components/ui';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { getErrorMessage } from '../services/api';
import { commerceAdminService } from '../services';
import { formatDate, formatPrice } from '../utils/format';

function useAdminList(loader) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const load = () => loader().then(setRows).catch((err) => toast.error(getErrorMessage(err))).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);
  return { rows, setRows, loading, load };
}

export function AdminCoupons() {
  useDocumentTitle('Coupons');
  const { rows, loading, load } = useAdminList(() => commerceAdminService.coupons().then((r) => r.coupons));
  const [form, setForm] = useState({ code: '', type: 'percent', value: 10, minOrder: 0, maxDiscount: 0, usageLimit: 0 });
  const [saving, setSaving] = useState(false);

  const create = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await commerceAdminService.createCoupon(form);
      toast.success('Coupon created');
      setForm({ ...form, code: '' });
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader />;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-ink-900">Coupons</h1>
      <form onSubmit={create} className="card grid gap-3 p-5 sm:grid-cols-3">
        <input className="input" placeholder="Code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required />
        <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
          <option value="percent">Percent</option>
          <option value="fixed">Fixed amount</option>
        </select>
        <input className="input" type="number" min="0" value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} />
        <input className="input" type="number" min="0" placeholder="Minimum order" value={form.minOrder} onChange={(e) => setForm({ ...form, minOrder: Number(e.target.value) })} />
        <input className="input" type="number" min="0" placeholder="Max discount" value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: Number(e.target.value) })} />
        <input className="input" type="number" min="0" placeholder="Usage limit, 0 = unlimited" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: Number(e.target.value) })} />
        <button className="btn-primary sm:col-span-3" disabled={saving}>{saving && <Spinner size={16} />} Create coupon</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="table-base">
          <thead><tr><th>Code</th><th>Offer</th><th>Used</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c._id}>
                <td className="font-semibold">{c.code}</td>
                <td>{c.type === 'percent' ? `${c.value}%` : formatPrice(c.value)}</td>
                <td>{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ''}</td>
                <td>{c.isActive ? 'Active' : 'Off'}</td>
                <td className="space-x-2">
                  <button className="text-sm font-semibold text-accent-600" onClick={() => commerceAdminService.updateCoupon(c._id, { isActive: !c.isActive }).then(load)}>{c.isActive ? 'Disable' : 'Enable'}</button>
                  <button className="text-sm font-semibold text-red-600" onClick={() => commerceAdminService.deleteCoupon(c._id).then(load)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminReviews() {
  useDocumentTitle('Reviews');
  const { rows, loading, load } = useAdminList(() => commerceAdminService.reviews().then((r) => r.reviews));
  if (loading) return <PageLoader />;
  return (
    <div>
      <h1 className="text-2xl font-bold text-ink-900">Product reviews</h1>
      <ul className="mt-6 space-y-3">
        {rows.map((review) => (
          <li key={review._id} className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-ink-900">{review.product?.name} · {review.rating}/5</p>
              <StatusBadge status={review.status} />
            </div>
            <p className="mt-2 text-sm text-slate-600">{review.comment}</p>
            <p className="mt-1 text-xs text-slate-400">{review.user?.name} · {formatDate(review.createdAt, true)}</p>
            {review.status === 'pending' && (
              <div className="mt-3 flex gap-2">
                <button className="btn-primary" onClick={() => commerceAdminService.reviewStatus(review._id, 'approved').then(load)}>Approve</button>
                <button className="btn-outline" onClick={() => commerceAdminService.reviewStatus(review._id, 'rejected').then(load)}>Reject</button>
              </div>
            )}
          </li>
        ))}
        {rows.length === 0 && <li className="text-sm text-slate-500">No reviews yet.</li>}
      </ul>
    </div>
  );
}

export function AdminReturns() {
  useDocumentTitle('Returns');
  const { rows, loading, load } = useAdminList(() => commerceAdminService.returns().then((r) => r.requests));
  const update = async (id, status) => {
    try {
      await commerceAdminService.updateReturn(id, { status });
      toast.success(`Return ${status.toLowerCase()}`);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };
  if (loading) return <PageLoader />;
  return (
    <div>
      <h1 className="text-2xl font-bold text-ink-900">Return requests</h1>
      <ul className="mt-6 space-y-3">
        {rows.map((item) => (
          <li key={item._id} className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-ink-900">{item.order?.orderId} · {item.user?.name}</p>
              <StatusBadge status={item.status} />
            </div>
            <p className="mt-2 text-sm text-slate-600">{item.reason}</p>
            {item.status === 'Requested' && (
              <div className="mt-3 flex gap-2">
                <button className="btn-primary" onClick={() => update(item._id, 'Approved')}>Approve</button>
                <button className="btn-outline" onClick={() => update(item._id, 'Rejected')}>Reject</button>
              </div>
            )}
            {item.status === 'Approved' && <button className="btn-primary mt-3" onClick={() => update(item._id, 'Refunded')}>Mark refunded</button>}
          </li>
        ))}
        {rows.length === 0 && <li className="text-sm text-slate-500">No return requests.</li>}
      </ul>
    </div>
  );
}

export function AdminInbox() {
  useDocumentTitle('Enquiries');
  const [enquiries, setEnquiries] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    Promise.all([commerceAdminService.enquiries(), commerceAdminService.subscribers()])
      .then(([e, s]) => {
        setEnquiries(e.enquiries);
        setSubscribers(s.subscribers);
      })
      .finally(() => setLoading(false));
  }, []);
  if (loading) return <PageLoader />;
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section>
        <h1 className="text-2xl font-bold text-ink-900">Enquiries</h1>
        <ul className="mt-4 space-y-3">
          {enquiries.map((item) => (
            <li key={item._id} className="card p-4">
              <div className="flex justify-between gap-2">
                <p className="font-semibold text-ink-900">{item.name}</p>
                <StatusBadge status={item.status} />
              </div>
              <p className="text-xs text-slate-500">{item.email} {item.phone && `· ${item.phone}`}</p>
              <p className="mt-2 text-sm text-slate-600">{item.message}</p>
              {item.status === 'new' && (
                <button className="mt-3 text-sm font-semibold text-accent-600" onClick={() => commerceAdminService.markEnquiry(item._id).then(() => setEnquiries((list) => list.map((e) => (e._id === item._id ? { ...e, status: 'read' } : e))))}>Mark read</button>
              )}
            </li>
          ))}
          {enquiries.length === 0 && <li className="text-sm text-slate-500">No enquiries yet.</li>}
        </ul>
      </section>
      <section>
        <h2 className="text-2xl font-bold text-ink-900">Newsletter</h2>
        <ul className="card mt-4 divide-y divide-slate-100">
          {subscribers.map((s) => <li key={s._id} className="px-4 py-3 text-sm">{s.email}</li>)}
          {subscribers.length === 0 && <li className="px-4 py-3 text-sm text-slate-500">No subscribers yet.</li>}
        </ul>
      </section>
    </div>
  );
}
