import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';
import { reviewService } from '../services';
import { formatDate } from '../utils/format';
import { Spinner } from './ui';

export default function ProductReviews({ productId }) {
  const { user } = useAuth();
  const [data, setData] = useState({ reviews: [], average: 0, count: 0 });
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => {
    reviewService.forProduct(productId).then(setData).catch(() => {});
  };

  useEffect(load, [productId]);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await reviewService.create({ productId, rating, comment });
      toast.success(res.message);
      setComment('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-600">
        {data.count ? `${data.average} out of 5 from ${data.count} review${data.count === 1 ? '' : 's'}` : 'No approved reviews yet.'}
      </p>
      <ul className="space-y-4">
        {data.reviews.map((review) => (
          <li key={review._id} className="border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2 text-sm">
              <span className="font-semibold text-ink-900">{review.user?.name || 'Customer'}</span>
              <span className="text-amber-500">{'★'.repeat(review.rating)}</span>
              <span className="text-slate-400">{formatDate(review.createdAt)}</span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{review.comment}</p>
          </li>
        ))}
      </ul>
      {user?.role === 'customer' ? (
        <form onSubmit={submit} className="space-y-3 rounded-xl bg-slate-50 p-4">
          <p className="text-sm font-semibold text-ink-900">Write a review</p>
          <p className="text-xs text-slate-500">Reviews open after the product has been delivered, and appear after store approval.</p>
          <label className="flex items-center gap-2 text-sm">
            <Star size={16} className="text-amber-500" />
            <select className="input max-w-28" value={rating} onChange={(e) => setRating(Number(e.target.value))}>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <textarea className="input min-h-24" value={comment} onChange={(e) => setComment(e.target.value)} minLength={8} maxLength={800} required placeholder="How was the product?" />
          <button className="btn-primary" disabled={saving}>{saving && <Spinner size={16} />} Submit review</button>
        </form>
      ) : (
        <p className="text-sm text-slate-500"><Link to="/login" className="font-semibold text-accent-600">Sign in</Link> to review a delivered product.</p>
      )}
    </div>
  );
}
