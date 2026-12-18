import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowRight,
  BadgeCheck,
  Cctv,
  Headphones,
  PackageOpen,
  RotateCcw,
  ShieldCheck,
  Tag,
  Truck,
} from 'lucide-react';
import ProductCard, { ProductCardSkeleton } from '../components/ProductCard';
import { SearchBox } from '../components/Navbar';
import SmartImage from '../components/SmartImage';
import { SectionHeading, Spinner } from '../components/ui';
import useDocumentTitle from '../hooks/useDocumentTitle';
import useLiveUpdates, { CATALOG_EVENTS } from '../hooks/useLiveUpdates';
import { getErrorMessage } from '../services/api';
import { categoryService, newsletterService, productService } from '../services';

function ProductRow({ products, loading, count = 4 }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
      {loading
        ? Array.from({ length: count }).map((_, i) => <ProductCardSkeleton key={i} />)
        : products.map((p) => <ProductCard key={p._id} product={p} />)}
    </div>
  );
}

const FEATURES = [
  { icon: BadgeCheck, title: 'Genuine products', text: 'Sourced directly from authorised brands and distributors.' },
  { icon: Truck, title: 'Fast nationwide delivery', text: 'Quick dispatch and free delivery on orders over Rs. 5,000.' },
  { icon: ShieldCheck, title: 'Secure payments', text: 'Pay safely with Khalti or choose Cash on Delivery.' },
  { icon: Headphones, title: 'Expert support', text: 'Friendly experts to help with CCTV setup and choosing the right gear.' },
];
export default function Home() {
  useDocumentTitle('');
  const [featured, setFeatured] = useState([]);
  const [latest, setLatest] = useState([]);
  const [popular, setPopular] = useState([]);
  const [offers, setOffers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  const load = useCallback((silent = false) => {
    Promise.all([
      productService.list({ featured: true, limit: 4, sort: 'popular' }),
      productService.list({ sort: 'newest', limit: 4 }),
      productService.list({ sort: 'popular', limit: 4 }),
      productService.list({ onSale: true, limit: 4, sort: 'popular' }),
      categoryService.list(),
    ])
      .then(([f, l, p, o, c]) => {
        setFeatured(f.products);
        setLatest(l.products);
        setPopular(p.products);
        setOffers(o.products);
        // Only categories that currently contain products are shown to customers.
        setCategories(c.categories.filter((cat) => cat.productCount > 0));
      })
      .catch((err) => !silent && toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  // Everything on this page comes from the live catalogue the admin manages.
  useLiveUpdates(CATALOG_EVENTS, () => load(true));

  const subscribe = async (e) => {
    e.preventDefault();
    setSubscribing(true);
    try {
      const res = await newsletterService.subscribe(email);
      toast.success(res.message);
      setEmail('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubscribing(false);
    }
  };

  const heroProducts = [...featured, ...popular, ...latest]
    .filter((p, i, all) => all.findIndex((x) => x._id === p._id) === i)
    .slice(0, 4);
  const heroProduct = heroProducts[0];
  const isEmpty = !loading && latest.length === 0;
  const maxDiscount = Math.max(0, ...offers.map((p) => p.discountPercent || 0));

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-ink-900 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(254,114,0,0.18),transparent_40%),radial-gradient(circle_at_80%_70%,rgba(254,114,0,0.12),transparent_45%)]" />
        <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] [background-size:48px_48px]" />
        <div className="container-x relative grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-semibold tracking-wider text-accent-300 uppercase">
              <Cctv size={14} /> Security cameras & tech accessories
            </span>
            <h1 className="mt-6 text-4xl leading-tight font-extrabold sm:text-5xl lg:text-6xl">
              Find the Right Products for <span className="text-accent-400">Your Needs</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-ink-200">Discover quality products at competitive prices with ProMech Solutions.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/products" className="btn-primary !px-7 !py-3.5 text-base">
                Shop Now <ArrowRight size={18} />
              </Link>
              <a href="#categories" className="btn !border !border-white/25 !px-7 !py-3.5 text-base text-white hover:bg-white/10">
                Explore Products
              </a>
            </div>
            <SearchBox className="mt-8 max-w-lg [&_input]:border-white/10 [&_input]:bg-white/95" />
            <div className="mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-white/10 pt-6">
              {[['Sales', 'Genuine products'], ['Service', 'Setup & support'], ['Repair', 'After-sales care']].map(([n, l]) => (
                <div key={n}>
                  <p className="font-display text-2xl font-bold text-white">{n}</p>
                  <p className="text-xs text-ink-300">{l}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative hidden lg:block">
            <div className="absolute -inset-6 rounded-[2.5rem] bg-gradient-to-tr from-accent-500/30 to-ink-500/20 blur-2xl" />
            {isEmpty && (
              <div className="relative rounded-3xl border border-white/10 bg-white/5 p-12 text-center backdrop-blur">
                <img src="/logo-mark-light.png" alt="" className="mx-auto h-36 w-auto animate-float" />
                <p className="mt-8 font-display text-2xl font-bold">Smart Tech, Gadgets &amp; Security Hub</p>
                <p className="mt-2 text-sm tracking-[0.3em] text-accent-400 uppercase">Secure your space</p>
              </div>
            )}
            <div className="relative grid grid-cols-2 gap-4">
              {heroProducts.map((p, i) => (
                <Link
                  key={p._id}
                  to={`/products/${p.slug}`}
                  className={`group overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-3 backdrop-blur transition hover:bg-white/10 ${i % 2 ? 'translate-y-8' : ''} ${i === 0 ? 'animate-float' : ''}`}
                >
                  <SmartImage src={p.images[0]?.url} alt={p.name} className="aspect-square w-full rounded-xl" />
                  <p className="mt-3 line-clamp-1 text-sm font-semibold">{p.name}</p>
                  <p className="text-sm font-bold text-accent-400">Rs. {p.finalPrice.toLocaleString('en-IN')}</p>
                </Link>
              ))}
            </div>
            {heroProduct?.discountPercent > 0 && (
              <div className="absolute -top-5 -right-5 rounded-2xl bg-white p-4 text-ink-900 shadow-2xl">
                <p className="text-xs text-slate-500">Today&apos;s deal</p>
                <p className="font-display text-2xl font-bold text-accent-500">-{heroProduct.discountPercent}%</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Feature strip */}
      <section className="relative z-10 -mt-px border-b border-slate-200 bg-white">
        <div className="container-x grid grid-cols-2 gap-6 py-8 lg:grid-cols-4">
          {[
            [Truck, 'Free delivery', 'Orders over Rs. 5,000'],
            [ShieldCheck, 'Secure checkout', 'Khalti & COD'],
            [RotateCcw, 'Easy returns', '7-day return policy'],
            [Headphones, 'Dedicated support', 'Sun - Fri, 9am - 6pm'],
          ].map(([Icon, t, s]) => (
            <div key={t} className="flex items-center gap-3">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent-50 text-accent-600"><Icon size={20} /></div>
              <div>
                <p className="text-sm font-semibold text-ink-900">{t}</p>
                <p className="text-xs text-slate-500">{s}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div id="categories" className="scroll-mt-24">
        {/* Shown until the admin adds the first product */}
        {isEmpty && (
          <section className="container-x py-16">
            <div className="card mx-auto flex max-w-2xl flex-col items-center px-6 py-14 text-center">
              <div className="grid h-16 w-16 place-items-center rounded-2xl bg-accent-50 text-accent-600"><PackageOpen size={30} /></div>
              <h2 className="mt-5 text-2xl font-bold text-ink-900">Our online catalogue is being stocked</h2>
              <p className="mt-2 max-w-md text-slate-500">New products are added here as soon as they are available. Call us or visit the store in the meantime and we will help you find what you need.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <a href="tel:+9779813959085" className="btn-primary">Call +977 9813959085</a>
                <Link to="/contact" className="btn-outline">Contact us</Link>
              </div>
            </div>
          </section>
        )}

        {/* Categories */}
        {categories.length > 0 && (
          <section className="container-x py-16">
            <SectionHeading eyebrow="Browse" title="Shop by category" subtitle="Cameras, audio, keyboards and accessories for every device you own." />
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {categories.map((c) => (
                <Link key={c._id} to={`/products?category=${c._id}`} className="group card overflow-hidden text-center transition hover:-translate-y-1 hover:shadow-lg">
                  <div className="aspect-[4/3] overflow-hidden">
                    <SmartImage src={c.image} alt={c.name} className="h-full w-full transition duration-500 group-hover:scale-110" />
                  </div>
                  <div className="p-3">
                    <p className="text-sm font-semibold text-ink-900 group-hover:text-accent-600">{c.name}</p>
                    <p className="text-xs text-slate-400">{c.productCount} {c.productCount === 1 ? 'product' : 'products'}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Featured */}
      {(loading || featured.length > 0) && (
        <section className={`container-x pb-16 ${loading ? 'pt-16' : ''}`}>
          <SectionHeading
            eyebrow="Hand-picked"
            title="Featured products"
            action={<Link to="/products?featured=true" className="btn-outline">View all <ArrowRight size={16} /></Link>}
          />
          <ProductRow products={featured} loading={loading} />
        </section>
      )}

      {/* Offers: only when the admin has put products on sale */}
      {offers.length > 0 && (
        <>
          <section className="container-x pb-16">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-accent-500 to-accent-600 p-8 text-white sm:p-12">
              <div className="absolute -top-16 -right-16 h-64 w-64 rounded-full bg-white/10" />
              <div className="absolute right-24 -bottom-20 h-48 w-48 rounded-full bg-white/10" />
              <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                <div>
                  <p className="flex items-center gap-2 text-sm font-semibold tracking-wider uppercase"><Tag size={16} /> Special offers</p>
                  <h3 className="mt-2 text-3xl font-extrabold sm:text-4xl">
                    {maxDiscount > 0 ? `Save up to ${maxDiscount}% on selected products` : 'Special prices on selected products'}
                  </h3>
                  <p className="mt-2 max-w-lg text-accent-50">Discounted prices are available while stocks last.</p>
                </div>
                <Link to="/products?onSale=true" className="btn bg-white !px-7 !py-3.5 text-accent-600 hover:bg-ink-900 hover:text-white">
                  Grab the deals <ArrowRight size={18} />
                </Link>
              </div>
            </div>
          </section>
          <section className="container-x pb-16">
            <SectionHeading eyebrow="Limited time" title="Special offers & discounts" action={<Link to="/products?onSale=true" className="btn-outline">All offers <ArrowRight size={16} /></Link>} />
            <ProductRow products={offers} loading={loading} />
          </section>
        </>
      )}

      {latest.length > 0 && (
        <section className="bg-white py-16">
          <div className="container-x">
            <SectionHeading eyebrow="Just arrived" title="Latest products" action={<Link to="/products?sort=newest" className="btn-outline">View all <ArrowRight size={16} /></Link>} />
            <ProductRow products={latest} loading={loading} />
          </div>
        </section>
      )}

      {popular.some((p) => p.sold > 0) && (
        <section className="container-x py-16">
          <SectionHeading eyebrow="Best sellers" title="Popular products" action={<Link to="/products?sort=popular" className="btn-outline">View all <ArrowRight size={16} /></Link>} />
          <ProductRow products={popular} loading={loading} />
        </section>
      )}

      {/* Why choose us */}
      <section className="bg-ink-900 py-20 text-white">
        <div className="container-x">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <p className="mb-2 text-xs font-bold tracking-[0.25em] text-accent-400 uppercase">Why ProMech</p>
            <h2 className="text-3xl font-bold">Why choose us</h2>
            <p className="mt-3 text-ink-200">Trusted by homes, shops, students and offices across Nepal to secure their space and power their tech.</p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl border border-white/10 bg-white/5 p-6 transition hover:-translate-y-1 hover:border-accent-500/50 hover:bg-white/10">
                <div className="mb-4 grid h-12 w-12 place-items-center rounded-xl bg-accent-500 text-white shadow-lg shadow-accent-500/30"><Icon size={22} /></div>
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm text-ink-200">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter */}
      <section className="container-x py-20">
        <div className="card flex flex-col items-center gap-6 bg-gradient-to-br from-ink-50 to-white p-8 text-center sm:p-12">
          <h2 className="text-2xl font-bold text-ink-900 sm:text-3xl">Subscribe to our newsletter</h2>
          <p className="max-w-lg text-slate-500">Get exclusive offers, new arrivals and tech tips straight to your inbox.</p>
          <form onSubmit={subscribe} className="flex w-full max-w-md flex-col gap-3 sm:flex-row">
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email" className="input flex-1" aria-label="Email address" />
            <button className="btn-primary" disabled={subscribing}>
              {subscribing && <Spinner size={16} />} Subscribe
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
