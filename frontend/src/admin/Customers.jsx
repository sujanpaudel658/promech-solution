import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Ban, CheckCircle2, Eye, Search, Users } from 'lucide-react';
import { ConfirmDialog, EmptyState, PageLoader, Pagination } from '../components/ui';
import useDebounce from '../hooks/useDebounce';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { getErrorMessage } from '../services/api';
import { userService } from '../services';
import { formatDate, formatPrice } from '../utils/format';

export function BlockToggle({ user, onChange }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    setBusy(true);
    try {
      const res = await userService.setBlocked(user._id, !user.isBlocked);
      toast.success(res.message);
      onChange(res.user);
      setOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button onClick={() => setOpen(true)} className={`btn-sm btn ${user.isBlocked ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-red-50 text-red-600 hover:bg-red-100'}`}>
        {user.isBlocked ? <><CheckCircle2 size={14} /> Unblock</> : <><Ban size={14} /> Block</>}
      </button>
      <ConfirmDialog
        open={open}
        danger={!user.isBlocked}
        title={user.isBlocked ? 'Unblock customer?' : 'Block customer?'}
        message={user.isBlocked ? `${user.name} will be able to sign in and place orders again.` : `${user.name} will be signed out and unable to sign in or place orders.`}
        confirmLabel={user.isBlocked ? 'Unblock' : 'Block'}
        loading={busy}
        onConfirm={toggle}
        onCancel={() => setOpen(false)}
      />
    </>
  );
}

export default function Customers() {
  useDocumentTitle('Customers');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const search = useDebounce(q);

  const load = useCallback(() => {
    userService
      .list({ search, status, page, limit: 15 })
      .then(setData)
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [search, status, page]);
  useEffect(load, [load]);

  const replace = (u) => setData((d) => ({ ...d, users: d.users.map((x) => (x._id === u._id ? { ...x, isBlocked: u.isBlocked } : x)) }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Customers</h1>
        <p className="text-sm text-slate-500">{data ? `${data.total} registered customers` : 'Manage customer accounts'}</p>
      </div>

      <div className="card grid gap-3 p-4 md:grid-cols-[2fr_1fr]">
        <div className="relative">
          <Search size={18} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
          <input className="input pl-10" placeholder="Search by name, email or phone" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        </div>
        <select className="input" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Account status">
          <option value="">All accounts</option>
          <option value="active">Active</option>
          <option value="blocked">Blocked</option>
        </select>
      </div>

      {!data ? (
        <PageLoader />
      ) : data.users.length === 0 ? (
        <div className="card"><EmptyState icon={Users} title="No customers found" /></div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead><tr><th>Customer</th><th>Phone</th><th>Joined</th><th>Orders</th><th>Total spent</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
              <tbody>
                {data.users.map((u) => (
                  <tr key={u._id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink-100 text-sm font-semibold text-ink-800">{u.name[0]}</span>
                        <div className="min-w-0">
                          <p className="font-medium text-ink-900">{u.name}</p>
                          <p className="truncate text-xs text-slate-500">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="text-slate-600">{u.phone || '—'}</td>
                    <td className="whitespace-nowrap text-slate-500">{formatDate(u.createdAt)}</td>
                    <td>{u.orderCount}</td>
                    <td className="font-medium whitespace-nowrap">{formatPrice(u.totalSpent)}</td>
                    <td><span className={`badge ${u.isBlocked ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>{u.isBlocked ? 'Blocked' : 'Active'}</span></td>
                    <td>
                      <div className="flex justify-end gap-2">
                        <Link to={`/admin/customers/${u._id}`} className="btn-outline btn-sm"><Eye size={14} /> View</Link>
                        <BlockToggle user={u} onChange={replace} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-100 p-4"><Pagination page={data.page} pages={data.pages} onChange={setPage} /></div>
        </div>
      )}
    </div>
  );
}
