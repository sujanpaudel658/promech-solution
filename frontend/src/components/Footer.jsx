import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Facebook, Instagram, Linkedin, Mail, MapPin, Phone, Youtube } from 'lucide-react';
import useLiveUpdates, { CATALOG_EVENTS } from '../hooks/useLiveUpdates';
import { categoryService } from '../services';
import { BUSINESS } from '../utils/business';
import Logo from './Logo';

export default function Footer() {
  const [categories, setCategories] = useState([]);
  // Only categories that currently contain products are listed.
  const load = useCallback(() => {
    categoryService
      .list()
      .then((r) => setCategories(r.categories.filter((c) => c.productCount > 0).slice(0, 6)))
      .catch(() => {});
  }, []);
  useEffect(load, [load]);
  useLiveUpdates(CATALOG_EVENTS, load);

  const heading = 'mb-4 text-sm font-semibold tracking-wider text-white uppercase';
  const link = 'text-sm text-ink-200 transition-colors hover:text-accent-400';

  return (
    <footer className="mt-auto border-t border-ink-900 bg-ink-950 text-ink-200">
      <div className="container-x grid gap-10 py-12 sm:grid-cols-2 sm:py-16 lg:grid-cols-4 lg:gap-12">
        <div className="sm:col-span-2 lg:col-span-1">
          <Logo light className="h-12 sm:h-14" />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-ink-300">
            Genuine CCTV and security cameras, headphones, keyboards and accessories for your phone, computer and laptop — delivered across Nepal.
          </p>
          <div className="mt-6 flex gap-2">
            {[Facebook, Instagram, Linkedin, Youtube].map((Icon, i) => (
              <a key={i} href="#" className="grid h-10 w-10 place-items-center rounded-xl bg-ink-900 text-ink-200 transition hover:bg-accent-500 hover:text-white" aria-label="Social link">
                <Icon size={16} />
              </a>
            ))}
          </div>
        </div>

        <div>
          <h4 className={heading}>Quick links</h4>
          <ul className="space-y-2.5">
            <li><Link to="/products" className={link}>All products</Link></li>
            <li><Link to="/cctv" className={link}>CCTV Cameras</Link></li>
            <li><Link to="/products?onSale=true" className={link}>Special offers</Link></li>
            <li><Link to="/about" className={link}>About us</Link></li>
            <li><Link to="/contact" className={link}>Contact</Link></li>
            <li><Link to="/track-order" className={link}>Track order</Link></li>
            <li><Link to="/wishlist" className={link}>Wishlist</Link></li>
            <li><Link to="/faq" className={link}>FAQ</Link></li>
          </ul>
        </div>

        <div>
          <h4 className={heading}>Categories</h4>
          <ul className="space-y-2.5">
            {categories.map((c) => (
              <li key={c._id}>
                <Link to={`/products?category=${c._id}`} className={link}>{c.name}</Link>
              </li>
            ))}
            {categories.length === 0 && <li><Link to="/products" className={link}>Browse the shop</Link></li>}
          </ul>
        </div>

        <div>
          <h4 className={heading}>Get in touch</h4>
          <ul className="space-y-3 text-sm">
            <li className="flex gap-3"><MapPin size={18} className="shrink-0 text-accent-400" /> Dhalchen, Lalitpur, Nepal</li>
            <li className="flex gap-3"><Phone size={18} className="shrink-0 text-accent-400" /> <a href="tel:+9779813959085" className="transition-colors hover:text-accent-400">+977 9813959085</a></li>
            <li className="flex gap-3"><Mail size={18} className="shrink-0 text-accent-400" /> <a href="mailto:promechsolutionhq@gmail.com" className="break-all transition-colors hover:text-accent-400">promechsolutionhq@gmail.com</a></li>
            <li className="flex gap-3">
              <Clock size={18} className="mt-0.5 shrink-0 text-accent-400" />
              <span>{BUSINESS.hoursDays}<br />{BUSINESS.hoursTime}</span>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-ink-900">
        <div className="container-x flex flex-col items-center justify-between gap-3 py-5 text-xs sm:flex-row">
          <p>&copy; {new Date().getFullYear()} ProMech Solutions. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <Link to="/privacy" className="hover:text-accent-400">Privacy</Link>
            <Link to="/terms" className="hover:text-accent-400">Terms</Link>
            <Link to="/returns" className="hover:text-accent-400">Returns</Link>
            <Link to="/shipping" className="hover:text-accent-400">Shipping</Link>
            <Link to="/warranty" className="hover:text-accent-400">Warranty</Link>
          </div>
          <div className="flex items-center gap-3">
            <span>Secure payments:</span>
            <span className="rounded bg-[#5c2d91] px-2 py-1 font-bold text-white">Khalti</span>
            <span className="rounded bg-ink-800 px-2 py-1 font-semibold text-white">Cash on Delivery</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
