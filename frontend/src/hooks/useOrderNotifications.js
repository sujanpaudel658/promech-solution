import { useEffect, useRef } from 'react';
import { useSocketSubscribe } from '../context/SocketContext';

/** Calls `handler(event, order)` whenever a real-time order event arrives. */
export default function useOrderNotifications(handler) {
  const subscribe = useSocketSubscribe();
  const ref = useRef(handler);
  ref.current = handler;

  useEffect(() => {
    const unsubscribe = subscribe((event, payload) => {
      if (event.startsWith('order:')) ref.current?.(event, payload);
    });
    return () => {
      unsubscribe();
    };
  }, [subscribe]);
}
