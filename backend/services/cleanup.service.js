import Order from '../models/Order.js';
import { restoreOrderStock } from './order.service.js';

const UNPAID_TIMEOUT_MS = 60 * 60 * 1000;
const INTERVAL_MS = 10 * 60 * 1000;

/** Cancels Khalti orders that were never paid and returns their reserved stock to inventory. */
export const expireUnpaidOrders = async () => {
  const cutoff = new Date(Date.now() - UNPAID_TIMEOUT_MS);
  const stale = await Order.find({
    paymentMethod: 'KHALTI',
    paymentStatus: 'Pending',
    orderStatus: 'Pending',
    createdAt: { $lt: cutoff },
  });
  for (const order of stale) {
    order.orderStatus = 'Cancelled';
    order.paymentStatus = 'Failed';
    order.cancelledAt = new Date();
    order.statusHistory.push({ status: 'Cancelled', note: 'Payment not completed in time' });
    await restoreOrderStock(order);
    await order.save();
  }
  if (stale.length) console.log(`[cleanup] Expired ${stale.length} unpaid Khalti order(s)`);
};

export const startCleanupJob = () => {
  const run = () => expireUnpaidOrders().catch((err) => console.error('[cleanup]', err.message));
  run();
  return setInterval(run, INTERVAL_MS).unref();
};
