import mongoose from 'mongoose';
import Coupon from '../models/Coupon.js';
import Enquiry from '../models/Enquiry.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import ReturnRequest, { RETURN_STATUSES } from '../models/ReturnRequest.js';
import Review from '../models/Review.js';
import Subscriber from '../models/Subscriber.js';
import Wishlist from '../models/Wishlist.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { toPositiveInt } from '../utils/helpers.js';
import { isNepalMobile, normalizeNepalPhone } from '../utils/nepal.js';
import { buildOrderItems } from '../services/order.service.js';
import { consumeCoupon, quoteCoupon } from '../services/coupon.service.js';
import { calculateTotals } from '../utils/pricing.js';

const productCard = 'name slug images finalPrice price discountPrice stock isActive brand';

export const listCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 });
  res.json({ success: true, coupons });
});

export const createCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.create({
    code: req.body.code,
    type: req.body.type,
    value: req.body.value,
    minOrder: req.body.minOrder || 0,
    maxDiscount: req.body.maxDiscount || 0,
    usageLimit: req.body.usageLimit || 0,
    expiresAt: req.body.expiresAt || null,
    isActive: req.body.isActive !== false,
  });
  res.status(201).json({ success: true, coupon, message: 'Coupon created' });
});

export const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!coupon) throw ApiError.notFound('Coupon not found');
  res.json({ success: true, coupon, message: 'Coupon updated' });
});

export const deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) throw ApiError.notFound('Coupon not found');
  res.json({ success: true, message: 'Coupon deleted' });
});

export const quoteOrderCoupon = asyncHandler(async (req, res) => {
  let rawItems = req.body.items;
  if (req.body.fromCart) {
    const Cart = (await import('../models/Cart.js')).default;
    const cart = await Cart.findOne({ user: req.user._id }).lean();
    rawItems = (cart?.items || []).map((i) => ({ product: i.product, quantity: i.quantity }));
  }
  const { subtotal } = await buildOrderItems(rawItems);
  const { coupon, discount } = await quoteCoupon(req.body.code, subtotal);
  res.json({ success: true, code: coupon.code, discount, totals: calculateTotals(subtotal, discount) });
});

export const getWishlist = asyncHandler(async (req, res) => {
  const wishlist = await Wishlist.findOne({ user: req.user._id }).populate({
    path: 'products',
    select: productCard,
    match: { isActive: true },
  });
  res.json({ success: true, products: wishlist?.products?.filter(Boolean) || [] });
});

export const addWishlist = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.body.productId, isActive: true });
  if (!product) throw ApiError.notFound('Product not found');
  await Wishlist.updateOne(
    { user: req.user._id },
    { $addToSet: { products: product._id } },
    { upsert: true },
  );
  res.status(201).json({ success: true, message: 'Saved to wishlist' });
});

export const removeWishlist = asyncHandler(async (req, res) => {
  await Wishlist.updateOne({ user: req.user._id }, { $pull: { products: req.params.productId } });
  res.json({ success: true, message: 'Removed from wishlist' });
});

export const listProductReviews = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.productId)) throw ApiError.badRequest('Invalid product');
  const reviews = await Review.find({ product: req.params.productId, status: 'approved' })
    .populate('user', 'name')
    .sort({ createdAt: -1 })
    .limit(50);
  const stats = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(req.params.productId), status: 'approved' } },
    { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  res.json({
    success: true,
    reviews,
    average: stats[0] ? Math.round(stats[0].average * 10) / 10 : 0,
    count: stats[0]?.count || 0,
  });
});

export const createReview = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.body.productId, isActive: true });
  if (!product) throw ApiError.notFound('Product not found');
  const purchased = await Order.exists({
    user: req.user._id,
    orderStatus: 'Delivered',
    'products.product': product._id,
  });
  if (!purchased) throw ApiError.badRequest('You can review a product after it has been delivered');

  const review = await Review.findOneAndUpdate(
    { product: product._id, user: req.user._id },
    { rating: req.body.rating, comment: req.body.comment, status: 'pending' },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  res.status(201).json({ success: true, review, message: 'Review submitted for approval' });
});

export const listAdminReviews = asyncHandler(async (req, res) => {
  const filter = {};
  if (['pending', 'approved', 'rejected'].includes(req.query.status)) filter.status = req.query.status;
  const reviews = await Review.find(filter)
    .populate('user', 'name email')
    .populate('product', 'name')
    .sort({ createdAt: -1 })
    .limit(100);
  res.json({ success: true, reviews });
});

export const updateReviewStatus = asyncHandler(async (req, res) => {
  if (!['approved', 'rejected'].includes(req.body.status)) throw ApiError.badRequest('Invalid review status');
  const review = await Review.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
  if (!review) throw ApiError.notFound('Review not found');
  res.json({ success: true, review, message: `Review ${req.body.status}` });
});

const deliveredAt = (order) =>
  [...(order.statusHistory || [])].reverse().find((h) => h.status === 'Delivered')?.changedAt || order.updatedAt;

export const createReturn = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.body.orderId);
  if (!order || order.user.toString() !== req.user._id.toString()) throw ApiError.notFound('Order not found');
  if (order.orderStatus !== 'Delivered') throw ApiError.badRequest('Returns can be requested after delivery');
  const ageMs = Date.now() - new Date(deliveredAt(order)).getTime();
  if (ageMs > 7 * 24 * 60 * 60 * 1000) throw ApiError.badRequest('The 7-day return window for this order has closed');

  const existing = await ReturnRequest.findOne({ order: order._id, user: req.user._id });
  if (existing) throw ApiError.badRequest('A return request already exists for this order');

  const request = await ReturnRequest.create({
    order: order._id,
    user: req.user._id,
    reason: req.body.reason,
  });
  res.status(201).json({ success: true, request, message: 'Return request submitted' });
});

export const myReturns = asyncHandler(async (req, res) => {
  const requests = await ReturnRequest.find({ user: req.user._id })
    .populate('order', 'orderId orderStatus totalAmount createdAt')
    .sort({ createdAt: -1 });
  res.json({ success: true, requests });
});

export const listReturns = asyncHandler(async (req, res) => {
  const filter = {};
  if (RETURN_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  const requests = await ReturnRequest.find(filter)
    .populate('user', 'name email phone')
    .populate('order', 'orderId totalAmount paymentMethod paymentStatus orderStatus')
    .sort({ createdAt: -1 })
    .limit(100);
  res.json({ success: true, requests });
});

export const updateReturn = asyncHandler(async (req, res) => {
  if (!RETURN_STATUSES.includes(req.body.status) || req.body.status === 'Requested') {
    throw ApiError.badRequest('Invalid return status');
  }
  const request = await ReturnRequest.findById(req.params.id).populate('order');
  if (!request) throw ApiError.notFound('Return request not found');
  request.status = req.body.status;
  request.adminNote = req.body.adminNote || '';
  await request.save();
  if (req.body.status === 'Refunded' && request.order) {
    request.order.paymentStatus = 'Refunded';
    await request.order.save();
  }
  res.json({ success: true, request, message: `Return marked ${request.status}` });
});

export const createEnquiry = asyncHandler(async (req, res) => {
  if (req.body.phone && !isNepalMobile(req.body.phone)) {
    throw ApiError.badRequest('Please enter a valid Nepal mobile number');
  }
  await Enquiry.create({
    name: req.body.name,
    email: req.body.email,
    phone: req.body.phone ? normalizeNepalPhone(req.body.phone) : '',
    message: req.body.message,
  });
  res.status(201).json({ success: true, message: 'Thank you. We will reply soon.' });
});

export const listEnquiries = asyncHandler(async (_req, res) => {
  const enquiries = await Enquiry.find().sort({ createdAt: -1 }).limit(100);
  res.json({ success: true, enquiries });
});

export const markEnquiryRead = asyncHandler(async (req, res) => {
  const enquiry = await Enquiry.findByIdAndUpdate(req.params.id, { status: 'read' }, { new: true });
  if (!enquiry) throw ApiError.notFound('Enquiry not found');
  res.json({ success: true, enquiry });
});

export const listSubscribers = asyncHandler(async (_req, res) => {
  const subscribers = await Subscriber.find().sort({ createdAt: -1 }).limit(500);
  res.json({ success: true, subscribers, total: subscribers.length });
});

export const trackOrder = asyncHandler(async (req, res) => {
  const orderId = String(req.body.orderId || '').trim().toUpperCase();
  const phone = normalizeNepalPhone(req.body.phone);
  if (!orderId || !isNepalMobile(phone)) throw ApiError.badRequest('Enter the order ID and the mobile number used at checkout');

  const order = await Order.findOne({ orderId });
  if (!order || normalizeNepalPhone(order.shippingAddress.phone) !== phone) {
    throw ApiError.notFound('No order matches those details');
  }

  res.json({
    success: true,
    order: {
      orderId: order.orderId,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      createdAt: order.createdAt,
      totalAmount: order.totalAmount,
      statusHistory: order.statusHistory,
      products: order.products.map((p) => ({ name: p.name, quantity: p.quantity })),
      city: order.shippingAddress.city,
    },
  });
});

export { consumeCoupon };
