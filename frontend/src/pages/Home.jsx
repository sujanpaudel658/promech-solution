import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowRight,
  BadgeCheck,
  Clock,
  Headphones,
  MapPin,
  PackageOpen,
  Phone,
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
import { BUSINESS } from '../utils/business';

function ProductRow({ products, loading, count = 4 }) {
  return (
    <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-5 lg:grid-cols-4 lg:gap-6">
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
        setCategories(c.categories.filter((cat) => cat.productCount > 0));
      })
      .catch((err) => !silent && toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);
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
    .slice(0, 3);
  const heroProduct = heroProducts[0];
  const isEmpty = !loading && latest.length === 0;
  const maxDiscount = Math.max(0, ...offers.map((p) => p.discountPercent || 0));

  return (
    <>
      {/* Hero — brand, headline, support, CTAs, one visual plane */}
      <section className="relative min-h-[min(92vh,820px)] overflow-hidden text-white hero-mesh">
        <div className="pointer-events-none absolute inset-0 opacity-[0.045] [background-image:linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] [background-size:56px_56px]" />
        <div className="container-x relative grid min-h-[min(92vh,820px)] items-center gap-10 py-14 md:gap-12 md:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-20">
          <div className="reveal max-w-xl">
            <div className="flex items-center gap-3">
              <img
                src="/logo-mark-light.png"
                alt=""
                className="h-11 w-auto md:hidden"
                draggable="false"
              />
              <img
                src="/logo-light.png"
                alt="ProMech Solutions — Secure Your Space"
                className="hidden h-14 w-auto md:block lg:h-16"
                draggable="false"
              />
              <p className="font-display text-lg font-bold tracking-tight text-white md:hidden">
                ProMech <span className="text-accent-400">Solutions</span>
              </p>
            </div>
            <h1 className="mt-7 text-[2.05rem] leading-[1.12] font-bold text-white sm:mt-8 sm:text-4xl md:text-5xl lg:text-[3.25rem]">
              Secure your space.<br />
              <span className="text-accent-400">Power your tech.</span>
            </h1>
            <p className="mt-5 max-w-md text-[0.95rem] font-medium leading-relaxed text-ink-200 sm:text-base">
              Genuine cameras, audio and accessories for phones, computers and laptops — delivered across Nepal.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Link to="/products" className="btn-primary !px-7 !py-3.5 text-base">
                Shop the catalogue <ArrowRight size={18} />
              </Link>
              <Link to="/about" className="btn !border !border-white/20 !px-7 !py-3.5 text-base text-white hover:bg-white/10">
                About ProMech
              </Link>
            </div>
            <SearchBox className="mt-8 max-w-md md:hidden [&_input]:border-white/10 [&_input]:bg-white [&_input]:text-ink-900" />
          </div>

          <div className="reveal reveal-delay-2 relative mx-auto w-full max-w-lg lg:max-w-none">
            {isEmpty || loading ? (
              <div className="relative aspect-[4/5] overflow-hidden rounded-[1.75rem] border border-white/10 bg-white/[0.04] sm:aspect-[5/4] lg:aspect-[4/5]">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(254,114,0,0.18),transparent_60%)]" />
                <div className="relative flex h-full flex-col items-center justify-center px-8 text-center">
                  <img src="/logo-mark-light.png" alt="" className="h-28 w-auto animate-float sm:h-36" draggable="false" />
                  <p className="mt-8 font-display text-2xl font-bold tracking-tight sm:text-3xl">Secure Your Space</p>
                  <p className="mt-2 max-w-xs text-sm text-ink-300">Cameras, headphones, keyboards and everyday tech essentials.</p>
                </div>
              </div>
            ) : (
              <Link
                to={`/products/${heroProduct.slug}`}
                className="group relative block aspect-[4/5] overflow-hidden rounded-[1.75rem] border border-white/10 bg-ink-950 sm:aspect-[5/4] lg:aspect-[4/5]"
              >
                <SmartImage
                  src={heroProduct.images[0]?.url}
                  alt={heroProduct.name}
                  className="h-full w-full transition duration-700 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
                  <p className="text-xs font-semibold tracking-[0.2em] text-accent-400 uppercase">Featured</p>
                  <p className="mt-2 font-display text-xl font-bold tracking-tight sm:text-2xl">{heroProduct.name}</p>
                  <p className="mt-1 text-sm text-ink-200">
                    Rs. {heroProduct.finalPrice.toLocaleString('en-IN')}
                    {heroProduct.discountPrice > 0 && (
                      <span className="ml-2 text-ink-400 line-through">Rs. {heroProduct.price.toLocaleString('en-IN')}</span>
                    )}
                  </p>
                </div>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-b border-ink-200/80 bg-surface-elevated">
        <div className="container-x grid grid-cols-2 gap-x-4 gap-y-6 py-7 md:grid-cols-4 md:py-9">
{[
            [Truck, 'Free delivery', 'Orders over Rs. 5,000', ''],
            [ShieldCheck, 'Secure checkout', 'Khalti & COD', 'reveal-delay-1'],
            [RotateCcw, 'Easy returns', '7-day return policy', 'reveal-delay-2'],
            [Headphones, 'Dedicated support', 'Sun – Fri, 9am – 6pm', 'reveal-delay-3'],
          ].map(([Icon, t, s, delay]) => (
            <div key={t} className={`flex items-start gap-3 reveal ${delay}`}>
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent-50 text-accent-600">
                <Icon size={20} strokeWidth={1.75} />
              </div>
              <div>
                <p className="text-sm font-semibold text-ink-900">{t}</p>
                <p className="mt-0.5 text-xs leading-snug text-ink-500">{s}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div id="categories" className="scroll-mt-28">
        {isEmpty && (
          <section className="container-x py-14 sm:py-20">
            <div className="surface-panel mx-auto flex max-w-2xl flex-col items-center px-6 py-14 text-center sm:px-10">
              <div className="grid h-16 w-16 place-items-center rounded-2xl bg-accent-50 text-accent-600">
                <PackageOpen size={30} />
              </div>
              <h2 className="mt-6 text-2xl font-bold text-ink-900 sm:text-3xl">Our online catalogue is being stocked</h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-500 sm:text-base">
                New products appear here as soon as they are available. Call us or visit the store in Dhalchen and we will help you find what you need.
              </p>
              <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                <a href="tel:+9779813959085" className="btn-primary">Call +977 9813959085</a>
                <Link to="/contact" className="btn-outline">Contact us</Link>
              </div>
            </div>
          </section>
        )}

        {categories.length > 0 && (
          <section className="container-x py-14 sm:py-20">
            <SectionHeading
              eyebrow="Browse"
              title="Shop by category"
              subtitle="Cameras, audio, keyboards and accessories for every device you own."
            />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
              {categories.map((c) => (
                <Link
                  key={c._id}
                  to={`/products?category=${c._id}`}
                  className="group overflow-hidden rounded-2xl border border-ink-200/70 bg-surface-elevated transition duration-300 hover:border-accent-300 hover:bg-white"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-ink-100">
                    <SmartImage src={c.image} alt={c.name} className="h-full w-full transition duration-700 group-hover:scale-105" />
                  </div>
                  <div className="px-3 py-3.5 text-center">
                    <p className="text-sm font-semibold text-ink-900 group-hover:text-accent-600">{c.name}</p>
                    <p className="mt-0.5 text-xs text-ink-400">
                      {c.productCount} {c.productCount === 1 ? 'product' : 'products'}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      {(loading || featured.length > 0) && (
        <section className={`container-x pb-14 sm:pb-20 ${loading && !categories.length ? 'pt-14 sm:pt-20' : ''}`}>
          <SectionHeading
            eyebrow="Hand-picked"
            title="Featured products"
            action={<Link to="/products?featured=true" className="btn-outline">View all <ArrowRight size={16} /></Link>}
          />
          <ProductRow products={featured} loading={loading} />
        </section>
      )}

      {offers.length > 0 && (
        <>
          <section className="container-x pb-10 sm:pb-14">
            <div className="relative overflow-hidden rounded-[1.75rem] bg-ink-900 px-6 py-10 text-white sm:px-10 sm:py-12 md:px-14">
              <div className="pointer-events-none absolute -top-24 right-0 h-64 w-64 rounded-full bg-accent-500/25 blur-3xl" />
              <div className="pointer-events-none absolute bottom-0 left-1/3 h-40 w-40 rounded-full bg-accent-500/10 blur-2xl" />
              <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                <div className="max-w-xl">
                  <p className="flex items-center gap-2 text-xs font-bold tracking-[0.22em] text-accent-400 uppercase">
                    <Tag size={14} /> Special offers
                  </p>
                  <h3 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                    {maxDiscount > 0 ? `Save up to ${maxDiscount}% on selected products` : 'Special prices on selected products'}
                  </h3>
                  <p className="mt-3 text-sm text-ink-300 sm:text-base">Discounted prices while stocks last.</p>
                </div>
                <Link to="/products?onSale=true" className="btn-primary !px-7 !py-3.5 shrink-0">
                  Grab the deals <ArrowRight size={18} />
                </Link>
              </div>
            </div>
          </section>
          <section className="container-x pb-14 sm:pb-20">
            <SectionHeading
              eyebrow="Limited time"
              title="Special offers & discounts"
              action={<Link to="/products?onSale=true" className="btn-outline">All offers <ArrowRight size={16} /></Link>}
            />
            <ProductRow products={offers} loading={loading} />
          </section>
        </>
      )}

      {latest.length > 0 && (
        <section className="border-y border-ink-200/70 bg-surface-elevated py-14 sm:py-20">
          <div className="container-x">
            <SectionHeading
              eyebrow="Just arrived"
              title="Latest products"
              action={<Link to="/products?sort=newest" className="btn-outline">View all <ArrowRight size={16} /></Link>}
            />
            <ProductRow products={latest} loading={loading} />
          </div>
        </section>
      )}

      {popular.some((p) => p.sold > 0) && (
        <section className="container-x py-14 sm:py-20">
          <SectionHeading
            eyebrow="Best sellers"
            title="Popular products"
            action={<Link to="/products?sort=popular" className="btn-outline">View all <ArrowRight size={16} /></Link>}
          />
          <ProductRow products={popular} loading={loading} />
        </section>
      )}

      {/* Services band */}
      <section className="border-y border-ink-200/70 bg-white/50 py-10 sm:py-12">
        <div className="container-x grid grid-cols-1 gap-6 text-center sm:grid-cols-3 sm:gap-8">
          {[['Sales', 'Genuine products, ready to ship'], ['Service', 'Setup help and expert advice'], ['Repair', 'After-sales care you can trust']].map(([title, text]) => (
            <div key={title}>
              <p className="font-display text-xl font-bold text-ink-900 sm:text-2xl">{title}</p>
              <p className="mt-1 text-sm text-ink-500">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-ink-900 py-16 text-white sm:py-24">
        <div className="container-x">
          <div className="mx-auto mb-12 max-w-2xl text-center sm:mb-14">
            <p className="mb-3 text-xs font-bold tracking-[0.25em] text-accent-400 uppercase">Why ProMech</p>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Built for homes, shops and offices</h2>
            <p className="mt-4 text-sm leading-relaxed text-ink-300 sm:text-base">
              Trusted across Nepal to secure spaces and power everyday tech — from CCTV to chargers.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 transition duration-300 hover:border-accent-500/40 hover:bg-white/[0.07]"
              >
                <div className="mb-5 grid h-11 w-11 place-items-center rounded-xl bg-accent-500 text-white">
                  <Icon size={20} strokeWidth={1.75} />
                </div>
                <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-300">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-x py-14 sm:py-20">
        <div className="surface-panel flex flex-col items-center gap-5 bg-gradient-to-br from-white via-surface-elevated to-accent-50/40 px-6 py-12 text-center sm:px-12 sm:py-16">
          <h2 className="text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">Stay ahead of the catalogue</h2>
          <p className="max-w-md text-sm leading-relaxed text-ink-500 sm:text-base">
            New arrivals, offers and setup tips — straight to your inbox.
          </p>
          <form onSubmit={subscribe} className="flex w-full max-w-md flex-col gap-3 sm:flex-row">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className="input flex-1"
              aria-label="Email address"
            />
            <button className="btn-primary sm:shrink-0" disabled={subscribing}>
              {subscribing && <Spinner size={16} />} Subscribe
            </button>
          </form>
        </div>
      </section>

      <section className="border-t border-ink-200/70 bg-white py-14 sm:py-20">
        <div className="container-x">
          <SectionHeading
            eyebrow="Visit us"
            title="Find ProMech Solutions"
            subtitle={`Dhalchen, Lalitpur — open ${BUSINESS.hours}.`}
          />
          <div className="grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)] lg:items-stretch">
            <div className="card flex flex-col justify-between p-6 sm:p-8">
              <div className="space-y-5">
                <div className="flex gap-3">
                  <MapPin size={20} className="mt-0.5 shrink-0 text-accent-500" />
                  <div>
                    <p className="font-semibold text-ink-900">Store address</p>
                    <p className="mt-1 text-sm leading-relaxed text-ink-500">Dhalchen, Lalitpur, Nepal</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Phone size={20} className="mt-0.5 shrink-0 text-accent-500" />
                  <div>
                    <p className="font-semibold text-ink-900">Call the store</p>
                    <a href="tel:+9779813959085" className="mt-1 block text-sm text-ink-500 hover:text-accent-600">+977 9813959085</a>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Clock size={20} className="mt-0.5 shrink-0 text-accent-500" />
                  <div>
                    <p className="font-semibold text-ink-900">Business hours</p>
                    <p className="mt-1 text-sm text-ink-500">{BUSINESS.hours}</p>
                  </div>
                </div>
              </div>
              <a
                href="https://www.google.com/maps/place/ProMech+Solutions/@27.6690595,85.3266192,17z/data=!3m1!4b1!4m6!3m5!1s0x39eb19bf64aa4a11:0xda6ac1548478bec4!8m2!3d27.6690595!4d85.3291941!16s%2Fg%2F11_0qfj8dt"
                target="_blank"
                rel="noreferrer"
                className="btn-primary mt-8 w-full sm:w-auto"
              >
                Open in Google Maps
              </a>
            </div>
            <div className="card min-h-[320px] overflow-hidden sm:min-h-[420px]">
              <iframe
                title="ProMech Solutions on Google Maps"
                src="https://maps.google.com/maps?q=ProMech+Solutions&ll=27.6690595,85.3291941&z=17&hl=en&output=embed"
                className="h-full min-h-[320px] w-full border-0 sm:min-h-[420px]"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
