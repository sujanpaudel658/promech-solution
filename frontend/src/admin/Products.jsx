import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import SmartImage from '../components/SmartImage';
import { ConfirmDialog, EmptyState, Modal, PageLoader, Pagination } from '../components/ui';
import useDebounce from '../hooks/useDebounce';
import useDocumentTitle from '../hooks/useDocumentTitle';
import useLiveUpdates, { CATALOG_EVENTS } from '../hooks/useLiveUpdates';
import { getErrorMessage } from '../services/api';
import { categoryService, productService } from '../services';
import { formatDate, formatPrice, stockInfo } from '../utils/format';

export default function Products() {
  useDocumentTitle('Manage products');
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({ search: '', category: '', status: '', stockStatus: '', sort: 'newest' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleteText, setDeleteText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [viewing, setViewing] = useState(null);
  const search = useDebounce(filters.search);

  useEffect(() => {
    categoryService.list().then((r) => setCategories(r.categories)).catch(() => {});
  }, []);

  const load = useCallback(() => {
    productService
      .adminList({ ...filters, search, page, limit: 12 })
      .then(setData)
      .catch((err) => toast.error(getErrorMessage(err)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, filters.category, filters.status, filters.stockStatus, filters.sort, page]);

  useEffect(load, [load]);
  useLiveUpdates(CATALOG_EVENTS, load);

  const setFilter = (k) => (e) => {
    setFilters((f) => ({ ...f, [k]: e.target.value }));
    setPage(1);
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await productService.remove(toDelete._id);
      toast.success('Product deleted');
      setToDelete(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Products</h1>
          <p className="text-sm text-slate-500">{data ? `${data.total} products in catalogue` : 'Manage your catalogue'}</p>
        </div>
        <Link to="/admin/products/new" className="btn-primary"><Plus size={18} /> Add product</Link>
      </div>

      <div className="card grid gap-3 p-4 md:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
        <div className="relative">
          <Search size={18} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
          <input className="input pl-10" placeholder="Search name, brand or SKU" value={filters.search} onChange={setFilter('search')} />
        </div>
        <select className="input" value={filters.category} onChange={setFilter('category')} aria-label="Category">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
        <select className="input" value={filters.status} onChange={setFilter('status')} aria-label="Status">
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <select className="input" value={filters.stockStatus} onChange={setFilter('stockStatus')} aria-label="Stock">
          <option value="">Any stock</option>
          <option value="in">In stock</option>
          <option value="low">Low stock</option>
          <option value="out">Out of stock</option>
        </select>
        <select className="input" value={filters.sort} onChange={setFilter('sort')} aria-label="Sort">
          <option value="newest">Newest</option>
          <option value="name">Name</option>
          <option value="price_asc">Price ↑</option>
          <option value="price_desc">Price ↓</option>
          <option value="popular">Best selling</option>
        </select>
      </div>

      {!data ? (
        <PageLoader />
      ) : data.products.length === 0 ? (
        <div className="card"><EmptyState title="No products found" message="Try changing the filters or add a new product." action={<Link to="/admin/products/new" className="btn-primary"><Plus size={16} /> Add product</Link>} /></div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr><th>Product</th><th>SKU</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th className="text-right">Actions</th></tr>
              </thead>
              <tbody>
                {data.products.map((p) => {
                  const s = stockInfo(p);
                  return (
                    <tr key={p._id}>
                      <td>
                        <div className="flex min-w-56 items-center gap-3">
                          <SmartImage src={p.images[0]?.url} alt={p.name} className="h-12 w-12 shrink-0 rounded-lg" iconSize={14} />
                          <div className="min-w-0">
                            <p className="line-clamp-1 font-medium text-ink-900">{p.name}</p>
                            <p className="text-xs text-slate-500">{p.brand}</p>
                          </div>
                        </div>
                      </td>
                      <td className="font-mono text-xs text-slate-500">{p.sku}</td>
                      <td className="text-slate-600">{p.category?.name}</td>
                      <td>
                        <p className="font-medium">{formatPrice(p.finalPrice)}</p>
                        {p.discountPrice > 0 && <p className="text-xs text-slate-400 line-through">{formatPrice(p.price)}</p>}
                      </td>
                      <td><span className={`badge ${s.tone}`}>{p.stock}</span></td>
                      <td>
                        <span className={`badge ${p.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>{p.isActive ? 'Active' : 'Inactive'}</span>
                        {p.isFeatured && <span className="badge ml-1 bg-accent-100 text-accent-700">Featured</span>}
                      </td>
                      <td>
                        <div className="flex justify-end gap-1">
                          <button onClick={() => setViewing(p)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-ink-900" title="View"><Eye size={17} /></button>
                          <Link to={`/admin/products/${p._id}/edit`} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-accent-600" title="Edit"><Pencil size={17} /></Link>
                          <button onClick={() => { setToDelete(p); setDeleteText(''); }} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600" title="Delete"><Trash2 size={17} /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-100 p-4"><Pagination page={data.page} pages={data.pages} onChange={setPage} /></div>
        </div>
      )}

      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title="Product details" size="max-w-2xl">
        {viewing && (
          <div className="space-y-5">
            <div className="flex gap-3 overflow-x-auto">
              {viewing.images.map((img) => <SmartImage key={img.url} src={img.url} alt="" className="h-28 w-28 shrink-0 rounded-xl" />)}
            </div>
            <div>
              <h3 className="text-xl font-bold text-ink-900">{viewing.name}</h3>
              <p className="text-sm text-slate-500">{viewing.brand} · SKU {viewing.sku} · {viewing.category?.name}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              {[['Price', formatPrice(viewing.price)], ['Discount', viewing.discountPrice ? formatPrice(viewing.discountPrice) : '—'], ['Stock', viewing.stock], ['Sold', viewing.sold]].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{k}</p><p className="font-semibold text-ink-900">{v}</p></div>
              ))}
            </div>
            <p className="text-sm whitespace-pre-line text-slate-600">{viewing.description}</p>
            {viewing.specifications.length > 0 && (
              <table className="w-full text-sm">
                <tbody>{viewing.specifications.map((s) => <tr key={s.key} className="border-b border-slate-100"><th className="py-2 text-left font-medium text-slate-500">{s.key}</th><td className="py-2">{s.value}</td></tr>)}</tbody>
              </table>
            )}
            <p className="text-xs text-slate-400">Created {formatDate(viewing.createdAt, true)} · Updated {formatDate(viewing.updatedAt, true)}</p>
            <div className="flex justify-end gap-2">
              <a href={`/products/${viewing.slug}`} target="_blank" rel="noreferrer" className="btn-outline">View in store</a>
              <Link to={`/admin/products/${viewing._id}/edit`} className="btn-primary"><Pencil size={16} /> Edit</Link>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete product?"
        message={`"${toDelete?.name}" will be permanently removed from the catalogue and from customer carts. Existing orders are not affected.`}
        confirmLabel="Delete permanently"
        loading={deleting}
        disabled={deleteText !== 'DELETE'}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        <label className="mt-4 block text-xs text-slate-500">
          Type <span className="font-mono font-bold text-red-600">DELETE</span> to confirm
          <input className="input mt-1" value={deleteText} onChange={(e) => setDeleteText(e.target.value)} autoFocus />
        </label>
      </ConfirmDialog>
    </div>
  );
}
