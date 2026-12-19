import SmartImage from './SmartImage';
import { StatusBadge } from './ui';
import { formatDate, formatPrice } from '../utils/format';

export function OrderItems({ order }) {
  return (
    <ul className="divide-y divide-slate-100">
      {order.products.map((item) => (
        <li key={String(item.product)} className="flex items-center gap-4 py-3">
          <SmartImage src={item.image} alt={item.name} className="h-14 w-14 shrink-0 rounded-lg" iconSize={16} />
          <div className="min-w-0 flex-1">
            <p className="line-clamp-1 text-sm font-medium text-ink-900">{item.name}</p>
            <p className="text-xs text-slate-500">{item.sku && `SKU ${item.sku} · `}{item.quantity} × {formatPrice(item.price)}</p>
          </div>
          <p className="text-sm font-semibold">{formatPrice(item.price * item.quantity)}</p>
        </li>
      ))}
    </ul>
  );
}

export function OrderTotals({ order }) {
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
      {order.discount > 0 && <div className="flex justify-between"><dt className="text-slate-500">Discount{order.couponCode ? ` (${order.couponCode})` : ''}</dt><dd>-{formatPrice(order.discount)}</dd></div>}
      <div className="flex justify-between"><dt className="text-slate-500">Delivery</dt><dd>{order.deliveryCharge ? formatPrice(order.deliveryCharge) : 'Free'}</dd></div>
      <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-ink-900"><dt>Total</dt><dd>{formatPrice(order.totalAmount)}</dd></div>
    </dl>
  );
}

const FLOW = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

export function OrderTracker({ order }) {
  if (order.orderStatus === 'Cancelled') {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        This order was cancelled{order.cancelledAt ? ` on ${formatDate(order.cancelledAt, true)}` : ''}.
      </div>
    );
  }
  const current = FLOW.indexOf(order.orderStatus);
  const reachedAt = (status) => order.statusHistory?.findLast?.((h) => h.status === status)?.changedAt;
  return (
    <ol className="grid grid-cols-5 gap-1">
      {FLOW.map((s, i) => {
        const done = i <= current;
        return (
          <li key={s} className="relative flex flex-col items-center text-center">
            {i > 0 && <span className={`absolute top-4 right-1/2 -z-0 h-0.5 w-full ${i <= current ? 'bg-accent-500' : 'bg-slate-200'}`} />}
            <span className={`relative z-10 grid h-8 w-8 place-items-center rounded-full text-xs font-bold ring-4 ring-white ${done ? 'bg-accent-500 text-white' : 'bg-slate-200 text-slate-500'}`}>{i + 1}</span>
            <span className={`mt-2 text-[11px] font-semibold sm:text-xs ${done ? 'text-ink-900' : 'text-slate-400'}`}>{s}</span>
            {reachedAt(s) && <span className="hidden text-[10px] text-slate-400 sm:block">{formatDate(reachedAt(s))}</span>}
          </li>
        );
      })}
    </ol>
  );
}

export function OrderMeta({ order }) {
  return (
    <div className="grid gap-4 text-sm sm:grid-cols-2">
      <div>
        <p className="text-slate-500">Order date</p>
        <p className="font-medium text-ink-900">{formatDate(order.createdAt, true)}</p>
      </div>
      <div>
        <p className="text-slate-500">Payment</p>
        <p className="flex items-center gap-2 font-medium text-ink-900">
          {order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Khalti'} <StatusBadge status={order.paymentStatus} />
        </p>
      </div>
      <div className="sm:col-span-2">
        <p className="text-slate-500">Delivery to</p>
        <p className="font-medium text-ink-900">{order.shippingAddress.fullName} · {order.shippingAddress.phone}</p>
        <p className="text-slate-600">{[order.shippingAddress.address, order.shippingAddress.city, order.shippingAddress.district, order.shippingAddress.province].filter(Boolean).join(', ')}</p>
        <p className="text-slate-600">{order.shippingAddress.email}</p>
        {order.shippingAddress.notes && <p className="mt-1 text-xs text-slate-500 italic">Note: {order.shippingAddress.notes}</p>}
      </div>
    </div>
  );
}
