import { CheckCircle2 } from 'lucide-react';

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="container-x grid min-h-[calc(100vh-10rem)] items-center gap-12 py-12 lg:grid-cols-2">
      <div className="relative hidden overflow-hidden rounded-3xl bg-ink-900 p-12 text-white lg:block">
        <div className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-accent-500/20 blur-2xl" />
        <div className="absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-accent-500/10 blur-2xl" />
        <div className="relative">
          <img src="/logo-light.png" alt="ProMech Solutions" className="mb-8 h-14 w-auto" />
          <h2 className="text-3xl font-bold">Your trusted store for cameras &amp; tech accessories</h2>
          <p className="mt-4 text-ink-200">Join thousands of customers who rely on ProMech Solutions for genuine security cameras, audio gear and accessories.</p>
          <ul className="mt-8 space-y-4">
            {['Track every order in real time', 'Save addresses for faster checkout', 'Exclusive member-only offers', 'Pay with Khalti or Cash on Delivery'].map((t) => (
              <li key={t} className="flex items-center gap-3"><CheckCircle2 size={20} className="text-accent-400" /> {t}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mx-auto w-full max-w-md animate-fade-up">
        <h1 className="text-3xl font-bold text-ink-900">{title}</h1>
        {subtitle && <p className="mt-2 text-slate-500">{subtitle}</p>}
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}
