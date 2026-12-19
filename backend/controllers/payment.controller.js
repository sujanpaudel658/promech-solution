import mongoose from 'mongoose';
import Order from '../models/Order.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { initiatePayment, isKhaltiConfigured, lookupPayment } from '../services/khalti.service.js';
import { restoreOrderStock } from '../services/order.service.js';
import { clearPurchasedFromCart, notifyNewOrder } from './order.controller.js';

const FAILED_STATUSES = ['Expired', 'User canceled', 'Refunded', 'Partially Refunded'];

export const getPaymentConfig = (_req, res) => {
  res.json({ success: true, methods: { COD: true, KHALTI: isKhaltiConfigured() } });
};

/** Re-initiates Khalti payment for an existing unpaid order. */
export const initiateKhalti = asyncHandler(async (req, res) => {
  const { orderId } = req.body;
  if (!mongoose.isValidObjectId(orderId)) throw ApiError.badRequest('Invalid order');

  const order = await Order.findOne({ _id: orderId, user: req.user._id });
  if (!order) throw ApiError.notFound('Order not found');
  if (order.paymentMethod !== 'KHALTI') throw ApiError.badRequest('This order is not a Khalti order');
  if (order.paymentStatus === 'Paid') throw ApiError.badRequest('This order has already been paid');
  if (order.orderStatus === 'Cancelled') throw ApiError.badRequest('This order has been cancelled');

  const payment = await initiatePayment(order);
  order.payment.pidx = payment.pidx;
  await order.save();
  res.json({ success: true, paymentUrl: payment.payment_url });
});

/**
 * Verifies a Khalti payment by querying Khalti directly. The redirect query
 * parameters from the browser are never trusted on their own.
 */
export const verifyKhalti = asyncHandler(async (req, res) => {
  const pidx = String(req.body.pidx || '');
  if (!pidx) throw ApiError.badRequest('Missing payment identifier');

  const order = await Order.findOne({ 'payment.pidx': pidx, user: req.user._id });
  if (!order) throw ApiError.notFound('No order matches this payment');

  if (order.paymentStatus === 'Paid') {
    return res.json({ success: true, status: 'Completed', order });
  }

  const lookup = await lookupPayment(pidx);
  const expectedPaisa = Math.round(order.totalAmount * 100);

  if (lookup.status === 'Completed') {
    if (Number(lookup.total_amount) !== expectedPaisa) {
      throw ApiError.badRequest('Paid amount does not match the order total. Please contact support.');
    }

    const claimed = await Order.findOneAndUpdate(
      { _id: order._id, paymentStatus: { $ne: 'Paid' } },
      {
        $set: {
          paymentStatus: 'Paid',
          orderStatus: 'Confirmed',
          'payment.transactionId': lookup.transaction_id || '',
          'payment.paidAt': new Date(),
        },
        $push: { statusHistory: { status: 'Confirmed', note: 'Payment received via Khalti', changedAt: new Date() } },
      },
      { new: true },
    );

    if (claimed) {
      if (claimed.couponCode) {
        try {
          const Coupon = (await import('../models/Coupon.js')).default;
          const coupon = await Coupon.findOne({ code: claimed.couponCode });
          if (coupon) await (await import('../services/coupon.service.js')).consumeCoupon(coupon);
        } catch (err) {
          console.error('[coupon] Could not record coupon use:', err.message);
        }
      }
      await clearPurchasedFromCart(claimed);
      notifyNewOrder(claimed);
      return res.json({ success: true, status: 'Completed', order: claimed });
    }
    return res.json({ success: true, status: 'Completed', order: await Order.findById(order._id) });
  }

  if (FAILED_STATUSES.includes(lookup.status)) {
    if (order.orderStatus !== 'Cancelled') {
      order.paymentStatus = 'Failed';
      order.orderStatus = 'Cancelled';
      order.cancelledAt = new Date();
      order.statusHistory.push({ status: 'Cancelled', note: `Khalti payment ${lookup.status.toLowerCase()}` });
      await restoreOrderStock(order);
      await order.save();
    }
    return res.json({ success: false, status: lookup.status, order, message: `Payment ${lookup.status.toLowerCase()}` });
  }

  res.json({ success: false, status: lookup.status, order, message: 'Payment is still pending' });
});
