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
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-ink-200/70 bg-surface-elevated transition duration-300 hover:border-ink-300 hover:bg-white">
      <Link to={link} className="relative block aspect-square overflow-hidden bg-ink-100">
        <SmartImage
          src={productImage(product)}
          alt={product.name}
          className={`h-full w-full transition-transform duration-700 group-hover:scale-[1.04] ${outOfStock ? 'opacity-60 grayscale' : ''}`}
        />
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {product.discountPercent > 0 && (
            <span className="badge bg-accent-500 text-white">-{product.discountPercent}%</span>
          )}
          {product.isFeatured && <span className="badge bg-ink-900 text-white">Featured</span>}
        </div>
        {outOfStock && (
          <div className="absolute inset-0 grid place-items-center bg-ink-950/35">
            <span className="rounded-md bg-white px-3 py-1.5 text-[11px] font-bold tracking-wider text-red-600 uppercase">
              Out of stock
            </span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] sm:text-xs">
          <span className="truncate font-medium text-ink-400">{product.category?.name || product.brand}</span>
          <span className={`shrink-0 rounded-md px-1.5 py-0.5 font-semibold ${stock.tone}`}>{stock.label}</span>
        </div>
        <Link
          to={link}
          className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold tracking-tight text-ink-900 transition-colors hover:text-accent-600 sm:min-h-[2.75rem] sm:text-[0.95rem]"
        >
          {product.name}
        </Link>
        <p className="mt-1 line-clamp-2 hidden text-xs text-ink-500 sm:block">{product.shortDescription}</p>

        <div className="mt-3 flex flex-wrap items-baseline gap-2">
          <span className="text-base font-bold tracking-tight text-ink-900 sm:text-lg">{formatPrice(product.finalPrice)}</span>
          {product.discountPrice > 0 && (
            <span className="text-xs text-ink-400 line-through sm:text-sm">{formatPrice(product.price)}</span>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Link to={link} className="btn-outline btn-sm !py-2.5">
            <Eye size={14} /> Details
          </Link>
          <button onClick={handleAdd} disabled={outOfStock || adding} className="btn-primary btn-sm !py-2.5">
            {adding ? <Spinner size={14} /> : <ShoppingCart size={14} />} {outOfStock ? 'Sold out' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-ink-200/70 bg-surface-elevated">
      <div className="aspect-square animate-pulse bg-ink-200/80" />
      <div className="space-y-3 p-4">
        <div className="h-3 w-1/3 animate-pulse rounded bg-ink-200" />
        <div className="h-4 w-full animate-pulse rounded bg-ink-200" />
        <div className="h-5 w-1/2 animate-pulse rounded bg-ink-200" />
        <div className="h-9 w-full animate-pulse rounded-xl bg-ink-200" />
      </div>
    </div>
  );
}
