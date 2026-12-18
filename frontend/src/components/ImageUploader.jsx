import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { ImagePlus, Link2, Star, X } from 'lucide-react';
import { getErrorMessage } from '../services/api';
import { uploadService } from '../services';
import SmartImage from './SmartImage';
import { Spinner } from './ui';

/** Manages a list of `{ url, publicId }` images via file upload or pasted URL. */
export default function ImageUploader({ images, onChange, max = 8, folder = 'products' }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [url, setUrl] = useState('');

  const handleFiles = async (files) => {
    const list = [...files].slice(0, max - images.length);
    if (!list.length) return toast.error(`You can add up to ${max} images`);
    const tooBig = list.find((f) => f.size > 5 * 1024 * 1024);
    if (tooBig) return toast.error(`${tooBig.name} is larger than 5 MB`);
    setUploading(true);
    try {
      const res = await uploadService.images(list, folder);
      onChange([...images, ...res.images]);
      toast.success(`${res.images.length} image(s) uploaded`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const addUrl = () => {
    const value = url.trim();
    if (!/^https?:\/\/\S+$/i.test(value)) return toast.error('Please enter a valid image URL');
    if (images.length >= max) return toast.error(`You can add up to ${max} images`);
    onChange([...images, { url: value, publicId: '' }]);
    setUrl('');
  };

  const makePrimary = (i) => onChange([images[i], ...images.filter((_, idx) => idx !== i)]);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {images.map((img, i) => (
          <div key={img.url} className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200">
            <SmartImage src={img.url} alt="" className="h-full w-full" iconSize={18} />
            {i === 0 && <span className="badge absolute bottom-1.5 left-1.5 bg-ink-900 text-white">Primary</span>}
            <div className="absolute inset-0 flex items-start justify-end gap-1 bg-ink-950/0 p-1.5 opacity-0 transition group-hover:bg-ink-950/30 group-hover:opacity-100">
              {i !== 0 && (
                <button type="button" onClick={() => makePrimary(i)} className="rounded-md bg-white p-1 text-accent-600 shadow" title="Make primary"><Star size={14} /></button>
              )}
              <button type="button" onClick={() => onChange(images.filter((_, idx) => idx !== i))} className="rounded-md bg-white p-1 text-red-600 shadow" title="Remove"><X size={14} /></button>
            </div>
          </div>
        ))}
        {images.length < max && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); handleFiles(e.dataTransfer.files); }}
            disabled={uploading}
            className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-slate-300 text-slate-500 transition hover:border-accent-500 hover:text-accent-600"
          >
            {uploading ? <Spinner size={22} /> : <ImagePlus size={22} />}
            <span className="text-xs font-medium">{uploading ? 'Uploading...' : 'Upload'}</span>
          </button>
        )}
      </div>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden onChange={(e) => handleFiles(e.target.files)} />
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Link2 size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="…or paste an image URL" value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addUrl())} />
        </div>
        <button type="button" onClick={addUrl} className="btn-outline">Add</button>
      </div>
      <p className="text-xs text-slate-400">JPEG, PNG, WEBP or GIF up to 5 MB. The first image is shown as the primary image.</p>
    </div>
  );
}
