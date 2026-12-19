import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, ChevronRight, Heart, RotateCcw, ShieldCheck, ShoppingCart, Truck, XCircle, Zap } from 'lucide-react';
import ProductReviews from '../components/ProductReviews';
import ProductCard from '../components/ProductCard';
import SmartImage from '../components/SmartImage';
import { EmptyState, PageLoader, QuantitySelector, SectionHeading, Spinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import useDocumentTitle from '../hooks/useDocumentTitle';
import useLiveUpdates, { CATALOG_EVENTS } from '../hooks/useLiveUpdates';
import { productService, wishlistService } from '../services';
import { getErrorMessage } from '../services/api';
import toast from 'react-hot-toast';
import { formatPrice, stockInfo } from '../utils/format';

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addItem, items } = useCart();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState('');
  const [tab, setTab] = useState('description');

  useDocumentTitle(product?.name);

  useEffect(() => {
    setLoading(true);
    setNotFound(false);
    setActiveImage(0);
    setQty(1);
    productService
      .get(id)
      .then((r) => {
        setProduct(r.product);
        setRelated(r.related);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [id]);

  // Keep price and stock current if the admin edits this product or someone buys it.
  useLiveUpdates(CATALOG_EVENTS, () => {
    productService
      .get(id)
      .then((r) => {
        setProduct(r.product);
        setRelated(r.related);
        setNotFound(false);
      })
      .catch((err) => err?.response?.status === 404 && setNotFound(true));
  });

  if (loading) return <PageLoader />;
  if (notFound || !product) {
    return (
      <div className="container-x py-16">
        <EmptyState title="Product not found" message="This product may have been removed or is no longer available." action={<Link to="/products" className="btn-primary">Browse products</Link>} />
      </div>
    );
  }

  const inCart = items.find((i) => i.product._id === product._id)?.quantity || 0;
  const maxQty = Math.max(0, product.stock - inCart);
  const outOfStock = product.stock === 0;
  const stock = stockInfo(product);

  const handleAdd = async () => {
    setBusy('cart');
    await addItem(product, qty);
    setBusy('');
    setQty(1);
  };

  const handleBuyNow = () => {
    if (!user) return navigate('/login', { state: { from: { pathname: '/checkout', search: `?buyNow=${product._id}&qty=${qty}` } } });
    navigate(`/checkout?buyNow=${product._id}&qty=${qty}`);
  };

  return (
    <div className="container-x py-8">
      <nav className="mb-6 flex flex-wrap items-center gap-1 text-sm text-slate-500">
        <Link to="/" className="hover:text-accent-600">Home</Link>
        <ChevronRight size={14} />
        <Link to="/products" className="hover:text-accent-600">Shop</Link>
        {product.category && (
          <>
            <ChevronRight size={14} />
            <Link to={`/products?category=${product.category._id}`} className="hover:text-accent-600">{product.category.name}</Link>
          </>
        )}
        <ChevronRight size={14} />
        <span className="line-clamp-1 text-ink-900">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <div className="card relative aspect-square overflow-hidden">
            <SmartImage src={product.images[activeImage]?.url} alt={product.name} className="h-full w-full animate-fade-in" iconSize={56} />
            {product.discountPercent > 0 && <span className="badge absolute top-4 left-4 bg-accent-500 px-3 py-1 text-sm text-white">-{product.discountPercent}% OFF</span>}
          </div>
          {product.images.length > 1 && (
            <div className="mt-4 grid grid-cols-5 gap-3">
              {product.images.map((img, i) => (
                <button key={img.url} onClick={() => setActiveImage(i)} className={`aspect-square overflow-hidden rounded-xl border-2 transition ${i === activeImage ? 'border-accent-500' : 'border-transparent opacity-70 hover:opacity-100'}`}>
                  <SmartImage src={img.url} alt={`${product.name} ${i + 1}`} className="h-full w-full" iconSize={18} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          {product.brand && <p className="text-sm font-semibold tracking-wider text-accent-600 uppercase">{product.brand}</p>}
          <h1 className="mt-2 text-3xl font-bold text-ink-900">{product.name}</h1>
          <p className="mt-2 text-sm text-slate-500">SKU: <span className="font-medium text-slate-700">{product.sku}</span></p>

          <div className="mt-5 flex flex-wrap items-baseline gap-3">
            <span className="font-display text-3xl font-bold text-ink-900">{formatPrice(product.finalPrice)}</span>
            {product.discountPrice > 0 && (
              <>
                <span className="text-lg text-slate-400 line-through">{formatPrice(product.price)}</span>
                <span className="badge bg-emerald-100 text-emerald-700">You save {formatPrice(product.price - product.discountPrice)}</span>
              </>
            )}
          </div>

          <div className={`mt-4 inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold ${stock.tone}`}>
            {outOfStock ? <XCircle size={16} /> : <CheckCircle2 size={16} />}
            {outOfStock ? 'Out of stock' : `${stock.label} · ${product.stock} available`}
          </div>

          {product.shortDescription && <p className="mt-5 leading-relaxed text-slate-600">{product.shortDescription}</p>}

          {!outOfStock && user?.role !== 'admin' && (
            <div className="mt-8 space-y-4">
              <div className="flex items-center gap-4">
                <span className="text-sm font-medium text-slate-700">Quantity</span>
                <QuantitySelector value={qty} onChange={setQty} max={Math.max(1, maxQty)} disabled={maxQty === 0} />
                {inCart > 0 && <span className="text-xs text-slate-500">{inCart} already in cart</span>}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <button onClick={handleAdd} disabled={busy || maxQty === 0} className="btn-ink !py-3.5">
                  {busy === 'cart' ? <Spinner size={18} /> : <ShoppingCart size={18} />} Add to Cart
                </button>
                <button onClick={handleBuyNow} disabled={qty > product.stock} className="btn-primary !py-3.5">
                  <Zap size={18} /> Buy Now
                </button>
              </div>
              <button
                type="button"
                className="btn-outline w-full"
                onClick={async () => {
                  if (!user) return navigate('/login', { state: { from: { pathname: `/products/${product.slug || product._id}` } } });
                  try {
                    const res = await wishlistService.add(product._id);
                    toast.success(res.message);
                  } catch (err) {
                    toast.error(getErrorMessage(err));
                  }
                }}
              >
                <Heart size={18} /> Save to wishlist
              </button>
              {maxQty === 0 && <p className="text-sm text-amber-700">You already have all available stock in your cart.</p>}
            </div>
          )}

          <div className="mt-8 grid gap-3 rounded-2xl bg-slate-100/70 p-5 sm:grid-cols-3">
            {[[Truck, 'Free delivery', 'Over Rs. 5,000'], [ShieldCheck, 'Genuine product', 'Brand warranty'], [RotateCcw, 'Easy returns', 'Within 7 days']].map(([Icon, t, s]) => (
              <div key={t} className="flex items-center gap-3">
                <Icon size={22} className="shrink-0 text-accent-500" />
                <div>
                  <p className="text-sm font-semibold text-ink-900">{t}</p>
                  <p className="text-xs text-slate-500">{s}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card mt-12 overflow-hidden">
        <div className="flex border-b border-slate-200">
          {['description', 'specifications', 'reviews'].map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`border-b-2 px-6 py-4 text-sm font-semibold capitalize transition ${tab === t ? 'border-accent-500 text-ink-900' : 'border-transparent text-slate-500 hover:text-ink-900'}`}>
              {t}
            </button>
          ))}
        </div>
        <div className="p-6 sm:p-8">
          {tab === 'reviews' ? (
            <ProductReviews productId={product._id} />
          ) : tab === 'description' ? (
            <p className="leading-relaxed whitespace-pre-line text-slate-600">{product.description}</p>
          ) : product.specifications.length ? (
            <table className="w-full max-w-2xl text-sm">
              <tbody>
                {product.specifications.map((s) => (
                  <tr key={s.key} className="border-b border-slate-100 last:border-0">
                    <th className="w-1/3 py-3 pr-4 text-left font-medium text-slate-500">{s.key}</th>
                    <td className="py-3 text-ink-900">{s.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-slate-500">No specifications listed for this product.</p>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <SectionHeading title="Related products" />
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {related.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}
