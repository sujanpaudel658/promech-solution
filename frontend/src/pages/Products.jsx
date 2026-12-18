import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { PackageSearch, Search, SlidersHorizontal, X } from 'lucide-react';
import ProductCard, { ProductCardSkeleton } from '../components/ProductCard';
import { EmptyState, Pagination } from '../components/ui';
import useDebounce from '../hooks/useDebounce';
import useDocumentTitle from '../hooks/useDocumentTitle';
import useLiveUpdates, { CATALOG_EVENTS } from '../hooks/useLiveUpdates';
import { getErrorMessage } from '../services/api';
import { categoryService, productService } from '../services';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'popular', label: 'Most popular' },
];

export default function Products() {
  useDocumentTitle('Shop');
  const [params, setParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [result, setResult] = useState({ products: [], total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const [search, setSearch] = useState(params.get('search') || '');
  const [minPrice, setMinPrice] = useState(params.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(params.get('maxPrice') || '');
  const debouncedSearch = useDebounce(search);
  const debouncedMin = useDebounce(minPrice, 600);
  const debouncedMax = useDebounce(maxPrice, 600);

  const page = Number(params.get('page')) || 1;
  const category = params.get('category') || '';
  const sort = params.get('sort') || 'newest';
  const inStock = params.get('inStock') === 'true';
  const onSale = params.get('onSale') === 'true';
  const featured = params.get('featured') === 'true';

  const update = (changes, resetPage = true) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v === '' || v === false || v == null ? next.delete(k) : next.set(k, String(v))));
    if (resetPage) next.delete('page');
    setParams(next);
  };

  const loadCategories = useCallback(() => {
    categoryService.list().then((r) => setCategories(r.categories)).catch(() => {});
  }, []);
  useEffect(loadCategories, [loadCategories]);

  const urlSearch = params.get('search') || '';
  const pushedSearch = useRef(urlSearch);

  // Sync the box when the search changes from outside this page (e.g. the navbar search).
  useEffect(() => {
    if (urlSearch !== pushedSearch.current) {
      pushedSearch.current = urlSearch;
      setSearch(urlSearch);
    }
  }, [urlSearch]);

  useEffect(() => {
    const value = debouncedSearch.trim();
    if (value !== urlSearch) {
      pushedSearch.current = value;
      update({ search: value });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  useEffect(() => {
    // Ignore accidental "0" from mobile number inputs so the catalogue is not filtered empty.
    const nextMin = debouncedMin === '0' ? '' : debouncedMin;
    const nextMax = debouncedMax === '0' ? '' : debouncedMax;
    if ((params.get('minPrice') || '') !== nextMin || (params.get('maxPrice') || '') !== nextMax) {
      update({ minPrice: nextMin, maxPrice: nextMax });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedMin, debouncedMax]);

  const loadProducts = useCallback(
    (silent = false) => {
      if (!silent) setLoading(true);
      const query = Object.fromEntries(params.entries());
      productService
        .list({ limit: 12, ...query })
        .then(setResult)
        .catch((err) => !silent && toast.error(getErrorMessage(err)))
        .finally(() => setLoading(false));
    },
    [params],
  );
  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Products added, edited or removed by the admin show up without a page reload.
  useLiveUpdates(CATALOG_EVENTS, () => {
    loadProducts(true);
    loadCategories();
  });

  const activeCategory = categories.find((c) => c._id === category);
  const hasFilters = category || inStock || onSale || featured || params.get('search') || params.get('minPrice') || params.get('maxPrice');

  const clearAll = () => {
    setSearch('');
    setMinPrice('');
    setMaxPrice('');
    setParams(sort !== 'newest' ? { sort } : {});
  };

  const filters = (
    <div className="space-y-7">
      <div>
        <h4 className="mb-3 text-sm font-semibold text-ink-900">Categories</h4>
        <ul className="space-y-1">
          <li>
            <button onClick={() => update({ category: '' })} className={`w-full rounded-lg px-3 py-2 text-left text-sm transition ${!category ? 'bg-ink-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
              All categories
            </button>
          </li>
          {categories.map((c) => (
            <li key={c._id}>
              <button
                onClick={() => update({ category: c._id })}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition ${category === c._id ? 'bg-ink-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                {c.name}
                <span className={`text-xs ${category === c._id ? 'text-ink-200' : 'text-slate-400'}`}>{c.productCount}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h4 className="mb-3 text-sm font-semibold text-ink-900">Price range (Rs.)</h4>
        <div className="flex items-center gap-2">
          <input type="number" min="0" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder="Min" className="input" aria-label="Minimum price" />
          <span className="text-slate-400">–</span>
          <input type="number" min="0" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="Max" className="input" aria-label="Maximum price" />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {[[0, 2000], [2000, 10000], [10000, 50000], [50000, '']].map(([a, b]) => (
            <button key={`${a}-${b}`} onClick={() => { setMinPrice(a ? String(a) : ''); setMaxPrice(b ? String(b) : ''); }} className="rounded-full border border-slate-200 px-3 py-1 text-xs text-slate-600 hover:border-accent-500 hover:text-accent-600">
              {b ? `${a.toLocaleString()} - ${b.toLocaleString()}` : `${a.toLocaleString()}+`}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <h4 className="text-sm font-semibold text-ink-900">Availability</h4>
        {[
          ['inStock', inStock, 'In stock only'],
          ['onSale', onSale, 'On sale'],
          ['featured', featured, 'Featured'],
        ].map(([key, checked, label]) => (
          <label key={key} className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-600">
            <input type="checkbox" checked={checked} onChange={(e) => update({ [key]: e.target.checked })} className="h-4 w-4 rounded accent-accent-500" />
            {label}
          </label>
        ))}
      </div>

      {hasFilters && (
        <button onClick={clearAll} className="btn-outline w-full">
          <X size={16} /> Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <div>
      <section className="bg-ink-900 py-10 text-white">
        <div className="container-x">
          <p className="text-sm text-ink-300">Home / Shop{activeCategory ? ` / ${activeCategory.name}` : ''}</p>
          <h1 className="mt-2 text-3xl font-bold">{activeCategory?.name || (onSale ? 'Special Offers' : 'All Products')}</h1>
          {activeCategory?.description && <p className="mt-2 max-w-2xl text-ink-200">{activeCategory.description}</p>}
        </div>
      </section>

      <div className="container-x grid gap-8 py-10 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">
          <div className="card sticky top-28 p-5">{filters}</div>
        </aside>

        {showFilters && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 bg-ink-950/50" onClick={() => setShowFilters(false)} />
            <div className="absolute inset-y-0 left-0 w-80 max-w-[85vw] overflow-y-auto bg-white p-6 shadow-2xl animate-fade-in">
              <div className="mb-6 flex items-center justify-between">
                <h3 className="text-lg font-semibold">Filters</h3>
                <button onClick={() => setShowFilters(false)} aria-label="Close filters"><X /></button>
              </div>
              {filters}
            </div>
          </div>
        )}

        <div>
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search size={18} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products by name, brand or SKU..." className="input pl-10" aria-label="Search products" />
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowFilters(true)} className="btn-outline lg:hidden">
                <SlidersHorizontal size={16} /> Filters
              </button>
              <select value={sort} onChange={(e) => update({ sort: e.target.value === 'newest' ? '' : e.target.value })} className="input sm:w-52" aria-label="Sort products">
                {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>

          <p className="mb-4 text-sm text-slate-500">
            {loading ? 'Loading products...' : `Showing ${result.products.length} of ${result.total} products`}
          </p>

          {loading ? (
            <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 sm:gap-6 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => <ProductCardSkeleton key={i} />)}
            </div>
          ) : result.products.length === 0 ? (
            <div className="card">
              <EmptyState icon={PackageSearch} title="No products found" message="Try adjusting your search or filters to find what you are looking for." action={<button onClick={clearAll} className="btn-primary">Clear filters</button>} />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 sm:gap-6 xl:grid-cols-3">
              {result.products.map((p) => <ProductCard key={p._id} product={p} />)}
            </div>
          )}

          <div className="mt-10">
            <Pagination page={page} pages={result.pages} onChange={(p) => { update({ page: p }, false); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
          </div>
        </div>
      </div>
    </div>
  );
}
