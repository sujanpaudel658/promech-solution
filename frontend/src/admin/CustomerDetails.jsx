import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Mail, MapPin, Phone, ShoppingBag, Wallet } from 'lucide-react';
import { EmptyState, PageLoader, StatCard, StatusBadge } from '../components/ui';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { userService } from '../services';
import { formatDate, formatPrice } from '../utils/format';
import { BlockToggle } from './Customers';

export default function CustomerDetails() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  useDocumentTitle(data?.user?.name || 'Customer');

  useEffect(() => {
    userService.get(id).then(setData).catch(() => setError(true));
  }, [id]);

  if (error) return <EmptyState title="Customer not found" action={<Link to="/admin/customers" className="btn-primary">Back to customers</Link>} />;
  if (!data) return <PageLoader />;
  const { user, orders, stats } = data;
  const address = [user.address?.street, user.address?.city, user.address?.province].filter(Boolean).join(', ');

  return (
    <div className="space-y-6">
      <Link to="/admin/customers" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-ink-900"><ArrowLeft size={16} /> Back to customers</Link>

      <div className="card flex flex-col gap-6 p-6 sm:flex-row sm:items-center">
        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-ink-900 text-2xl font-bold text-white">{user.name[0]}</span>
        <div className="flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-ink-900">{user.name}</h1>
            <span className={`badge ${user.isBlocked ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>{user.isBlocked ? 'Blocked' : 'Active'}</span>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-500">
            <span className="flex items-center gap-1.5"><Mail size={14} /> {user.email}</span>
            <span className="flex items-center gap-1.5"><Phone size={14} /> {user.phone || '—'}</span>
            <span className="flex items-center gap-1.5"><MapPin size={14} /> {address || 'No address'}</span>
            <span className="flex items-center gap-1.5"><Calendar size={14} /> Joined {formatDate(user.createdAt)}</span>
          </div>
        </div>
        <BlockToggle user={user} onChange={(u) => setData((d) => ({ ...d, user: u }))} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard icon={ShoppingBag} label="Total orders" value={stats.orderCount} tone="orange" />
        <StatCard icon={Wallet} label="Total spent (excl. cancelled)" value={formatPrice(stats.totalSpent)} tone="green" />
      </div>

      <div className="card overflow-hidden">
        <h2 className="p-6 pb-4 font-semibold text-ink-900">Order history</h2>
        {orders.length === 0 ? (
          <EmptyState title="No orders yet" />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o._id}>
                    <td><Link to={`/admin/orders/${o._id}`} className="font-semibold text-ink-900 hover:text-accent-600">{o.orderId}</Link></td>
                    <td className="text-slate-500">{formatDate(o.createdAt, true)}</td>
                    <td>{o.products.reduce((n, p) => n + p.quantity, 0)}</td>
                    <td className="font-medium">{formatPrice(o.totalAmount)}</td>
                    <td><span className="mr-1 text-xs text-slate-500">{o.paymentMethod}</span><StatusBadge status={o.paymentStatus} /></td>
                    <td><StatusBadge status={o.orderStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
