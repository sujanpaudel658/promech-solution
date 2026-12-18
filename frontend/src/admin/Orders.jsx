import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, Search, ShoppingBag } from 'lucide-react';
import { EmptyState, PageLoader, Pagination, StatusBadge } from '../components/ui';
import useDebounce from '../hooks/useDebounce';
import useDocumentTitle from '../hooks/useDocumentTitle';
import useOrderNotifications from '../hooks/useOrderNotifications';
import { getErrorMessage } from '../services/api';
import { orderService } from '../services';
import { ORDER_STATUSES, formatDate, formatPrice } from '../utils/format';

export default function Orders() {
  useDocumentTitle('Manage orders');
  const [filters, setFilters] = useState({ search: '', status: '', paymentStatus: '', paymentMethod: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const search = useDebounce(filters.search);

  const load = useCallback(() => {
    orderService
      .list({ ...filters, search, page, limit: 15 })
      .then(setData)
      .catch((err) => toast.error(getErrorMessage(err)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, filters.status, filters.paymentStatus, filters.paymentMethod, page]);

  useEffect(load, [load]);
  useOrderNotifications(load);

  const setFilter = (k) => (e) => {
    setFilters((f) => ({ ...f, [k]: e.target.value }));
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Orders</h1>
        <p className="text-sm text-slate-500">{data ? `${data.total} orders` : 'Manage customer orders'}</p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {['', ...ORDER_STATUSES].map((s) => (
          <button key={s || 'all'} onClick={() => setFilter('status')({ target: { value: s } })} className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition ${filters.status === s ? 'bg-ink-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-200'}`}>
            {s || 'All'}
          </button>
        ))}
      </div>

      <div className="card grid gap-3 p-4 md:grid-cols-[2fr_1fr_1fr]">
        <div className="relative">
          <Search size={18} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
          <input className="input pl-10" placeholder="Search by order ID, customer name or email" value={filters.search} onChange={setFilter('search')} />
        </div>
        <select className="input" value={filters.paymentStatus} onChange={setFilter('paymentStatus')} aria-label="Payment status">
          <option value="">Any payment status</option>
          {['Pending', 'Paid', 'Failed', 'Refunded'].map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className="input" value={filters.paymentMethod} onChange={setFilter('paymentMethod')} aria-label="Payment method">
          <option value="">Any payment method</option>
          <option value="COD">Cash on Delivery</option>
          <option value="KHALTI">Khalti</option>
        </select>
      </div>

      {!data ? (
        <PageLoader />
      ) : data.orders.length === 0 ? (
        <div className="card"><EmptyState icon={ShoppingBag} title="No orders found" message="Try changing the filters." /></div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead><tr><th>Order ID</th><th>Customer</th><th>Date</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th /></tr></thead>
              <tbody>
                {data.orders.map((o) => (
                  <tr key={o._id}>
                    <td className="font-semibold whitespace-nowrap text-ink-900">{o.orderId}</td>
                    <td>
                      <p className="font-medium text-ink-900">{o.shippingAddress.fullName}</p>
                      <p className="text-xs text-slate-500">{o.user?.email || o.shippingAddress.email}</p>
                    </td>
                    <td className="whitespace-nowrap text-slate-500">{formatDate(o.createdAt, true)}</td>
                    <td>{o.products.reduce((n, p) => n + p.quantity, 0)}</td>
                    <td className="font-medium whitespace-nowrap">{formatPrice(o.totalAmount)}</td>
                    <td>
                      <p className="text-xs font-medium text-slate-600">{o.paymentMethod === 'COD' ? 'COD' : 'Khalti'}</p>
                      <StatusBadge status={o.paymentStatus} />
                    </td>
                    <td><StatusBadge status={o.orderStatus} /></td>
                    <td><Link to={`/admin/orders/${o._id}`} className="btn-outline btn-sm"><Eye size={14} /> View</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-100 p-4"><Pagination page={data.page} pages={data.pages} onChange={setPage} /></div>
        </div>
      )}
    </div>
  );
}
