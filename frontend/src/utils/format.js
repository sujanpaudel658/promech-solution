export const FREE_DELIVERY_THRESHOLD = 5000;
export const DELIVERY_CHARGE = 150;

export const calcDelivery = (subtotal) => (subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_CHARGE);

export const formatPrice = (value) =>
  `Rs. ${Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

export const formatDate = (value, withTime = false) =>
  value
    ? new Date(value).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
      })
    : '';

export const ORDER_STATUSES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

export const STATUS_STYLES = {
  Pending: 'bg-amber-100 text-amber-800',
  Confirmed: 'bg-sky-100 text-sky-800',
  Processing: 'bg-indigo-100 text-indigo-800',
  Shipped: 'bg-violet-100 text-violet-800',
  Delivered: 'bg-emerald-100 text-emerald-800',
  Cancelled: 'bg-red-100 text-red-700',
  Paid: 'bg-emerald-100 text-emerald-800',
  Failed: 'bg-red-100 text-red-700',
  Refunded: 'bg-slate-200 text-slate-700',
  Requested: 'bg-amber-100 text-amber-800',
  Approved: 'bg-sky-100 text-sky-800',
  Rejected: 'bg-red-100 text-red-700',
  pending: 'bg-amber-100 text-amber-800',
  approved: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-red-100 text-red-700',
  new: 'bg-amber-100 text-amber-800',
  read: 'bg-slate-100 text-slate-700',
};

export const productImage = (product) => product?.images?.[0]?.url || '';

export const stockInfo = (product) => {
  if (!product) return { label: '', tone: '' };
  if (product.stock === 0) return { label: 'Out of stock', tone: 'text-red-600 bg-red-50' };
  if (product.stock <= (product.lowStockThreshold ?? 5)) return { label: `Only ${product.stock} left`, tone: 'text-amber-700 bg-amber-50' };
  return { label: 'In stock', tone: 'text-emerald-700 bg-emerald-50' };
};
