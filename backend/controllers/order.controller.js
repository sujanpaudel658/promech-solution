import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import Order, { ORDER_STATUSES } from '../models/Order.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { escapeRegex, generateOrderId, toPositiveInt } from '../utils/helpers.js';
import { buildOrderItems, releaseStock, reserveStock, restoreOrderStock } from '../services/order.service.js';
import { consumeCoupon, quoteCoupon } from '../services/coupon.service.js';
import { calculateTotals } from '../utils/pricing.js';
import { normalizeNepalPhone } from '../utils/nepal.js';
import User from '../models/User.js';
import { initiatePayment, isKhaltiConfigured } from '../services/khalti.service.js';
import { sendOrderConfirmation, sendOrderStatusUpdate } from '../services/email.service.js';
import { emitToAdmins, emitToUser } from '../services/socket.service.js';

const FINAL_STATUSES = ['Delivered', 'Cancelled'];
const CUSTOMER_CANCELLABLE = ['Pending', 'Confirmed'];

const orderSummary = (order) => ({
  _id: order._id,
  orderId: order.orderId,
  totalAmount: order.totalAmount,
  orderStatus: order.orderStatus,
  paymentStatus: order.paymentStatus,
  paymentMethod: order.paymentMethod,
  customer: order.shippingAddress.fullName,
  createdAt: order.createdAt,
});

export const notifyNewOrder = (order) => {
  sendOrderConfirmation(order);
  emitToAdmins('order:new', orderSummary(order));
  emitToUser(order.user, 'order:created', orderSummary(order));
};

export const clearPurchasedFromCart = async (order) => {
  if (!order.fromCart) return;
  const ids = order.products.map((p) => p.product);
  await Cart.updateOne({ user: order.user }, { $pull: { items: { product: { $in: ids } } } });
};

const findOrderByParam = (param) => {
  const value = String(param);
  return mongoose.isValidObjectId(value) ? Order.findById(value) : Order.findOne({ orderId: value.toUpperCase() });
};

export const createOrder = asyncHandler(async (req, res) => {
  const { shippingAddress, paymentMethod, fromCart, couponCode } = req.body;

  if (paymentMethod === 'KHALTI' && !isKhaltiConfigured()) {
    throw new ApiError(503, 'Khalti payment is currently unavailable. Please choose Cash on Delivery.');
  }

  let rawItems = req.body.items;
  if (fromCart) {
    const cart = await Cart.findOne({ user: req.user._id }).lean();
    rawItems = (cart?.items || []).map((i) => ({ product: i.product, quantity: i.quantity }));
  }

  const built = await buildOrderItems(rawItems);
  const { items, subtotal } = built;
  const { coupon, discount } = await quoteCoupon(couponCode, subtotal);
  const { deliveryCharge, totalAmount } = calculateTotals(subtotal, discount);
  await reserveStock(items);

  let order;
  try {
    order = await Order.create({
      orderId: generateOrderId(),
      user: req.user._id,
      products: items,
      shippingAddress: {
        fullName: shippingAddress.fullName,
        email: shippingAddress.email,
        phone: normalizeNepalPhone(shippingAddress.phone),
        address: shippingAddress.address,
        city: shippingAddress.city,
        district: shippingAddress.district,
        province: shippingAddress.province,
        notes: shippingAddress.notes || '',
      },
      subtotal,
      discount,
      couponCode: coupon?.code || '',
      deliveryCharge,
      totalAmount,
      paymentMethod,
      acceptedTermsAt: new Date(),
      fromCart: Boolean(fromCart),
      statusHistory: [{ status: 'Pending', note: 'Order placed' }],
    });
  } catch (err) {
    await releaseStock(items);
    throw err;
  }

  await User.updateOne(
    { _id: req.user._id },
    {
      $set: {
        phone: order.shippingAddress.phone,
        address: {
          street: order.shippingAddress.address,
          city: order.shippingAddress.city,
          district: order.shippingAddress.district,
          province: order.shippingAddress.province,
          postalCode: req.user.address?.postalCode || '',
        },
      },
    },
  );

  if (paymentMethod === 'COD') {
    try {
      await consumeCoupon(coupon);
    } catch (err) {
      console.error('[coupon] Could not record coupon use:', err.message);
    }
    await clearPurchasedFromCart(order);
    notifyNewOrder(order);
    return res.status(201).json({ success: true, order, message: 'Order placed successfully' });
  }

  try {
    const payment = await initiatePayment(order);
    order.payment.pidx = payment.pidx;
    await order.save();
    res.status(201).json({ success: true, order, paymentUrl: payment.payment_url });
  } catch (err) {
    order.orderStatus = 'Cancelled';
    order.paymentStatus = 'Failed';
    order.cancelledAt = new Date();
    order.statusHistory.push({ status: 'Cancelled', note: 'Payment could not be initiated' });
    await restoreOrderStock(order);
    await order.save();
    throw err;
  }
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const page = toPositiveInt(req.query.page, 1);
  const limit = toPositiveInt(req.query.limit, 10, 50);
  const filter = { user: req.user._id };
  if (ORDER_STATUSES.includes(req.query.status)) filter.orderStatus = req.query.status;

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Order.countDocuments(filter),
  ]);
  res.json({ success: true, orders, page, total, pages: Math.max(1, Math.ceil(total / limit)) });
});

export const getOrder = asyncHandler(async (req, res) => {
  const order = await findOrderByParam(req.params.id).populate('user', 'name email phone');
  const isAdmin = req.user.role === 'admin';
  if (!order || (!isAdmin && order.user._id.toString() !== req.user._id.toString())) {
    throw ApiError.notFound('Order not found');
  }
  res.json({ success: true, order });
});

export const getOrders = asyncHandler(async (req, res) => {
  const page = toPositiveInt(req.query.page, 1);
  const limit = toPositiveInt(req.query.limit, 15, 100);
  const filter = {};

  if (ORDER_STATUSES.includes(req.query.status)) filter.orderStatus = req.query.status;
  if (['Pending', 'Paid', 'Failed', 'Refunded'].includes(req.query.paymentStatus)) {
    filter.paymentStatus = req.query.paymentStatus;
  }
  if (['COD', 'KHALTI'].includes(req.query.paymentMethod)) filter.paymentMethod = req.query.paymentMethod;
  if (typeof req.query.user === 'string' && mongoose.isValidObjectId(req.query.user)) filter.user = req.query.user;

  const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : '';
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ orderId: rx }, { 'shippingAddress.fullName': rx }, { 'shippingAddress.email': rx }];
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Order.countDocuments(filter),
  ]);
  res.json({ success: true, orders, page, total, pages: Math.max(1, Math.ceil(total / limit)) });
});

const applyStatusChange = async (order, status, note) => {
  if (FINAL_STATUSES.includes(order.orderStatus)) {
    throw ApiError.badRequest(`Order is already ${order.orderStatus.toLowerCase()} and cannot be changed`);
  }
  if (order.orderStatus === status) throw ApiError.badRequest(`Order is already ${status}`);
  if (
    order.paymentMethod === 'KHALTI' &&
    order.paymentStatus !== 'Paid' &&
    !['Cancelled', 'Pending'].includes(status)
  ) {
    throw ApiError.badRequest('Khalti payment for this order has not been completed');
  }

  order.orderStatus = status;
  order.statusHistory.push({ status, note: note || '' });

  if (status === 'Cancelled') {
    order.cancelledAt = new Date();
    await restoreOrderStock(order);
    if (order.paymentStatus === 'Pending') order.paymentStatus = 'Failed';
  }
  if (status === 'Delivered' && order.paymentMethod === 'COD') {
    order.paymentStatus = 'Paid';
    order.payment.paidAt = new Date();
  }
  await order.save();

  sendOrderStatusUpdate(order);
  emitToUser(order.user._id || order.user, 'order:status', orderSummary(order));
  emitToAdmins('order:updated', orderSummary(order));
};

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await findOrderByParam(req.params.id);
  if (!order) throw ApiError.notFound('Order not found');
  await applyStatusChange(order, req.body.status, req.body.note);
  await order.populate('user', 'name email phone');
  res.json({ success: true, order, message: `Order marked as ${order.orderStatus}` });
});

export const cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await findOrderByParam(req.params.id);
  if (!order || order.user.toString() !== req.user._id.toString()) throw ApiError.notFound('Order not found');
  if (!CUSTOMER_CANCELLABLE.includes(order.orderStatus)) {
    throw ApiError.badRequest('This order can no longer be cancelled. Please contact support.');
  }
  await applyStatusChange(order, 'Cancelled', req.body.reason ? `Cancelled by customer: ${req.body.reason}` : 'Cancelled by customer');
  res.json({ success: true, order, message: 'Order cancelled' });
});

export const getCustomerOrderStats = async (userIds) => {
  const stats = await Order.aggregate([
    { $match: { user: { $in: userIds }, orderStatus: { $ne: 'Cancelled' } } },
    { $group: { _id: '$user', orders: { $sum: 1 }, spent: { $sum: '$totalAmount' } } },
  ]);
  return new Map(stats.map((s) => [String(s._id), s]));
};
