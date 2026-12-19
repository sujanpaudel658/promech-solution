import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Heart } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { EmptyState, PageLoader } from '../components/ui';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { getErrorMessage } from '../services/api';
import { wishlistService } from '../services';

export default function Wishlist() {
  useDocumentTitle('Wishlist');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    wishlistService
      .list()
      .then((r) => setProducts(r.products))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const remove = async (id) => {
    try {
      await wishlistService.remove(id);
      setProducts((list) => list.filter((p) => p._id !== id));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="container-x py-12">
      <h1 className="text-3xl font-bold text-ink-900">Wishlist</h1>
      <p className="mt-2 text-slate-500">Products you saved for later.</p>
      {products.length === 0 ? (
        <div className="card mt-8">
          <EmptyState icon={Heart} title="No saved products" message="Save items from a product page to find them here." action={<Link to="/products" className="btn-primary">Browse products</Link>} />
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <div key={product._id} className="space-y-2">
              <ProductCard product={product} />
              <button onClick={() => remove(product._id)} className="btn-outline w-full">Remove</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
