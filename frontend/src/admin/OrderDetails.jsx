import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Ban, RefreshCw, User } from 'lucide-react';
import { OrderItems, OrderMeta, OrderTotals, OrderTracker } from '../components/OrderSummaryCard';
import { ConfirmDialog, EmptyState, FormField, PageLoader, Spinner, StatusBadge } from '../components/ui';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { getErrorMessage } from '../services/api';
import { orderService } from '../services';
import { ORDER_STATUSES, formatDate } from '../utils/format';

export default function OrderDetails() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  useDocumentTitle(order ? `Order ${order.orderId}` : 'Order');

  const load = useCallback(() => {
    orderService
      .get(id)
      .then((r) => {
        setOrder(r.order);
        setStatus(r.order.orderStatus);
      })
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [id]);
  useEffect(load, [load]);

  if (loading) return <PageLoader />;
  if (!order) return <EmptyState title="Order not found" action={<Link to="/admin/orders" className="btn-primary">Back to orders</Link>} />;

  const locked = ['Delivered', 'Cancelled'].includes(order.orderStatus);
  const awaitingKhalti = order.paymentMethod === 'KHALTI' && order.paymentStatus !== 'Paid';

  const update = async (newStatus) => {
    setSaving(true);
    try {
      const res = await orderService.updateStatus(order._id, newStatus, note);
      setOrder(res.order);
      setStatus(res.order.orderStatus);
      setNote('');
      setConfirmCancel(false);
      toast.success(res.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link to="/admin/orders" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-ink-900"><ArrowLeft size={16} /> Back to orders</Link>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Order {order.orderId}</h1>
          <p className="text-sm text-slate-500">Placed {formatDate(order.createdAt, true)}</p>
        </div>
        <div className="flex gap-2"><StatusBadge status={order.orderStatus} /><StatusBadge status={order.paymentStatus} /></div>
      </div>

      <div className="card p-6"><OrderTracker order={order} /></div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <div className="card p-6">
            <h2 className="mb-2 font-semibold text-ink-900">Ordered products</h2>
            <OrderItems order={order} />
            <div className="mt-4 border-t border-slate-100 pt-4"><OrderTotals order={order} /></div>
          </div>
          <div className="card p-6">
            <h2 className="mb-4 font-semibold text-ink-900">Shipping & payment</h2>
            <OrderMeta order={order} />
            {order.payment?.transactionId && <p className="mt-4 text-xs text-slate-500">Khalti transaction ID: <span className="font-mono">{order.payment.transactionId}</span></p>}
          </div>
        </div>

        <div className="space-y-6">
          <div className="card space-y-4 p-6">
            <h2 className="font-semibold text-ink-900">Update status</h2>
            {locked ? (
              <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">This order is {order.orderStatus.toLowerCase()} and can no longer be changed.</p>
            ) : (
              <>
                {awaitingKhalti && <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">Khalti payment has not been verified yet. The order can only progress once payment is confirmed.</p>}
                <FormField label="Order status">
                  <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
                    {ORDER_STATUSES.filter((s) => s !== 'Cancelled').map((s) => <option key={s}>{s}</option>)}
                  </select>
                </FormField>
                <FormField label="Note (optional)"><input className="input" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Dispatched via courier" /></FormField>
                <button onClick={() => update(status)} disabled={saving || status === order.orderStatus} className="btn-ink w-full">{saving ? <Spinner size={16} /> : <RefreshCw size={16} />} Update status</button>
                <button onClick={() => setConfirmCancel(true)} disabled={saving} className="btn-outline w-full !text-red-600 hover:!border-red-600"><Ban size={16} /> Cancel order</button>
              </>
            )}
          </div>

          <div className="card p-6">
            <h2 className="mb-4 font-semibold text-ink-900">Customer</h2>
            {order.user ? (
              <Link to={`/admin/customers/${order.user._id}`} className="flex items-center gap-3 rounded-lg p-2 hover:bg-slate-50">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-ink-100 text-ink-800"><User size={18} /></span>
                <div className="min-w-0">
                  <p className="font-medium text-ink-900">{order.user.name}</p>
                  <p className="truncate text-xs text-slate-500">{order.user.email} {order.user.phone && `· ${order.user.phone}`}</p>
                </div>
              </Link>
            ) : (
              <p className="text-sm text-slate-500">Customer account no longer exists.</p>
            )}
          </div>

          <div className="card p-6">
            <h2 className="mb-4 font-semibold text-ink-900">History</h2>
            <ol className="space-y-4 border-l-2 border-slate-100 pl-5">
              {[...order.statusHistory].reverse().map((h, i) => (
                <li key={i} className="relative">
                  <span className="absolute top-1 -left-[27px] h-3 w-3 rounded-full bg-accent-500 ring-4 ring-white" />
                  <p className="text-sm font-semibold text-ink-900">{h.status}</p>
                  {h.note && <p className="text-xs text-slate-500">{h.note}</p>}
                  <p className="text-xs text-slate-400">{formatDate(h.changedAt, true)}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        title="Cancel this order?"
        message={`Order ${order.orderId} will be cancelled and its items returned to inventory. The customer will be notified.${order.paymentStatus === 'Paid' ? ' This order was paid via Khalti — remember to issue a refund.' : ''}`}
        confirmLabel="Cancel order"
        loading={saving}
        onConfirm={() => update('Cancelled')}
        onCancel={() => setConfirmCancel(false)}
      />
    </div>
  );
}
