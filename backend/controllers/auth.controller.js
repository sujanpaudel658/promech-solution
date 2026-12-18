import env from '../config/env.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { hashToken } from '../utils/helpers.js';
import { clearAuthCookie, setAuthCookie, signToken } from '../utils/token.js';
import { sendPasswordReset } from '../services/email.service.js';
import { emitToAdmins } from '../services/socket.service.js';

const sendAuth = (res, user, statusCode = 200) => {
  const token = signToken(user);
  setAuthCookie(res, token);
  res.status(statusCode).json({ success: true, token, user });
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;
  const exists = await User.exists({ email: String(email).toLowerCase() });
  if (exists) throw ApiError.conflict('An account with this email already exists');

  // Role is never taken from the request: public registration only creates customers.
  const user = await User.create({ name, email, password, phone, role: 'customer' });
  emitToAdmins('customer:new', { _id: user._id, name: user.name });
  sendAuth(res, user, 201);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password, portal } = req.body;
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  if (user.isBlocked) throw ApiError.forbidden('Your account has been blocked. Please contact support.');
  if (portal === 'admin' && user.role !== 'admin') {
    throw ApiError.forbidden('This account does not have administrator access');
  }

  sendAuth(res, user);
});

export const logout = (_req, res) => {
  clearAuthCookie(res);
  res.json({ success: true, message: 'Logged out successfully' });
};

export const getMe = (req, res) => {
  res.json({ success: true, user: req.user });
};

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, address } = req.body;
  const user = req.user;
  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (address !== undefined) {
    user.address = {
      street: address.street ?? user.address?.street ?? '',
      city: address.city ?? user.address?.city ?? '',
      province: address.province ?? user.address?.province ?? '',
      postalCode: address.postalCode ?? user.address?.postalCode ?? '',
    };
  }
  await user.save();
  res.json({ success: true, user, message: 'Profile updated' });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword))) {
    throw ApiError.badRequest('Current password is incorrect');
  }
  if (currentPassword === newPassword) throw ApiError.badRequest('New password must differ from the current one');
  user.password = newPassword;
  await user.save();
  sendAuth(res, user);
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email).toLowerCase() });
  // Same response whether or not the account exists, to avoid account enumeration.
  const response = { success: true, message: 'If an account exists for that email, a reset link has been sent.' };

  if (!user || user.isBlocked) return res.json(response);

  const token = user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });
  const resetUrl = `${env.clientUrl}/reset-password/${token}`;
  await sendPasswordReset(user, resetUrl);

  res.json(response);
});

export const resetPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    resetPasswordToken: hashToken(String(req.params.token)),
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpires');

  if (!user) throw ApiError.badRequest('This reset link is invalid or has expired');

  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();
  sendAuth(res, user);
});
