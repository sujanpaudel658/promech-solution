import { Link } from 'react-router-dom';
import useDocumentTitle from '../hooks/useDocumentTitle';

const FAQS = [
  ['Do you deliver outside Kathmandu Valley?', 'Yes. We deliver across Nepal. Remote locations are confirmed when we review the order.'],
  ['When is delivery free?', 'Delivery is free when the order total after any coupon is Rs. 5,000 or more. Otherwise the delivery charge is Rs. 150.'],
  ['Which payments do you accept?', 'You can pay Cash on Delivery, or with Khalti when that option is available at checkout.'],
  ['How do I track an order?', 'Sign in and open My orders, or use Track order with the order ID and the mobile number used at checkout.'],
  ['Can I return a product?', 'Yes, within 7 days of delivery if the return policy conditions are met. Submit a request from the delivered order.'],
  ['Are the products genuine?', 'Yes. Products are genuine and covered by the brand warranty described on the warranty page.'],
  ['Do you install CCTV cameras?', 'Yes. Contact us with the site details and we will advise on cameras and installation.'],
  ['How do I get an invoice?', 'Open the order in your account and choose View invoice. You can print or save it from there.'],
];

export default function Faq() {
  useDocumentTitle('FAQ');
  return (
    <div className="container-x max-w-3xl py-14">
      <h1 className="text-4xl font-bold text-ink-900">Frequently asked questions</h1>
      <p className="mt-3 text-slate-500">Delivery, payment, returns and product support.</p>
      <div className="mt-8 space-y-3">
        {FAQS.map(([q, a]) => (
          <details key={q} className="card p-5">
            <summary className="cursor-pointer font-semibold text-ink-900">{q}</summary>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">{a}</p>
          </details>
        ))}
      </div>
      <p className="mt-8 text-sm text-slate-500">
        Still need help? <Link to="/contact" className="font-semibold text-accent-600">Send an enquiry</Link>.
      </p>
    </div>
  );
}
