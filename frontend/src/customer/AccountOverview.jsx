import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Mail, MapPin, Package, Phone, Truck } from 'lucide-react';
import { EmptyState, PageLoader, StatCard, StatusBadge } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { orderService } from '../services';
import { formatDate, formatPrice } from '../utils/format';

export default function AccountOverview() {
  useDocumentTitle('My account');
  const { user } = useAuth();
  const [data, setData] = useState(null);

  useEffect(() => {
    Promise.all([
      orderService.mine({ limit: 5 }),
      orderService.mine({ limit: 1, status: 'Pending' }),
      orderService.mine({ limit: 1, status: 'Shipped' }),
    ])
      .then(([recent, pending, shipped]) => setData({ recent, pending: pending.total, shipped: shipped.total }))
      .catch(() => setData({ recent: { orders: [], total: 0 }, pending: 0, shipped: 0 }));
  }, []);

  if (!data) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Hello, {user.name.split(' ')[0]} 👋</h1>
        <p className="text-slate-500">Here&apos;s an overview of your account.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Package} label="Total orders" value={data.recent.total} />
        <StatCard icon={Clock} label="Pending" value={data.pending} tone="amber" />
        <StatCard icon={Truck} label="On the way" value={data.shipped} tone="violet" />
      </div>

      <div className="card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold text-ink-900">Profile information</h2>
          <Link to="/account/profile" className="text-sm font-medium text-accent-600 hover:underline">Edit</Link>
        </div>
        <div className="grid gap-4 text-sm sm:grid-cols-3">
          <p className="flex items-center gap-2 text-slate-600"><Mail size={16} className="text-slate-400" /> {user.email}</p>
          <p className="flex items-center gap-2 text-slate-600"><Phone size={16} className="text-slate-400" /> {user.phone || 'Not provided'}</p>
          <p className="flex items-center gap-2 text-slate-600"><MapPin size={16} className="text-slate-400" /> {[user.address?.street, user.address?.city].filter(Boolean).join(', ') || 'No address saved'}</p>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between p-6 pb-4">
          <h2 className="font-semibold text-ink-900">Recent orders</h2>
          <Link to="/account/orders" className="flex items-center gap-1 text-sm font-medium text-accent-600 hover:underline">View all <ArrowRight size={14} /></Link>
        </div>
        {data.recent.orders.length === 0 ? (
          <EmptyState title="No orders yet" message="When you place an order it will appear here." action={<Link to="/products" className="btn-primary">Start shopping</Link>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead><tr><th>Order</th><th>Date</th><th>Total</th><th>Status</th><th /></tr></thead>
              <tbody>
                {data.recent.orders.map((o) => (
                  <tr key={o._id}>
                    <td className="font-semibold text-ink-900">{o.orderId}</td>
                    <td className="text-slate-500">{formatDate(o.createdAt)}</td>
                    <td>{formatPrice(o.totalAmount)}</td>
                    <td><StatusBadge status={o.orderStatus} /></td>
                    <td className="text-right"><Link to={`/account/orders/${o._id}`} className="text-sm font-medium text-accent-600 hover:underline">View</Link></td>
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
