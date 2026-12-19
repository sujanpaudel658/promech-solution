import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, FileText, Wallet, XCircle } from 'lucide-react';
import { returnService } from '../services';
import { OrderItems, OrderMeta, OrderTotals, OrderTracker } from '../components/OrderSummaryCard';
import { ConfirmDialog, EmptyState, PageLoader, Spinner, StatusBadge } from '../components/ui';
import useDocumentTitle from '../hooks/useDocumentTitle';
import useOrderNotifications from '../hooks/useOrderNotifications';
import { getErrorMessage } from '../services/api';
import { orderService, paymentService } from '../services';
import { formatDate } from '../utils/format';

export default function OrderDetails() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [returnReason, setReturnReason] = useState('');
  useDocumentTitle(order ? `Order ${order.orderId}` : 'Order');

  const load = useCallback(() => {
    orderService
      .get(id)
      .then((r) => setOrder(r.order))
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(load, [load]);
  useOrderNotifications((event, o) => o?._id === id && load());

  if (loading) return <PageLoader />;
  if (!order) return <EmptyState title="Order not found" action={<Link to="/account/orders" className="btn-primary">Back to orders</Link>} />;

  const canCancel = ['Pending', 'Confirmed'].includes(order.orderStatus);
  const canPay = order.paymentMethod === 'KHALTI' && order.paymentStatus === 'Pending' && order.orderStatus === 'Pending';

  const cancel = async () => {
    setBusy(true);
    try {
      const res = await orderService.cancel(order._id);
      setOrder(res.order);
      toast.success('Order cancelled');
      setConfirmCancel(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const pay = async () => {
    setBusy(true);
    try {
      const res = await paymentService.initiateKhalti(order._id);
      window.location.assign(res.paymentUrl);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link to="/account/orders" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-ink-900"><ArrowLeft size={16} /> Back to orders</Link>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Order {order.orderId}</h1>
          <p className="text-sm text-slate-500">Placed on {formatDate(order.createdAt, true)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canPay && <button onClick={pay} disabled={busy} className="btn-primary">{busy ? <Spinner size={16} /> : <Wallet size={16} />} Pay with Khalti</button>}
          {canCancel && <button onClick={() => setConfirmCancel(true)} className="btn-outline !text-red-600 hover:!border-red-600"><XCircle size={16} /> Cancel order</button>}
          <Link to={`/account/orders/${order._id}/invoice`} className="btn-outline"><FileText size={16} /> View invoice</Link>
        </div>
      </div>

      <div className="card p-6">
        <div className="mb-6 flex items-center gap-2">
          <h2 className="font-semibold text-ink-900">Order status</h2>
          <StatusBadge status={order.orderStatus} />
        </div>
        <OrderTracker order={order} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="card p-6">
          <h2 className="mb-2 font-semibold text-ink-900">Items</h2>
          <OrderItems order={order} />
          <div className="mt-4 border-t border-slate-100 pt-4"><OrderTotals order={order} /></div>
        </div>
        <div className="space-y-6">
          <div className="card p-6"><OrderMeta order={order} /></div>
          {order.statusHistory?.length > 0 && (
            <div className="card p-6">
              <h2 className="mb-4 font-semibold text-ink-900">Activity</h2>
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
          )}
        </div>
      </div>

      {order.orderStatus === 'Delivered' && (
        <form
          className="card space-y-3 p-6"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              const res = await returnService.create({ orderId: order._id, reason: returnReason });
              toast.success(res.message);
              setReturnReason('');
            } catch (err) {
              toast.error(getErrorMessage(err));
            } finally {
              setBusy(false);
            }
          }}
        >
          <h2 className="font-semibold text-ink-900">Request a return</h2>
          <p className="text-sm text-slate-500">Available for 7 days after delivery. See the return policy for conditions.</p>
          <textarea className="input min-h-24" value={returnReason} onChange={(e) => setReturnReason(e.target.value)} minLength={8} required placeholder="Why are you returning this order?" />
          <button className="btn-primary" disabled={busy}>Submit return request</button>
        </form>
      )}

      <ConfirmDialog
        open={confirmCancel}
        title="Cancel this order?"
        message={order.paymentStatus === 'Paid' ? 'Your order will be cancelled and our team will process a refund for your Khalti payment.' : 'Your order will be cancelled. This cannot be undone.'}
        confirmLabel="Cancel order"
        loading={busy}
        onConfirm={cancel}
        onCancel={() => setConfirmCancel(false)}
      />
    </div>
  );
}
