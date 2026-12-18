import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FolderTree, Pencil, Plus, Trash2 } from 'lucide-react';
import ImageUploader from '../components/ImageUploader';
import SmartImage from '../components/SmartImage';
import { ConfirmDialog, EmptyState, FormField, Modal, PageLoader, Spinner } from '../components/ui';
import useDocumentTitle from '../hooks/useDocumentTitle';
import useLiveUpdates, { CATALOG_EVENTS } from '../hooks/useLiveUpdates';
import { getErrorMessage } from '../services/api';
import { categoryService } from '../services';
import { formatDate } from '../utils/format';

const EMPTY = { name: '', description: '', image: '' };

export default function Categories() {
  useDocumentTitle('Categories');
  const [categories, setCategories] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    categoryService.list().then((r) => setCategories(r.categories)).catch((err) => toast.error(getErrorMessage(err)));
  }, []);
  useEffect(load, [load]);
  useLiveUpdates(CATALOG_EVENTS, load);

  const openForm = (cat) => {
    setEditing(cat || 'new');
    setForm(cat ? { name: cat.name, description: cat.description || '', image: cat.image || '' } : EMPTY);
  };

  const save = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) return toast.error('Category name must be at least 2 characters');
    setSaving(true);
    try {
      if (editing === 'new') await categoryService.create(form);
      else await categoryService.update(editing._id, form);
      toast.success(editing === 'new' ? 'Category created' : 'Category updated');
      setEditing(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await categoryService.remove(toDelete._id);
      toast.success('Category deleted');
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
          <h1 className="text-2xl font-bold text-ink-900">Categories</h1>
          <p className="text-sm text-slate-500">Organise your catalogue into categories.</p>
        </div>
        <button onClick={() => openForm(null)} className="btn-primary"><Plus size={18} /> Add category</button>
      </div>

      {!categories ? (
        <PageLoader />
      ) : categories.length === 0 ? (
        <div className="card"><EmptyState icon={FolderTree} title="No categories yet" action={<button onClick={() => openForm(null)} className="btn-primary">Add category</button>} /></div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map((c) => (
            <div key={c._id} className="card flex gap-4 p-4 transition hover:shadow-md">
              <SmartImage src={c.image} alt={c.name} className="h-20 w-20 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-ink-900">{c.name}</h3>
                <p className="line-clamp-2 text-xs text-slate-500">{c.description || 'No description'}</p>
                <p className="mt-1 text-xs text-slate-400">{c.productCount} products · Created {formatDate(c.createdAt)}</p>
              </div>
              <div className="flex flex-col gap-1">
                <button onClick={() => openForm(c)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-accent-600" title="Edit"><Pencil size={16} /></button>
                <button onClick={() => setToDelete(c)} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600" title="Delete"><Trash2 size={16} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(editing)} onClose={() => !saving && setEditing(null)} title={editing === 'new' ? 'Add category' : 'Edit category'}>
        <form onSubmit={save} className="space-y-4">
          <FormField label="Name *"><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus /></FormField>
          <FormField label="Description"><textarea className="input min-h-24" maxLength={500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></FormField>
          <FormField label="Image">
            <ImageUploader folder="categories" max={1} images={form.image ? [{ url: form.image }] : []} onChange={(imgs) => setForm({ ...form, image: imgs[0]?.url || '' })} />
          </FormField>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" className="btn-outline" onClick={() => setEditing(null)} disabled={saving}>Cancel</button>
            <button className="btn-primary" disabled={saving}>{saving && <Spinner size={16} />} Save</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete category?"
        message={toDelete?.productCount ? `"${toDelete.name}" still has ${toDelete.productCount} product(s). Move or delete them first.` : `"${toDelete?.name}" will be permanently deleted.`}
        disabled={toDelete?.productCount > 0}
        loading={deleting}
        onConfirm={remove}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
