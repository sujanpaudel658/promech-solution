import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AlertTriangle, ArrowRight, Clock, Package, Plus, ShoppingBag, Users } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import SmartImage from '../components/SmartImage';
import { PageLoader, StatCard, StatusBadge } from '../components/ui';
import useDocumentTitle from '../hooks/useDocumentTitle';
import useLiveUpdates, { DASHBOARD_EVENTS } from '../hooks/useLiveUpdates';
import { getErrorMessage } from '../services/api';
import { adminService } from '../services';
import { formatDate, formatPrice } from '../utils/format';

const compact = (n) => (n >= 100000 ? `${(n / 100000).toFixed(1)}L` : n >= 1000 ? `${(n / 1000).toFixed(0)}k` : n);

/** Nepali rupee symbol, used in place of a currency icon. */
function RupeeIcon() {
  return <span className="text-xl leading-none font-bold" aria-hidden="true">रु</span>;
}

function EmptyNote({ children }) {
  return <p className="rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">{children}</p>;
}

export default function Dashboard() {
  useDocumentTitle('Admin dashboard');
  const [data, setData] = useState(null);
  const [updatedAt, setUpdatedAt] = useState(null);

  const load = useCallback(() => {
    adminService
      .stats()
      .then((d) => {
        setData(d);
        setUpdatedAt(new Date());
      })
      .catch((err) => toast.error(getErrorMessage(err)));
  }, []);

  useEffect(load, [load]);
  // Refresh whenever products, stock, orders or customers change anywhere.
  useLiveUpdates(DASHBOARD_EVENTS, load);

  if (!data) return <PageLoader label="Loading dashboard..." />;
  const { stats } = data;
  const hasSales = data.salesAnalytics.some((d) => d.sales > 0);
  const hasRevenue = data.monthlyRevenue.some((m) => m.revenue > 0);
  const topSellers = data.topProducts.filter((p) => p.sold > 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Dashboard overview</h1>
          <p className="text-sm text-slate-500">Live figures from your store database. All amounts are in Nepali rupees (NPR).</p>
        </div>
        <div className="flex items-center gap-2 self-start rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 sm:self-auto">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          Live
          {updatedAt && <span className="font-normal text-emerald-600">· updated {updatedAt.toLocaleTimeString('en-GB')}</span>}
        </div>
      </div>

      {stats.totalProducts === 0 && (
        <div className="card flex flex-col items-start justify-between gap-4 border-accent-200 bg-accent-50 p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-semibold text-ink-900">Your store has no products yet</h2>
            <p className="mt-1 text-sm text-slate-600">Customers only see products you add. Add your first product and it appears in the store straight away.</p>
          </div>
          <Link to="/admin/products/new" className="btn-primary shrink-0"><Plus size={18} /> Add product</Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard icon={RupeeIcon} label="Total revenue (NPR)" value={formatPrice(stats.totalRevenue)} tone="green" />
        <StatCard icon={ShoppingBag} label="Total orders" value={stats.totalOrders} tone="orange" />
        <StatCard icon={Clock} label="Pending orders" value={stats.pendingOrders} tone="amber" />
        <StatCard icon={Package} label="Total products" value={stats.totalProducts} />
        <StatCard icon={Users} label="Total customers" value={stats.totalCustomers} tone="violet" />
        <StatCard icon={AlertTriangle} label="Low stock products" value={stats.lowStockProducts} tone="red" hint={`${stats.outOfStockProducts} out of stock`} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="card p-6">
          <h2 className="font-semibold text-ink-900">Sales analytics</h2>
          <p className="mb-4 text-xs text-slate-500">Daily sales in NPR over the last 14 days</p>
          <div className="relative h-72">
            {!hasSales && <p className="absolute inset-0 z-10 grid place-items-center text-sm text-slate-400">No sales in the last 14 days</p>}
            <ResponsiveContainer>
              <AreaChart data={data.salesAnalytics} margin={{ left: -10, right: 10 }}>
                <defs>
                  <linearGradient id="sales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fe7200" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#fe7200" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <YAxis tickFormatter={compact} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <Tooltip formatter={(v, n) => (n === 'sales' ? [formatPrice(v), 'Sales'] : [v, 'Orders'])} contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0' }} />
                <Area type="monotone" dataKey="sales" stroke="#fe7200" strokeWidth={2.5} fill="url(#sales)" isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card p-6">
          <h2 className="font-semibold text-ink-900">Monthly revenue</h2>
          <p className="mb-4 text-xs text-slate-500">Revenue in NPR over the last 12 months</p>
          <div className="relative h-72">
            {!hasRevenue && <p className="absolute inset-0 z-10 grid place-items-center text-sm text-slate-400">No revenue recorded yet</p>}
            <ResponsiveContainer>
              <BarChart data={data.monthlyRevenue} margin={{ left: -10, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <YAxis tickFormatter={compact} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <Tooltip formatter={(v) => [formatPrice(v), 'Revenue']} cursor={{ fill: '#f1f5f9' }} contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0' }} />
                <Bar dataKey="revenue" fill="#141416" radius={[6, 6, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between p-6 pb-4">
            <h2 className="font-semibold text-ink-900">Recent orders</h2>
            <Link to="/admin/orders" className="flex items-center gap-1 text-sm font-medium text-accent-600 hover:underline">View all <ArrowRight size={14} /></Link>
          </div>
          {data.recentOrders.length === 0 ? (
            <div className="px-6 pb-6"><EmptyNote>No orders yet. New orders appear here the moment a customer places one.</EmptyNote></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th></tr></thead>
                <tbody>
                  {data.recentOrders.map((o) => (
                    <tr key={o._id}>
                      <td><Link to={`/admin/orders/${o._id}`} className="font-semibold text-ink-900 hover:text-accent-600">{o.orderId}</Link></td>
                      <td className="text-slate-600">{o.user?.name || o.shippingAddress.fullName}</td>
                      <td className="text-slate-500">{formatDate(o.createdAt)}</td>
                      <td className="font-medium">{formatPrice(o.totalAmount)}</td>
                      <td><StatusBadge status={o.orderStatus} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="card p-6">
            <h2 className="mb-4 font-semibold text-ink-900">Top-selling products</h2>
            {topSellers.length === 0 && <EmptyNote>No sales yet. Your best sellers will be listed here.</EmptyNote>}
            <ul className="space-y-4">
              {topSellers.map((p, i) => (
                <li key={p._id} className="flex items-center gap-3">
                  <span className="w-4 text-sm font-bold text-slate-400">{i + 1}</span>
                  <SmartImage src={p.images[0]?.url} alt={p.name} className="h-11 w-11 rounded-lg" iconSize={14} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink-900">{p.name}</p>
                    <p className="text-xs text-slate-500">{formatPrice(p.finalPrice)} · {p.stock} in stock</p>
                  </div>
                  <span className="badge bg-accent-50 text-accent-700">{p.sold} sold</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="card p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold text-ink-900">Recent customers</h2>
              <Link to="/admin/customers" className="text-sm font-medium text-accent-600 hover:underline">View all</Link>
            </div>
            {data.recentCustomers.length === 0 && <EmptyNote>No customers have registered yet.</EmptyNote>}
            <ul className="space-y-3">
              {data.recentCustomers.map((c) => (
                <li key={c._id}>
                  <Link to={`/admin/customers/${c._id}`} className="flex items-center gap-3 rounded-lg p-1 hover:bg-slate-50">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-ink-100 text-sm font-semibold text-ink-800">{c.name[0]}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink-900">{c.name}</p>
                      <p className="truncate text-xs text-slate-500">{c.email}</p>
                    </div>
                    <span className="text-xs text-slate-400">{formatDate(c.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
