import { Link } from 'react-router-dom';
import { Award, Cctv, Settings, ShoppingBag, Target, Users, Wrench } from 'lucide-react';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function About() {
  useDocumentTitle('About us');
  return (
    <div>
      <section className="relative overflow-hidden py-16 text-white sm:py-20 hero-mesh">
        <div className="container-x relative max-w-3xl text-center">
          <img src="/logo-light.png" alt="ProMech Solutions — Secure Your Space" className="mx-auto h-14 w-auto sm:h-16" draggable="false" />
          <h1 className="mt-8 text-3xl font-extrabold tracking-tight sm:text-4xl md:text-5xl">Secure your space, power your tech</h1>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-ink-200 sm:text-base">
            Genuine CCTV and security cameras, headphones, keyboards and the accessories your phone, computer and laptop need — at fair prices across Nepal.
          </p>
        </div>
      </section>

      {/* Founder */}
      <section className="container-x grid items-center gap-10 py-16 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-16">
        <figure className="mx-auto w-full max-w-xs lg:max-w-none">
          <div className="relative">
            <div className="absolute -top-3 -left-3 h-full w-full rounded-3xl border-2 border-accent-500" aria-hidden="true" />
            <img
              src="/founder-prabesh-shrestha.jpg"
              alt="Founder Prabesh Shrestha standing in front of the ProMech Solutions store in Lalitpur"
              width="576"
              height="1024"
              className="relative h-auto w-full rounded-3xl shadow-xl"
              loading="lazy"
            />
          </div>
          <figcaption className="mt-5 text-center">
            <p className="font-display text-xl font-bold text-ink-900">Prabesh Shrestha</p>
            <p className="text-sm font-semibold text-accent-600">Founder, ProMech Solutions</p>
          </figcaption>
        </figure>

        <div>
          <p className="text-xs font-bold tracking-[0.25em] text-accent-600 uppercase">Meet the founder</p>
          <h2 className="mt-3 text-3xl font-bold text-ink-900 sm:text-4xl">The person behind ProMech Solutions</h2>
          <p className="mt-5 leading-relaxed text-ink-600">
            ProMech Solutions was founded by <strong className="font-semibold text-ink-900">Prabesh Shrestha</strong> on a simple belief: buying technology should feel safe, honest and personal. From our store in Lalitpur, he has built a smart tech, gadgets and security hub where customers can find the right product, get it set up properly and come back for help whenever they need it.
          </p>
          <p className="mt-4 leading-relaxed text-ink-600">
            Whether it is a CCTV system that protects a home or shop, or the headphones, keyboards and accessories people rely on every day, the promise is the same: genuine products, fair prices and support that continues long after the sale. That commitment is what our motto stands for.
          </p>
          <p className="mt-6 border-l-4 border-accent-500 pl-4 font-display text-xl font-bold tracking-wide text-ink-900 uppercase">Secure your space</p>
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {[
              [ShoppingBag, 'Sales', 'Genuine products with official warranty'],
              [Settings, 'Service', 'Setup and installation support'],
              [Wrench, 'Repair', 'Help when something goes wrong'],
            ].map(([Icon, t, d]) => (
              <div key={t} className="rounded-2xl border border-ink-200/70 bg-surface-elevated p-4">
                <Icon size={20} className="text-accent-500" />
                <p className="mt-2 font-semibold text-ink-900">{t}</p>
                <p className="mt-1 text-xs text-ink-500">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-x grid gap-6 pb-16 sm:grid-cols-2 lg:grid-cols-4">
        {[
          [Target, 'Our mission', 'Deliver reliable products at fair prices, with transparent service from order to delivery.'],
          [Award, 'Quality first', 'We partner only with authorised distributors and trusted global brands.'],
          [Users, 'Customer focus', 'A friendly team ready to help you pick the right camera, headset or accessory.'],
          [Cctv, 'Installation support', 'Guidance on CCTV setup, warranty handling and after-sales care for what we sell.'],
        ].map(([Icon, t, d]) => (
          <div key={t} className="card p-6">
            <div className="mb-4 grid h-12 w-12 place-items-center rounded-xl bg-accent-50 text-accent-600"><Icon size={22} /></div>
            <h3 className="font-semibold text-ink-900">{t}</h3>
            <p className="mt-2 text-sm text-ink-500">{d}</p>
          </div>
        ))}
      </section>
      <section className="container-x pb-16 text-center">
        <Link to="/products" className="btn-primary">Explore our catalogue</Link>
      </section>
    </div>
  );
}
