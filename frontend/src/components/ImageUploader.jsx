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
      const uploaded = (res.images || []).filter((img) => img?.url);
      if (!uploaded.length) throw new Error('Upload finished but no image URL was returned');
      onChange([...images, ...uploaded]);
      toast.success(`${uploaded.length} image(s) added`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Image upload failed. Try JPEG or PNG under 5 MB.'));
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
    toast.success('Image URL added');
  };

  const makePrimary = (i) => onChange([images[i], ...images.filter((_, idx) => idx !== i)]);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {images.map((img, i) => (
          <div key={`${img.url}-${i}`} className="group relative aspect-square overflow-hidden rounded-xl border border-ink-200 bg-ink-50">
            <SmartImage src={img.url} alt="" className="h-full w-full" iconSize={18} />
            {i === 0 && <span className="badge absolute bottom-1.5 left-1.5 bg-ink-900 text-white">Primary</span>}
            <div className="absolute inset-0 flex items-start justify-end gap-1 bg-ink-950/0 p-1.5 opacity-100 transition sm:opacity-0 sm:group-hover:bg-ink-950/30 sm:group-hover:opacity-100">
              {i !== 0 && (
                <button type="button" onClick={() => makePrimary(i)} className="rounded-md bg-white p-1.5 text-accent-600 shadow" title="Make primary"><Star size={14} /></button>
              )}
              <button type="button" onClick={() => onChange(images.filter((_, idx) => idx !== i))} className="rounded-md bg-white p-1.5 text-red-600 shadow" title="Remove"><X size={14} /></button>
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
            className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-ink-300 text-ink-500 transition hover:border-accent-500 hover:text-accent-600 disabled:opacity-60"
          >
            {uploading ? <Spinner size={22} /> : <ImagePlus size={22} />}
            <span className="text-xs font-medium">{uploading ? 'Uploading…' : 'Upload'}</span>
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif"
        multiple
        hidden
        onChange={(e) => handleFiles(e.target.files)}
      />
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Link2 size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-ink-400" />
          <input
            className="input pl-9"
            placeholder="…or paste an image URL (https://…)"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addUrl())}
          />
        </div>
        <button type="button" onClick={addUrl} className="btn-outline sm:shrink-0">Add URL</button>
      </div>
      <p className="text-xs text-ink-400">
        JPEG, PNG, WEBP or GIF up to 5 MB. The first image is the primary storefront photo.
        {images.length === 0 && ' Add at least one image so customers can see the product.'}
      </p>
    </div>
  );
}
