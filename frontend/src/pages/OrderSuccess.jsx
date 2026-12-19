import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Package } from 'lucide-react';
import { OrderItems, OrderMeta, OrderTotals } from '../components/OrderSummaryCard';
import { EmptyState, PageLoader } from '../components/ui';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { orderService } from '../services';

export default function OrderSuccess() {
  useDocumentTitle('Order Confirmed');
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    orderService
      .get(id)
      .then((r) => setOrder(r.order))
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <PageLoader />;
  if (!order) return <div className="container-x py-16"><EmptyState title="Order not found" action={<Link to="/account/orders" className="btn-primary">My orders</Link>} /></div>;

  return (
    <div className="container-x max-w-3xl py-12">
      <div className="text-center animate-fade-up">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 size={44} />
        </div>
        <h1 className="mt-6 text-3xl font-bold text-ink-900">Thank you for your order!</h1>
        <p className="mt-2 text-slate-500">
          Your order <span className="font-semibold text-ink-900">{order.orderId}</span> has been placed successfully. A confirmation has been sent to {order.shippingAddress.email}.
        </p>
      </div>

      <div className="card mt-10 space-y-6 p-6 sm:p-8">
        <OrderMeta order={order} />
        <div className="border-t border-slate-100 pt-4">
          <h2 className="mb-2 font-semibold text-ink-900">Items</h2>
          <OrderItems order={order} />
        </div>
        <div className="border-t border-slate-100 pt-4">
          <OrderTotals order={order} />
        </div>
      </div>

      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Link to={`/account/orders/${order._id}`} className="btn-ink"><Package size={18} /> Track order</Link>
        <Link to={`/account/orders/${order._id}/invoice`} className="btn-outline">View invoice</Link>
        <Link to="/products" className="btn-outline">Continue shopping</Link>
      </div>
    </div>
  );
}
