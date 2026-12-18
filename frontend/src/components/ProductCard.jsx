import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, ShoppingCart } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatPrice, productImage, stockInfo } from '../utils/format';
import SmartImage from './SmartImage';
import { Spinner } from './ui';

export default function ProductCard({ product }) {
  const { addItem } = useCart();
  const [adding, setAdding] = useState(false);
  const outOfStock = product.stock === 0;
  const stock = stockInfo(product);
  const link = `/products/${product.slug || product._id}`;

  const handleAdd = async () => {
    setAdding(true);
    await addItem(product, 1);
    setAdding(false);
  };

  return (
    <article className="group card relative flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-ink-900/10">
      <Link to={link} className="relative block aspect-square overflow-hidden bg-slate-100">
        <SmartImage
          src={productImage(product)}
          alt={product.name}
          className={`h-full w-full transition-transform duration-500 group-hover:scale-105 ${outOfStock ? 'opacity-60 grayscale' : ''}`}
        />
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {product.discountPercent > 0 && <span className="badge bg-accent-500 text-white shadow">-{product.discountPercent}%</span>}
          {product.isFeatured && <span className="badge bg-ink-900 text-white">Featured</span>}
        </div>
        {outOfStock && (
          <div className="absolute inset-0 grid place-items-center bg-ink-950/30">
            <span className="rounded-md bg-white px-3 py-1.5 text-xs font-bold tracking-wider text-red-600 uppercase shadow">Out of stock</span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1 flex items-center justify-between gap-2 text-xs">
          <span className="truncate font-medium text-slate-400">{product.category?.name || product.brand}</span>
          <span className={`shrink-0 rounded px-1.5 py-0.5 font-semibold ${stock.tone}`}>{stock.label}</span>
        </div>
        <Link to={link} className="line-clamp-2 min-h-[2.75rem] font-semibold text-ink-900 transition-colors hover:text-accent-600">
          {product.name}
        </Link>
        <p className="mt-1 line-clamp-2 text-xs text-slate-500">{product.shortDescription}</p>

        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-lg font-bold text-ink-900">{formatPrice(product.finalPrice)}</span>
          {product.discountPrice > 0 && <span className="text-sm text-slate-400 line-through">{formatPrice(product.price)}</span>}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <Link to={link} className="btn-outline btn-sm">
            <Eye size={14} /> Details
          </Link>
          <button onClick={handleAdd} disabled={outOfStock || adding} className="btn-primary btn-sm">
            {adding ? <Spinner size={14} /> : <ShoppingCart size={14} />} {outOfStock ? 'Sold out' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="card overflow-hidden">
      <div className="aspect-square animate-pulse bg-slate-200" />
      <div className="space-y-3 p-4">
        <div className="h-3 w-1/3 animate-pulse rounded bg-slate-200" />
        <div className="h-4 w-full animate-pulse rounded bg-slate-200" />
        <div className="h-5 w-1/2 animate-pulse rounded bg-slate-200" />
        <div className="h-8 w-full animate-pulse rounded bg-slate-200" />
      </div>
    </div>
  );
}
