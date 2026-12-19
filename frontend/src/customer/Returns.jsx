import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, PageLoader, StatusBadge } from '../components/ui';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { returnService } from '../services';
import { formatDate } from '../utils/format';

export default function Returns() {
  useDocumentTitle('Returns');
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    returnService.mine().then((r) => setRequests(r.requests)).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;

  return (
    <div>
      <h1 className="text-2xl font-bold text-ink-900">Return requests</h1>
      <p className="mt-1 text-sm text-slate-500">Requests can be made within 7 days of delivery.</p>
      {requests.length === 0 ? (
        <div className="card mt-6"><EmptyState title="No return requests" message="Open a delivered order to request a return." action={<Link to="/account/orders" className="btn-primary">My orders</Link>} /></div>
      ) : (
        <ul className="mt-6 space-y-3">
          {requests.map((item) => (
            <li key={item._id} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link to={`/account/orders/${item.order?._id}`} className="font-semibold text-ink-900">{item.order?.orderId}</Link>
                <StatusBadge status={item.status} />
              </div>
              <p className="mt-2 text-sm text-slate-600">{item.reason}</p>
              {item.adminNote && <p className="mt-1 text-xs text-slate-500">Store note: {item.adminNote}</p>}
              <p className="mt-2 text-xs text-slate-400">{formatDate(item.createdAt, true)}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
