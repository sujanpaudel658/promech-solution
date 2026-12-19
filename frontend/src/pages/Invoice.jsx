import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { OrderItems, OrderTotals } from '../components/OrderSummaryCard';
import { EmptyState, PageLoader } from '../components/ui';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { orderService } from '../services';
import { BUSINESS } from '../utils/business';
import { formatDate } from '../utils/format';

export default function Invoice() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  useDocumentTitle(order ? `Invoice ${order.orderId}` : 'Invoice');

  useEffect(() => {
    orderService.get(id).then((r) => setOrder(r.order)).catch(() => setOrder(null)).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <PageLoader />;
  if (!order) return <div className="container-x py-16"><EmptyState title="Invoice not found" action={<Link to="/account/orders" className="btn-primary">My orders</Link>} /></div>;

  const ship = order.shippingAddress;
  return (
    <div className="container-x max-w-3xl py-10">
      <div className="mb-6 flex flex-wrap gap-3 print:hidden">
        <Link to={`/account/orders/${order._id}`} className="btn-outline">Back to order</Link>
        <button className="btn-primary" onClick={() => window.print()}>Print invoice</button>
      </div>
      <article className="card p-6 sm:p-10">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row">
          <div>
            <p className="text-sm font-semibold tracking-wider text-accent-600 uppercase">Tax invoice</p>
            <h1 className="mt-1 text-2xl font-bold text-ink-900">{BUSINESS.name}</h1>
            <p className="mt-2 text-sm text-slate-600">{BUSINESS.address}</p>
            <p className="text-sm text-slate-600">{BUSINESS.phone}</p>
            <p className="text-sm text-slate-600">{BUSINESS.email}</p>
          </div>
          <div className="text-sm sm:text-right">
            <p className="font-semibold text-ink-900">Invoice {order.orderId}</p>
            <p className="text-slate-500">{formatDate(order.createdAt, true)}</p>
            <p className="mt-2 text-slate-600">Payment: {order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Khalti'}</p>
            <p className="text-slate-600">Status: {order.paymentStatus}</p>
          </div>
        </div>
        <div className="mt-6 text-sm">
          <p className="font-semibold text-ink-900">Billed to</p>
          <p>{ship.fullName}</p>
          <p>{ship.address}</p>
          <p>{[ship.city, ship.district, ship.province].filter(Boolean).join(', ')}</p>
          <p>{ship.phone}</p>
          <p>{ship.email}</p>
        </div>
        <div className="mt-6">
          <OrderItems order={order} />
        </div>
        <div className="mt-4 border-t border-slate-200 pt-4">
          <OrderTotals order={order} />
        </div>
        <p className="mt-8 text-xs text-slate-500">This invoice was issued by {BUSINESS.name}. Keep it for warranty and return requests.</p>
      </article>
    </div>
  );
}
