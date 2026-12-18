import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../services/api';
import { cartService, productService } from '../services';
import { calcDelivery } from '../utils/format';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);
const GUEST_KEY = 'promech_guest_cart';

const readGuest = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(GUEST_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((i) => i?.product?._id && i.quantity > 0) : [];
  } catch {
    return [];
  }
};
const writeGuest = (items) => localStorage.setItem(GUEST_KEY, JSON.stringify(items));

const snapshot = (p) => ({
  _id: p._id,
  name: p.name,
  slug: p.slug,
  images: p.images?.slice(0, 1) || [],
  price: p.price,
  discountPrice: p.discountPrice,
  finalPrice: p.finalPrice,
  stock: p.stock,
  sku: p.sku,
});

export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const isServer = user?.role === 'customer';
  const prevUserId = useRef(null);

  const applyServerCart = (cart) => {
    setItems(cart.items.map((i) => ({ product: i.product, quantity: i.quantity })));
    if (cart.adjusted) toast('Some cart items were updated to match current stock.', { icon: 'ℹ️' });
  };

  const refresh = useCallback(async () => {
    if (isServer) {
      const res = await cartService.get();
      applyServerCart(res.cart);
      return;
    }
    const guest = readGuest();
    if (!guest.length) return setItems([]);
    const fresh = await Promise.all(
      guest.map((i) =>
        productService
          .get(i.product._id)
          .then((r) => ({ product: snapshot(r.product), quantity: Math.min(i.quantity, r.product.stock) }))
          .catch(() => null),
      ),
    );
    const valid = fresh.filter((i) => i && i.quantity > 0);
    writeGuest(valid);
    setItems(valid);
  }, [isServer]);

  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      try {
        if (isServer && prevUserId.current !== user._id) {
          const guest = readGuest();
          if (guest.length) {
            const res = await cartService.merge(guest.map((i) => ({ productId: i.product._id, quantity: i.quantity })));
            localStorage.removeItem(GUEST_KEY);
            if (!cancelled) applyServerCart(res.cart);
            return;
          }
        }
        await refresh();
      } catch {
        if (!cancelled) setItems([]);
      } finally {
        if (!cancelled) setLoading(false);
        prevUserId.current = user?._id || null;
      }
    };
    run();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user?._id, isServer]);

  const guard = () => {
    if (user?.role === 'admin') {
      toast.error('Administrator accounts cannot place orders.');
      return false;
    }
    return true;
  };

  const addItem = useCallback(
    async (product, quantity = 1, { silent = false } = {}) => {
      if (!guard()) return false;
      if (product.stock === 0) {
        toast.error('This product is out of stock');
        return false;
      }
      try {
        if (isServer) {
          const res = await cartService.add(product._id, quantity);
          applyServerCart(res.cart);
        } else {
          const current = readGuest();
          const existing = current.find((i) => i.product._id === product._id);
          const nextQty = (existing?.quantity || 0) + quantity;
          if (nextQty > product.stock) {
            toast.error(`Only ${product.stock} unit(s) available`);
            return false;
          }
          const next = existing
            ? current.map((i) => (i.product._id === product._id ? { ...i, quantity: nextQty } : i))
            : [...current, { product: snapshot(product), quantity }];
          writeGuest(next);
          setItems(next);
        }
        if (!silent) toast.success(`${product.name} added to cart`);
        return true;
      } catch (err) {
        toast.error(getErrorMessage(err));
        return false;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isServer, user?.role],
  );

  const updateQuantity = useCallback(
    async (productId, quantity) => {
      const item = items.find((i) => i.product._id === productId);
      if (!item || quantity < 1) return;
      if (quantity > item.product.stock) {
        toast.error(`Only ${item.product.stock} unit(s) available`);
        return;
      }
      try {
        if (isServer) {
          const res = await cartService.update(productId, quantity);
          applyServerCart(res.cart);
        } else {
          const next = items.map((i) => (i.product._id === productId ? { ...i, quantity } : i));
          writeGuest(next);
          setItems(next);
        }
      } catch (err) {
        toast.error(getErrorMessage(err));
      }
    },
    [items, isServer],
  );

  const removeItem = useCallback(
    async (productId) => {
      try {
        if (isServer) {
          const res = await cartService.remove(productId);
          applyServerCart(res.cart);
        } else {
          const next = items.filter((i) => i.product._id !== productId);
          writeGuest(next);
          setItems(next);
        }
      } catch (err) {
        toast.error(getErrorMessage(err));
      }
    },
    [items, isServer],
  );

  const clear = useCallback(async () => {
    if (isServer) await cartService.clear().catch(() => {});
    localStorage.removeItem(GUEST_KEY);
    setItems([]);
  }, [isServer]);

  const value = useMemo(() => {
    const subtotal = items.reduce((s, i) => s + i.product.finalPrice * i.quantity, 0);
    const deliveryCharge = calcDelivery(subtotal);
    return {
      items,
      loading,
      itemCount: items.reduce((n, i) => n + i.quantity, 0),
      subtotal,
      deliveryCharge,
      total: subtotal + deliveryCharge,
      addItem,
      updateQuantity,
      removeItem,
      clear,
      refresh,
    };
  }, [items, loading, addItem, updateQuantity, removeItem, clear, refresh]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
};
