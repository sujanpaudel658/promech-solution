import { useState } from 'react';
import toast from 'react-hot-toast';
import { FormField, Spinner, StatusBadge } from '../components/ui';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { getErrorMessage } from '../services/api';
import { orderService } from '../services';
import { formatDate, formatPrice } from '../utils/format';
import { isNepalMobile } from '../utils/business';

export default function TrackOrder() {
  useDocumentTitle('Track order');
  const [form, setForm] = useState({ orderId: '', phone: '' });
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.orderId.trim() || !isNepalMobile(form.phone)) {
      toast.error('Enter the order ID and the Nepal mobile number used at checkout');
      return;
    }
    setLoading(true);
    try {
      const res = await orderService.track(form);
      setOrder(res.order);
    } catch (err) {
      setOrder(null);
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-x max-w-2xl py-14">
      <h1 className="text-4xl font-bold text-ink-900">Track your order</h1>
      <p className="mt-3 text-slate-500">Enter the order ID from your confirmation and the mobile number used for delivery.</p>
      <form onSubmit={submit} className="card mt-8 space-y-4 p-6">
        <FormField label="Order ID">
          <input className="input" value={form.orderId} onChange={(e) => setForm({ ...form, orderId: e.target.value })} placeholder="PMS-YYYYMMDD-XXXXXX" />
        </FormField>
        <FormField label="Mobile number">
          <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="98XXXXXXXX" />
        </FormField>
        <button className="btn-primary" disabled={loading}>{loading && <Spinner size={16} />} Track order</button>
      </form>

      {order && (
        <div className="card mt-6 space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm text-slate-500">Order {order.orderId}</p>
              <p className="font-semibold text-ink-900">{formatDate(order.createdAt, true)}</p>
            </div>
            <StatusBadge status={order.orderStatus} />
          </div>
          <p className="text-sm text-slate-600">Delivery city: {order.city}</p>
          <p className="text-sm text-slate-600">Total: {formatPrice(order.totalAmount)} · {order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Khalti'} · {order.paymentStatus}</p>
          <ul className="text-sm text-slate-600">
            {order.products.map((p) => <li key={p.name}>{p.quantity} × {p.name}</li>)}
          </ul>
          <ol className="space-y-2 border-t border-slate-100 pt-4 text-sm">
            {[...(order.statusHistory || [])].reverse().map((h, i) => (
              <li key={i}><span className="font-semibold text-ink-900">{h.status}</span> · {formatDate(h.changedAt, true)}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
