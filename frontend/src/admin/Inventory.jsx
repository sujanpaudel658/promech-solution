import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { AlertTriangle, Boxes, Check, PackageX, Search, Wallet } from 'lucide-react';
import SmartImage from '../components/SmartImage';
import { EmptyState, PageLoader, Pagination, Spinner, StatCard } from '../components/ui';
import useDebounce from '../hooks/useDebounce';
import useDocumentTitle from '../hooks/useDocumentTitle';
import useLiveUpdates, { CATALOG_EVENTS } from '../hooks/useLiveUpdates';
import { getErrorMessage } from '../services/api';
import { adminService, productService } from '../services';
import { formatPrice, stockInfo } from '../utils/format';

function StockEditor({ product, onSaved }) {
  const [value, setValue] = useState(String(product.stock));
  const [saving, setSaving] = useState(false);
  const dirty = value !== String(product.stock);

  const save = async () => {
    const n = Number(value);
    if (!Number.isInteger(n) || n < 0) return toast.error('Stock must be a whole number ≥ 0');
    setSaving(true);
    try {
      const res = await productService.updateStock(product._id, { stock: n });
      toast.success(`Stock updated for ${product.name}`);
      onSaved(res.product);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <input type="number" min="0" step="1" value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && dirty && save()} className="input !w-24 !py-1.5" aria-label={`Stock for ${product.name}`} />
      <button onClick={save} disabled={!dirty || saving} className="btn-ink btn-sm !px-2.5" title="Save stock">
        {saving ? <Spinner size={14} /> : <Check size={14} />}
      </button>
    </div>
  );
}

export default function Inventory() {
  useDocumentTitle('Inventory');
  const [summary, setSummary] = useState(null);
  const [q, setQ] = useState('');
  const [stockStatus, setStockStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const search = useDebounce(q);

  const loadSummary = useCallback(() => adminService.inventory().then((r) => setSummary(r.summary)).catch(() => {}), []);
  const load = useCallback(() => {
    productService
      .adminList({ search, stockStatus, page, limit: 20, sort: 'name' })
      .then(setData)
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [search, stockStatus, page]);

  useEffect(() => { loadSummary(); }, [loadSummary]);
  useEffect(load, [load]);
  // Stock moves when customers order or cancel, so keep this page in step.
  useLiveUpdates(CATALOG_EVENTS, () => {
    load();
    loadSummary();
  });

  const onSaved = (p) => {
    setData((d) => ({ ...d, products: d.products.map((x) => (x._id === p._id ? { ...x, stock: p.stock } : x)) }));
    loadSummary();
  };

  const tabs = [['', 'All products'], ['low', 'Low stock'], ['out', 'Out of stock'], ['in', 'Healthy']];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Inventory</h1>
        <p className="text-sm text-slate-500">Monitor and update stock levels across your catalogue.</p>
      </div>

      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard icon={Boxes} label="Units in stock" value={summary.totalUnits.toLocaleString()} hint={`${summary.totalProducts} products`} />
          <StatCard icon={Wallet} label="Inventory value" value={formatPrice(summary.stockValue)} tone="green" />
          <StatCard icon={AlertTriangle} label="Low stock" value={summary.lowStock} tone="amber" />
          <StatCard icon={PackageX} label="Out of stock" value={summary.outOfStock} tone="red" />
        </div>
      )}

      <div className="card flex flex-col gap-3 p-4 md:flex-row md:items-center">
        <div className="flex gap-2 overflow-x-auto">
          {tabs.map(([v, l]) => (
            <button key={v || 'all'} onClick={() => { setStockStatus(v); setPage(1); }} className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition ${stockStatus === v ? 'bg-ink-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{l}</button>
          ))}
        </div>
        <div className="relative md:ml-auto md:w-72">
          <Search size={18} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
          <input className="input pl-10" placeholder="Search products" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        </div>
      </div>

      {!data ? (
        <PageLoader />
      ) : data.products.length === 0 ? (
        <div className="card"><EmptyState title="No products match" /></div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead><tr><th>Product</th><th>SKU</th><th>Unit price</th><th>Sold</th><th>Status</th><th>Alert at</th><th>Stock</th></tr></thead>
              <tbody>
                {data.products.map((p) => {
                  const s = stockInfo(p);
                  return (
                    <tr key={p._id}>
                      <td>
                        <div className="flex min-w-52 items-center gap-3">
                          <SmartImage src={p.images[0]?.url} alt={p.name} className="h-10 w-10 shrink-0 rounded-lg" iconSize={14} />
                          <p className="line-clamp-1 font-medium text-ink-900">{p.name}</p>
                        </div>
                      </td>
                      <td className="font-mono text-xs text-slate-500">{p.sku}</td>
                      <td className="whitespace-nowrap">{formatPrice(p.finalPrice)}</td>
                      <td>{p.sold}</td>
                      <td><span className={`badge whitespace-nowrap ${s.tone}`}>{s.label}</span></td>
                      <td className="text-slate-500">{p.lowStockThreshold}</td>
                      <td><StockEditor key={`${p._id}-${p.stock}`} product={p} onSaved={onSaved} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-100 p-4"><Pagination page={data.page} pages={data.pages} onChange={setPage} /></div>
        </div>
      )}
    </div>
  );
}
