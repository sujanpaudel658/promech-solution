import mongoose from 'mongoose';
import Order from '../models/Order.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { escapeRegex, toPositiveInt } from '../utils/helpers.js';
import { getCustomerOrderStats } from './order.controller.js';

export const getUsers = asyncHandler(async (req, res) => {
  const page = toPositiveInt(req.query.page, 1);
  const limit = toPositiveInt(req.query.limit, 15, 100);
  const filter = { role: 'customer' };

  const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : '';
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }
  if (req.query.status === 'blocked') filter.isBlocked = true;
  if (req.query.status === 'active') filter.isBlocked = false;

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  const stats = await getCustomerOrderStats(users.map((u) => u._id));
  const customers = users.map(({ password, resetPasswordToken, resetPasswordExpires, passwordChangedAt, __v, ...u }) => ({
    ...u,
    orderCount: stats.get(String(u._id))?.orders || 0,
    totalSpent: stats.get(String(u._id))?.spent || 0,
  }));

  res.json({ success: true, users: customers, page, total, pages: Math.max(1, Math.ceil(total / limit)) });
});

export const getUser = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw ApiError.badRequest('Invalid user id');
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');

  const orders = await Order.find({ user: user._id }).sort({ createdAt: -1 }).limit(100);
  const valid = orders.filter((o) => o.orderStatus !== 'Cancelled');
  res.json({
    success: true,
    user,
    orders,
    stats: { orderCount: orders.length, totalSpent: valid.reduce((s, o) => s + o.totalAmount, 0) },
  });
});

export const toggleBlockUser = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw ApiError.badRequest('Invalid user id');
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');
  if (user.role === 'admin') throw ApiError.forbidden('Administrator accounts cannot be blocked');

  user.isBlocked = typeof req.body.isBlocked === 'boolean' ? req.body.isBlocked : !user.isBlocked;
  await user.save();
  res.json({ success: true, user, message: user.isBlocked ? 'Customer blocked' : 'Customer unblocked' });
});
