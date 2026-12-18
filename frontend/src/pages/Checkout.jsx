import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Banknote, Lock, ShieldCheck, Wallet } from 'lucide-react';
import SmartImage from '../components/SmartImage';
import { EmptyState, FormField, PageLoader, Spinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { getErrorMessage } from '../services/api';
import { orderService, paymentService, productService } from '../services';
import { calcDelivery, formatPrice } from '../utils/format';

const validate = (f) => {
  const e = {};
  if (f.fullName.trim().length < 2) e.fullName = 'Please enter your full name';
  if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Please enter a valid email';
  if (!/^\+?[0-9\s-]{7,20}$/.test(f.phone.trim())) e.phone = 'Please enter a valid phone number';
  if (f.address.trim().length < 5) e.address = 'Please enter your delivery address';
  if (f.city.trim().length < 2) e.city = 'Please enter your city';
  return e;
};

function PaymentOption({ value, selected, onSelect, icon: Icon, title, text, disabled }) {
  const active = selected === value;
  return (
    <label className={`flex cursor-pointer items-start gap-4 rounded-xl border-2 p-4 transition ${active ? 'border-accent-500 bg-accent-50/50' : 'border-slate-200 hover:border-slate-300'} ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}>
      <input type="radio" name="payment" value={value} checked={active} onChange={() => onSelect(value)} disabled={disabled} className="mt-1 accent-accent-500" />
      <Icon size={24} className={value === 'KHALTI' ? 'text-[#5c2d91]' : 'text-emerald-600'} />
      <div>
        <p className="font-semibold text-ink-900">{title}</p>
        <p className="text-xs text-slate-500">{disabled ? 'Currently unavailable' : text}</p>
      </div>
    </label>
  );
}

export default function Checkout() {
  useDocumentTitle('Checkout');
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const buyNowId = params.get('buyNow');
  const buyNowQty = Math.max(1, Number(params.get('qty')) || 1);
  const { user } = useAuth();
  const cart = useCart();

  const [buyNowItem, setBuyNowItem] = useState(null);
  const [loadingBuyNow, setLoadingBuyNow] = useState(Boolean(buyNowId));
  const [methods, setMethods] = useState({ COD: true, KHALTI: false });
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({
    fullName: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    address: user?.address?.street || '',
    city: user?.address?.city || '',
    notes: '',
  });

  useEffect(() => {
    paymentService.config().then((r) => setMethods(r.methods)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!buyNowId) return;
    productService
      .get(buyNowId)
      .then((r) => setBuyNowItem({ product: r.product, quantity: Math.min(buyNowQty, r.product.stock) }))
      .catch(() => toast.error('Product not available'))
      .finally(() => setLoadingBuyNow(false));
  }, [buyNowId, buyNowQty]);

  const items = useMemo(() => (buyNowId ? (buyNowItem && buyNowItem.quantity > 0 ? [buyNowItem] : []) : cart.items), [buyNowId, buyNowItem, cart.items]);
  const subtotal = items.reduce((s, i) => s + i.product.finalPrice * i.quantity, 0);
  const deliveryCharge = calcDelivery(subtotal);
  const total = subtotal + deliveryCharge;

  if (loadingBuyNow || (!buyNowId && cart.loading)) return <PageLoader />;
  if (!items.length) {
    return (
      <div className="container-x py-16">
        <div className="card">
          <EmptyState title="Nothing to check out" message="Your cart is empty or the selected product is out of stock." action={<Link to="/products" className="btn-primary">Browse products</Link>} />
        </div>
      </div>
    );
  }

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const placeOrder = async (e) => {
    e.preventDefault();
    const v = validate(form);
    setErrors(v);
    if (Object.keys(v).length) return toast.error('Please fix the highlighted fields');

    setSubmitting(true);
    try {
      const payload = {
        paymentMethod,
        shippingAddress: form,
        ...(buyNowId
          ? { items: items.map((i) => ({ product: i.product._id, quantity: i.quantity })) }
          : { fromCart: true }),
      };
      const res = await orderService.create(payload);
      if (res.paymentUrl) {
        toast.loading('Redirecting to Khalti...');
        window.location.assign(res.paymentUrl);
        return;
      }
      await cart.refresh();
      toast.success('Order placed successfully!');
      navigate(`/order-success/${res.order._id}`, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
      if (!buyNowId) cart.refresh();
      setSubmitting(false);
    }
  };

  return (
    <div className="container-x py-10">
      <h1 className="text-3xl font-bold text-ink-900">Checkout</h1>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500"><Lock size={14} /> Secure checkout</p>

      <form onSubmit={placeOrder} className="mt-8 grid gap-8 lg:grid-cols-[1fr_400px]" noValidate>
        <div className="space-y-6">
          <section className="card p-6">
            <h2 className="mb-5 text-lg font-semibold text-ink-900">Delivery information</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Full name *" error={errors.fullName}>
                <input className="input" value={form.fullName} onChange={set('fullName')} autoComplete="name" />
              </FormField>
              <FormField label="Email address *" error={errors.email}>
                <input type="email" className="input" value={form.email} onChange={set('email')} autoComplete="email" />
              </FormField>
              <FormField label="Phone number *" error={errors.phone}>
                <input className="input" value={form.phone} onChange={set('phone')} placeholder="98XXXXXXXX" autoComplete="tel" />
              </FormField>
              <FormField label="City *" error={errors.city}>
                <input className="input" value={form.city} onChange={set('city')} autoComplete="address-level2" />
              </FormField>
              <div className="sm:col-span-2">
                <FormField label="Delivery address *" error={errors.address}>
                  <input className="input" value={form.address} onChange={set('address')} placeholder="Street, tole, ward no., landmark" autoComplete="street-address" />
                </FormField>
              </div>
              <div className="sm:col-span-2">
                <FormField label="Additional order instructions">
                  <textarea className="input min-h-24" value={form.notes} onChange={set('notes')} maxLength={500} placeholder="E.g. call before delivery, preferred delivery time..." />
                </FormField>
              </div>
            </div>
          </section>

          <section className="card p-6">
            <h2 className="mb-5 text-lg font-semibold text-ink-900">Payment method</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <PaymentOption value="COD" selected={paymentMethod} onSelect={setPaymentMethod} icon={Banknote} title="Cash on Delivery" text="Pay with cash when your order arrives." />
              <PaymentOption value="KHALTI" selected={paymentMethod} onSelect={setPaymentMethod} icon={Wallet} title="Khalti" text="Pay securely with your Khalti wallet." disabled={!methods.KHALTI} />
            </div>
          </section>
        </div>

        <aside>
          <div className="card sticky top-28 p-6">
            <h2 className="text-lg font-semibold text-ink-900">Order summary</h2>
            <ul className="mt-5 max-h-72 space-y-4 overflow-y-auto pr-1 scrollbar-thin">
              {items.map(({ product, quantity }) => (
                <li key={product._id} className="flex gap-3">
                  <div className="relative h-16 w-16 shrink-0">
                    <SmartImage src={product.images?.[0]?.url} alt={product.name} className="h-full w-full rounded-lg" iconSize={16} />
                    <span className="absolute -top-2 -right-2 grid h-5 min-w-5 place-items-center rounded-full bg-ink-900 px-1 text-[10px] font-bold text-white">{quantity}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-medium text-ink-900">{product.name}</p>
                    <p className="text-xs text-slate-500">{quantity} × {formatPrice(product.finalPrice)}</p>
                  </div>
                  <p className="text-sm font-semibold">{formatPrice(product.finalPrice * quantity)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-5 space-y-3 border-t border-slate-200 pt-5 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Delivery</dt><dd>{deliveryCharge === 0 ? <span className="text-emerald-600">Free</span> : formatPrice(deliveryCharge)}</dd></div>
              <div className="flex justify-between border-t border-slate-200 pt-3 text-base"><dt className="font-semibold text-ink-900">Total payment</dt><dd className="font-bold text-ink-900">{formatPrice(total)}</dd></div>
            </dl>
            <button type="submit" disabled={submitting} className="btn-primary mt-6 w-full !py-3.5">
              {submitting && <Spinner size={18} />}
              {paymentMethod === 'KHALTI' ? `Pay ${formatPrice(total)} with Khalti` : `Place order · ${formatPrice(total)}`}
            </button>
            <p className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-500">
              <ShieldCheck size={14} className="text-emerald-600" /> Prices and stock are verified at checkout
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
