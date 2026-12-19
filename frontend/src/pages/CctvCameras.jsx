import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowRight,
  Cctv,
  Eye,
  Moon,
  ShieldCheck,
  Smartphone,
  Volume2,
} from 'lucide-react';
import CctvCinematicScene from '../components/CctvCinematicScene';
import ProductCard, { ProductCardSkeleton } from '../components/ProductCard';
import { EmptyState, SectionHeading } from '../components/ui';
import useDocumentTitle from '../hooks/useDocumentTitle';
import useLiveUpdates, { CATALOG_EVENTS } from '../hooks/useLiveUpdates';
import { getErrorMessage } from '../services/api';
import { categoryService, productService } from '../services';

const FEATURES = [
  { icon: Moon, title: 'Colour night vision', text: 'See gates, shops and driveways clearly after dark.' },
  { icon: Smartphone, title: 'Live on your phone', text: 'Watch from the EZVIZ app wherever you are in Nepal.' },
  { icon: Volume2, title: 'Two-way talk', text: 'Speak to visitors or staff through the camera.' },
  { icon: Eye, title: 'Smart motion alerts', text: 'Get notified the moment movement is detected.' },
  { icon: ShieldCheck, title: 'Weather-ready housing', text: 'Outdoor EZVIZ cameras built for rain and dust.' },
  { icon: Cctv, title: 'Home and shop kits', text: 'Single cameras or complete CCTV sets with setup help.' },
];

const isCctvCategory = (name = '') => /security camera|camera|webcam|cctv/i.test(name);

export default function CctvCameras() {
  useDocumentTitle('CCTV Cameras');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    categoryService
      .list()
      .then(async (res) => {
        const cats = (res.categories || []).filter((c) => isCctvCategory(c.name));
        if (!cats.length) {
          const fallback = await productService.list({ search: 'camera', limit: 24, sort: 'newest' });
          setProducts(fallback.products);
          return;
        }
        const lists = await Promise.all(
          cats.map((c) => productService.list({ category: c._id, limit: 24, sort: 'newest' })),
        );
        const merged = [];
        const seen = new Set();
        lists.forEach((list) => {
          list.products.forEach((p) => {
            if (!seen.has(p._id)) {
              seen.add(p._id);
              merged.push(p);
            }
          });
        });
        // Prefer EZVIZ-branded items first when present.
        merged.sort((a, b) => Number(/ezviz/i.test(b.brand || b.name)) - Number(/ezviz/i.test(a.brand || a.name)));
        setProducts(merged);
      })
      .catch((err) => !silent && toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  useLiveUpdates(CATALOG_EVENTS, () => load(true));

  return (
    <div>
      <section className="relative min-h-[min(92vh,860px)] overflow-hidden bg-ink-950 text-white">
        <CctvCinematicScene />
        <div className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-10 bg-ink-950/80 sm:h-12" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-10 bg-ink-950/80 sm:h-12" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/55 to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950/70 via-transparent to-ink-950/25" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.12] mix-blend-overlay [background-image:url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22120%22 height=%22120%22><filter id=%22n%22><feTurbulence type=%22fractalNoise%22 baseFrequency=%220.85%22 numOctaves=%224%22 stitchTiles=%22stitch%22/></filter><rect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22 opacity=%220.55%22/></svg>')]" />

        <div className="container-x relative z-10 flex min-h-[min(92vh,860px)] flex-col justify-end py-16 sm:py-20 lg:justify-center">
          <p className="text-xs font-semibold tracking-[0.28em] text-accent-400 uppercase">EZVIZ · Smart security</p>
          <h1 className="mt-4 max-w-2xl text-4xl font-bold tracking-tight !text-white sm:text-5xl lg:text-6xl">
            CCTV cameras that watch over what matters
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-200 sm:text-lg">
            Discover EZVIZ smart cameras at ProMech Solutions — cinematic clarity for homes, shops and offices across Nepal.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a href="#cctv-catalogue" className="btn-primary !px-7 !py-3.5 text-base">
              Shop CCTV <ArrowRight size={18} />
            </a>
            <Link to="/contact" className="btn !border !border-white/25 !px-7 !py-3.5 text-base text-white hover:bg-white/10">
              Ask about installation
            </Link>
          </div>
        </div>
      </section>

      <section className="border-b border-ink-200/70 bg-surface-elevated py-14 sm:py-16">
        <div className="container-x">
          <SectionHeading
            eyebrow="Why EZVIZ"
            title="Smart protection, simple control"
            subtitle="EZVIZ cameras pair sharp imaging with app control, so you can check in from anywhere."
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl border border-ink-200/70 bg-white p-5">
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-accent-50 text-accent-600">
                  <Icon size={20} />
                </div>
                <h3 className="mt-4 font-semibold text-ink-900">{title}</h3>
                <p className="mt-2 text-sm text-ink-500">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="cctv-catalogue" className="container-x py-14 sm:py-20">
        <SectionHeading
          eyebrow="Catalogue"
          title="CCTV cameras in stock"
          subtitle="Security cameras and related kits from our live catalogue."
          action={
            <Link to="/products?search=camera" className="btn-outline">
              View all <ArrowRight size={16} />
            </Link>
          }
        />

        {loading ? (
          <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={Cctv}
              title="CCTV stock is being updated"
              message="Ask us about EZVIZ cameras and installation while the online catalogue is refreshed."
              action={
                <Link to="/contact" className="btn-primary">
                  Contact ProMech
                </Link>
              }
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
