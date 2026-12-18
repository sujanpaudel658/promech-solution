import { useEffect, useRef } from 'react';
import { useSocketSubscribe } from '../context/SocketContext';

/**
 * Calls `handler` shortly after any of the given real-time events arrives.
 * Bursts (e.g. an order that changes stock and creates an order event) are
 * combined into a single call.
 */
export default function useLiveUpdates(events, handler) {
  const subscribe = useSocketSubscribe();
  const ref = useRef(handler);
  ref.current = handler;
  const key = events.join('|');

  useEffect(() => {
    const wanted = new Set(key.split('|'));
    let timer = null;
    const unsubscribe = subscribe((event) => {
      if (!wanted.has(event)) return;
      clearTimeout(timer);
      timer = setTimeout(() => ref.current?.(event), 250);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [subscribe, key]);
}

export const CATALOG_EVENTS = ['catalog:changed'];
export const DASHBOARD_EVENTS = ['catalog:changed', 'order:new', 'order:updated', 'customer:new'];
