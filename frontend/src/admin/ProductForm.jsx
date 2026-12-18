import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Plus, Save, Trash2 } from 'lucide-react';
import ImageUploader from '../components/ImageUploader';
import { FormField, PageLoader, Spinner } from '../components/ui';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { getErrorMessage } from '../services/api';
import { categoryService, productService } from '../services';

const EMPTY = {
  name: '',
  description: '',
  shortDescription: '',
  category: '',
  brand: '',
  price: '',
  discountPrice: '',
  stock: '',
  lowStockThreshold: 5,
  sku: '',
  images: [],
  specifications: [{ key: '', value: '' }],
  isActive: true,
  isFeatured: false,
};

const validate = (f) => {
  const e = {};
  if (f.name.trim().length < 2) e.name = 'Product name is required';
  if (f.description.trim().length < 10) e.description = 'Description must be at least 10 characters';
  if (!f.category) e.category = 'Please choose a category';
  if (f.price === '' || Number(f.price) < 0) e.price = 'Enter a valid price';
  if (f.discountPrice !== '' && Number(f.discountPrice) > 0 && Number(f.discountPrice) >= Number(f.price)) {
    e.discountPrice = 'Discount price must be lower than the price';
  }
  if (f.stock === '' || !Number.isInteger(Number(f.stock)) || Number(f.stock) < 0) e.stock = 'Enter a whole number ≥ 0';
  if (f.sku && !/^[A-Za-z0-9-_]+$/.test(f.sku)) e.sku = 'Letters, numbers, - and _ only';
  if (!f.images?.length) e.images = 'Add at least one product image';
  return e;
};

export default function ProductForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  useDocumentTitle(isEdit ? 'Edit product' : 'Add product');
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [categories, setCategories] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    categoryService.list().then((r) => setCategories(r.categories)).catch(() => {});
    if (!isEdit) return;
    productService
      .get(id)
      .then(({ product: p }) =>
        setForm({
          name: p.name,
          description: p.description,
          shortDescription: p.shortDescription || '',
          category: p.category?._id || '',
          brand: p.brand || '',
          price: p.price,
          discountPrice: p.discountPrice || '',
          stock: p.stock,
          lowStockThreshold: p.lowStockThreshold ?? 5,
          sku: p.sku || '',
          images: p.images || [],
          specifications: p.specifications?.length ? p.specifications : [{ key: '', value: '' }],
          isActive: p.isActive,
          isFeatured: p.isFeatured,
        }),
      )
      .catch((err) => {
        toast.error(getErrorMessage(err));
        navigate('/admin/products');
      })
      .finally(() => setLoading(false));
  }, [id, isEdit, navigate]);

  if (loading) return <PageLoader />;

  const set = (k) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [k]: value }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const setSpec = (i, k, v) => setForm((f) => ({ ...f, specifications: f.specifications.map((s, idx) => (idx === i ? { ...s, [k]: v } : s)) }));

  const submit = async (e) => {
    e.preventDefault();
    const v = validate(form);
    setErrors(v);
    if (Object.keys(v).length) return toast.error('Please fix the highlighted fields');

    const payload = {
      ...form,
      name: form.name.trim(),
      price: Number(form.price),
      discountPrice: form.discountPrice === '' ? 0 : Number(form.discountPrice),
      stock: Number(form.stock),
      lowStockThreshold: Number(form.lowStockThreshold) || 0,
      sku: form.sku.trim(),
      specifications: form.specifications.filter((s) => s.key.trim() && s.value.trim()),
    };

    setSaving(true);
    try {
      if (isEdit) await productService.update(id, payload);
      else await productService.create(payload);
      toast.success(isEdit ? 'Product updated' : 'Product created');
      navigate('/admin/products');
    } catch (err) {
      toast.error(getErrorMessage(err));
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link to="/admin/products" className="mb-1 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-ink-900"><ArrowLeft size={16} /> Back to products</Link>
          <h1 className="text-2xl font-bold text-ink-900">{isEdit ? 'Edit product' : 'Add new product'}</h1>
        </div>
        <button className="btn-primary" disabled={saving}>{saving ? <Spinner size={18} /> : <Save size={18} />} {isEdit ? 'Save changes' : 'Create product'}</button>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <section className="card space-y-4 p-6">
            <h2 className="font-semibold text-ink-900">Basic information</h2>
            <FormField label="Product name *" error={errors.name}><input className="input" value={form.name} onChange={set('name')} /></FormField>
            <FormField label="Short description" hint="Shown on product cards (max 300 characters)"><input className="input" maxLength={300} value={form.shortDescription} onChange={set('shortDescription')} /></FormField>
            <FormField label="Full description *" error={errors.description}><textarea className="input min-h-40" value={form.description} onChange={set('description')} /></FormField>
          </section>

          <section className="card space-y-4 p-6">
            <h2 className="font-semibold text-ink-900">Images *</h2>
            <ImageUploader
              images={form.images}
              onChange={(images) => {
                setForm((f) => ({ ...f, images }));
                if (errors.images) setErrors((er) => ({ ...er, images: undefined }));
              }}
            />
            {errors.images && <p className="text-sm text-red-600">{errors.images}</p>}
          </section>

          <section className="card space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-ink-900">Specifications</h2>
              <button type="button" onClick={() => setForm((f) => ({ ...f, specifications: [...f.specifications, { key: '', value: '' }] }))} className="btn-outline btn-sm"><Plus size={14} /> Add row</button>
            </div>
            {form.specifications.map((s, i) => (
              <div key={i} className="flex gap-2">
                <input className="input" placeholder="e.g. Power" value={s.key} onChange={(e) => setSpec(i, 'key', e.target.value)} />
                <input className="input" placeholder="e.g. 550 W" value={s.value} onChange={(e) => setSpec(i, 'value', e.target.value)} />
                <button type="button" onClick={() => setForm((f) => ({ ...f, specifications: f.specifications.filter((_, idx) => idx !== i) }))} className="rounded-lg px-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Remove specification"><Trash2 size={17} /></button>
              </div>
            ))}
          </section>
        </div>

        <div className="space-y-6">
          <section className="card space-y-4 p-6">
            <h2 className="font-semibold text-ink-900">Organisation</h2>
            <FormField label="Category *" error={errors.category}>
              <select className="input" value={form.category} onChange={set('category')}>
                <option value="">Select category</option>
                {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </FormField>
            <FormField label="Brand"><input className="input" value={form.brand} onChange={set('brand')} /></FormField>
            <FormField label="SKU / product code" error={errors.sku} hint="Leave blank to auto-generate"><input className="input font-mono uppercase" value={form.sku} onChange={set('sku')} /></FormField>
          </section>

          <section className="card space-y-4 p-6">
            <h2 className="font-semibold text-ink-900">Pricing (Rs.)</h2>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Price *" error={errors.price}><input type="number" min="0" step="0.01" className="input" value={form.price} onChange={set('price')} /></FormField>
              <FormField label="Discount price" error={errors.discountPrice}><input type="number" min="0" step="0.01" className="input" value={form.discountPrice} onChange={set('discountPrice')} /></FormField>
            </div>
            {Number(form.discountPrice) > 0 && Number(form.price) > Number(form.discountPrice) && (
              <p className="text-xs font-medium text-emerald-600">
                Customers pay Rs. {Number(form.discountPrice).toLocaleString('en-IN')} instead of Rs. {Number(form.price).toLocaleString('en-IN')} ({Math.min(99, Math.max(1, Math.round(((form.price - form.discountPrice) / form.price) * 100)))}% off)
              </p>
            )}
          </section>

          <section className="card space-y-4 p-6">
            <h2 className="font-semibold text-ink-900">Inventory</h2>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Stock quantity *" error={errors.stock}><input type="number" min="0" step="1" className="input" value={form.stock} onChange={set('stock')} /></FormField>
              <FormField label="Low-stock alert at"><input type="number" min="0" step="1" className="input" value={form.lowStockThreshold} onChange={set('lowStockThreshold')} /></FormField>
            </div>
          </section>

          <section className="card space-y-3 p-6">
            <h2 className="font-semibold text-ink-900">Status</h2>
            <label className="flex cursor-pointer items-center justify-between rounded-lg bg-slate-50 px-4 py-3 text-sm">
              <span><span className="font-medium text-ink-900">Active</span><span className="block text-xs text-slate-500">Visible to customers in the store</span></span>
              <input type="checkbox" className="h-5 w-5 accent-accent-500" checked={form.isActive} onChange={set('isActive')} />
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-lg bg-slate-50 px-4 py-3 text-sm">
              <span><span className="font-medium text-ink-900">Featured</span><span className="block text-xs text-slate-500">Highlighted on the homepage</span></span>
              <input type="checkbox" className="h-5 w-5 accent-accent-500" checked={form.isFeatured} onChange={set('isFeatured')} />
            </label>
          </section>
        </div>
      </div>
    </form>
  );
}
