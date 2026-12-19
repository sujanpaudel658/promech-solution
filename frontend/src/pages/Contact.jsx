import { useState } from 'react';
import toast from 'react-hot-toast';
import { Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { FormField, Spinner } from '../components/ui';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { getErrorMessage } from '../services/api';
import { enquiryService } from '../services';
import { BUSINESS } from '../utils/business';

export default function Contact() {
  useDocumentTitle('Contact us');
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [sending, setSending] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await enquiryService.send(form);
      toast.success(res.message);
      setForm({ name: '', email: '', phone: '', message: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="container-x py-14">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-4xl font-bold text-ink-900">Get in touch</h1>
        <p className="mt-3 text-slate-500">Questions about a product, bulk pricing or an order? Our team is happy to help.</p>
      </div>
      <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-4">
          {[
            [MapPin, 'Visit us', 'Dhalchen, Lalitpur, Nepal'],
            [Phone, 'Call us', '+977 9813959085', 'tel:+9779813959085'],
            [Mail, 'Email us', 'promechsolutionhq@gmail.com', 'mailto:promechsolutionhq@gmail.com'],
            [Clock, 'Business hours', BUSINESS.hours],
          ].map(([Icon, t, d, href]) => (
            <div key={t} className="card flex items-center gap-4 p-5">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-ink-900 text-accent-400"><Icon size={20} /></div>
              <div>
                <p className="font-semibold text-ink-900">{t}</p>
                {href ? (
                  <a href={href} className="text-sm text-slate-500 hover:text-accent-600">{d}</a>
                ) : (
                  <p className="text-sm text-slate-500">{d}</p>
                )}
              </div>
            </div>
          ))}
        </div>
        <form onSubmit={submit} className="card space-y-4 p-6 sm:p-8">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Your name"><input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></FormField>
            <FormField label="Email"><input required type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></FormField>
          </div>
          <FormField label="Mobile number (optional)"><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="98XXXXXXXX" /></FormField>
          <FormField label="Message"><textarea required minLength={10} className="input min-h-36" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></FormField>
          <button className="btn-primary" disabled={sending}>{sending ? <Spinner size={16} /> : <Send size={16} />} Send message</button>
        </form>
      </div>
    </div>
  );
}
