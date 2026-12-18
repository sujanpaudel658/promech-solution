import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ShieldCheck, ShoppingBag, Trash2, Truck } from 'lucide-react';
import SmartImage from '../components/SmartImage';
import { EmptyState, PageLoader, QuantitySelector } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { FREE_DELIVERY_THRESHOLD, formatPrice } from '../utils/format';

export default function Cart() {
  useDocumentTitle('Shopping Cart');
  const { items, loading, subtotal, deliveryCharge, total, itemCount, updateQuantity, removeItem } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  if (loading) return <PageLoader label="Loading your cart..." />;

  if (!items.length) {
    return (
      <div className="container-x py-16">
        <div className="card">
          <EmptyState icon={ShoppingBag} title="Your cart is empty" message="Looks like you haven't added anything yet. Explore our catalogue to find the right gear for your devices." action={<Link to="/products" className="btn-primary">Start shopping</Link>} />
        </div>
      </div>
    );
  }

  const remainingForFree = FREE_DELIVERY_THRESHOLD - subtotal;

  const checkout = () => {
    if (!user) navigate('/login', { state: { from: { pathname: '/checkout' } } });
    else navigate('/checkout');
  };

  return (
    <div className="container-x py-10">
      <h1 className="text-3xl font-bold text-ink-900">Shopping cart</h1>
      <p className="mt-1 text-slate-500">{itemCount} item(s) in your cart</p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          {remainingForFree > 0 && (
            <div className="flex items-center gap-3 rounded-xl border border-accent-200 bg-accent-50 px-4 py-3 text-sm text-accent-700">
              <Truck size={18} /> Add <strong>{formatPrice(remainingForFree)}</strong> more to get free delivery.
            </div>
          )}
          <div className="card divide-y divide-slate-100">
            {items.map(({ product, quantity }) => (
              <div key={product._id} className="flex gap-4 p-4 sm:p-5">
                <Link to={`/products/${product.slug || product._id}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-28 sm:w-28">
                  <SmartImage src={product.images?.[0]?.url} alt={product.name} className="h-full w-full" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link to={`/products/${product.slug || product._id}`} className="line-clamp-2 font-semibold text-ink-900 hover:text-accent-600">{product.name}</Link>
                      <p className="mt-0.5 text-xs text-slate-400">SKU: {product.sku}</p>
                    </div>
                    <button onClick={() => removeItem(product._id)} className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600" aria-label={`Remove ${product.name}`}>
                      <Trash2 size={18} />
                    </button>
                  </div>
                  <div className="mt-1 flex items-baseline gap-2 text-sm">
                    <span className="font-semibold text-ink-900">{formatPrice(product.finalPrice)}</span>
                    {product.discountPrice > 0 && <span className="text-slate-400 line-through">{formatPrice(product.price)}</span>}
                    <span className="text-slate-400">each</span>
                  </div>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
                    <div className="flex items-center gap-3">
                      <QuantitySelector size="sm" value={quantity} max={product.stock} onChange={(q) => updateQuantity(product._id, q)} />
                      {quantity >= product.stock && <span className="text-xs text-amber-600">Max stock reached</span>}
                    </div>
                    <span className="font-bold text-ink-900">{formatPrice(product.finalPrice * quantity)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <Link to="/products" className="btn-ghost">
            <ArrowLeft size={16} /> Continue shopping
          </Link>
        </div>

        <aside>
          <div className="card sticky top-28 p-6">
            <h2 className="text-lg font-semibold text-ink-900">Order summary</h2>
            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd className="font-medium">{formatPrice(subtotal)}</dd></div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Delivery charge</dt>
                <dd className="font-medium">{deliveryCharge === 0 ? <span className="text-emerald-600">Free</span> : formatPrice(deliveryCharge)}</dd>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-3 text-base">
                <dt className="font-semibold text-ink-900">Total</dt>
                <dd className="font-bold text-ink-900">{formatPrice(total)}</dd>
              </div>
            </dl>
            <button onClick={checkout} className="btn-primary mt-6 w-full !py-3.5">
              Proceed to checkout <ArrowRight size={18} />
            </button>
            <p className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-500">
              <ShieldCheck size={14} className="text-emerald-600" /> Secure checkout with Khalti or COD
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
