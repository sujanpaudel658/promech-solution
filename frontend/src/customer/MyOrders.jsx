import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Package } from 'lucide-react';
import SmartImage from '../components/SmartImage';
import { EmptyState, PageLoader, Pagination, StatusBadge } from '../components/ui';
import useDocumentTitle from '../hooks/useDocumentTitle';
import useOrderNotifications from '../hooks/useOrderNotifications';
import { getErrorMessage } from '../services/api';
import { orderService } from '../services';
import { ORDER_STATUSES, formatDate, formatPrice } from '../utils/format';

export default function MyOrders() {
  useDocumentTitle('My orders');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);

  const load = useCallback(() => {
    orderService
      .mine({ status: status || undefined, page, limit: 8 })
      .then(setData)
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [status, page]);

  useEffect(load, [load]);
  useOrderNotifications(load);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <h1 className="text-2xl font-bold text-ink-900">My orders</h1>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input sm:w-48" aria-label="Filter by status">
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      {!data ? (
        <PageLoader />
      ) : data.orders.length === 0 ? (
        <div className="card">
          <EmptyState icon={Package} title="No orders found" message={status ? `You have no ${status.toLowerCase()} orders.` : 'You have not placed any orders yet.'} action={<Link to="/products" className="btn-primary">Start shopping</Link>} />
        </div>
      ) : (
        <div className="space-y-4">
          {data.orders.map((o) => (
            <div key={o._id} className="card overflow-hidden transition hover:shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-3 text-sm">
                <div className="flex flex-wrap gap-x-6 gap-y-1">
                  <span><span className="text-slate-500">Order </span><span className="font-semibold text-ink-900">{o.orderId}</span></span>
                  <span className="text-slate-500">{formatDate(o.createdAt, true)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={o.orderStatus} />
                  {o.paymentMethod === 'KHALTI' && <StatusBadge status={o.paymentStatus} />}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4 p-5">
                <div className="flex -space-x-3">
                  {o.products.slice(0, 4).map((p) => (
                    <SmartImage key={String(p.product)} src={p.image} alt={p.name} className="h-14 w-14 rounded-xl border-2 border-white" iconSize={16} />
                  ))}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-sm font-medium text-ink-900">{o.products.map((p) => p.name).join(', ')}</p>
                  <p className="text-xs text-slate-500">{o.products.reduce((n, p) => n + p.quantity, 0)} item(s) · {o.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Khalti'}</p>
                </div>
                <p className="font-bold text-ink-900">{formatPrice(o.totalAmount)}</p>
                <Link to={`/account/orders/${o._id}`} className="btn-outline btn-sm">View details</Link>
              </div>
            </div>
          ))}
          <Pagination page={data.page} pages={data.pages} onChange={setPage} />
        </div>
      )}
    </div>
  );
}
