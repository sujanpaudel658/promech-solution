import { createContext, useCallback, useContext, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

/**
 * One Socket.IO connection per browser session.
 * - Everyone (including visitors) hears "catalog:changed" when products,
 *   categories or stock levels change, so pages refresh without a reload.
 * - Admins are also notified about new orders and new customers.
 * - Customers are notified when their own orders change status.
 */
export function SocketProvider({ children }) {
  const { user } = useAuth();
  const listeners = useRef(new Set());

  useEffect(() => {
    const socket = io(import.meta.env.VITE_SOCKET_URL || '/', { withCredentials: true });
    const emit = (event, payload) => listeners.current.forEach((fn) => fn(event, payload));

    socket.on('catalog:changed', (p) => emit('catalog:changed', p));

    if (user?.role === 'admin') {
      socket.on('order:new', (o) => {
        toast.success(`New order ${o.orderId} from ${o.customer}`, { duration: 6000 });
        emit('order:new', o);
      });
      socket.on('order:updated', (o) => emit('order:updated', o));
      socket.on('customer:new', (c) => emit('customer:new', c));
    } else if (user) {
      socket.on('order:status', (o) => {
        toast(`Order ${o.orderId} is now ${o.orderStatus}`, { icon: '📦', duration: 6000 });
        emit('order:status', o);
      });
    }
    return () => {
      socket.disconnect();
    };
  }, [user?._id, user?.role]); // eslint-disable-line react-hooks/exhaustive-deps

  const subscribe = useCallback((fn) => {
    listeners.current.add(fn);
    return () => listeners.current.delete(fn);
  }, []);

  return <SocketContext.Provider value={subscribe}>{children}</SocketContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useSocketSubscribe = () => useContext(SocketContext);
