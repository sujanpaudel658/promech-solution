import { createContext, useCallback, useContext, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

/**
 * One Socket.IO connection per browser session.
 * Forwards catalog, order, and live-chat events to page subscribers.
 */
export function SocketProvider({ children }) {
  const { user } = useAuth();
  const listeners = useRef(new Set());

  useEffect(() => {
    const socket = io(import.meta.env.VITE_SOCKET_URL || '/', { withCredentials: true });
    const emit = (event, payload) => listeners.current.forEach((fn) => fn(event, payload));

    socket.on('catalog:changed', (p) => emit('catalog:changed', p));
    socket.on('chat:message', (p) => emit('chat:message', p));
    socket.on('chat:read', (p) => emit('chat:read', p));

    if (user?.role === 'admin') {
      socket.on('order:new', (o) => {
        toast.success(`New order ${o.orderId} from ${o.customer}`, { duration: 6000 });
        emit('order:new', o);
      });
      socket.on('order:updated', (o) => emit('order:updated', o));
      socket.on('customer:new', (c) => emit('customer:new', c));
      socket.on('chat:message', (p) => {
        if (p?.message?.senderRole === 'customer') {
          toast(`New chat from customer`, { icon: '💬', duration: 5000 });
        }
      });
    } else if (user) {
      socket.on('order:status', (o) => {
        toast(`Order ${o.orderId} is now ${o.orderStatus}`, { icon: '📦', duration: 6000 });
        emit('order:status', o);
      });
      socket.on('chat:message', (p) => {
        if (p?.message?.senderRole === 'admin') {
          toast(`New reply from ProMech support`, { icon: '💬', duration: 5000 });
        }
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
