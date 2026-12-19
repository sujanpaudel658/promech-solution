import { OAuth2Client } from 'google-auth-library';
import env from '../config/env.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { hashToken } from '../utils/helpers.js';
import { clearAuthCookie, setAuthCookie, signToken } from '../utils/token.js';
import { sendPasswordReset } from '../services/email.service.js';
import { emitToAdmins } from '../services/socket.service.js';

const googleClient = env.google.clientId ? new OAuth2Client(env.google.clientId) : null;

const sendAuth = (res, user, statusCode = 200) => {
  const token = signToken(user);
  setAuthCookie(res, token);
  res.status(statusCode).json({ success: true, token, user });
};

/** Public config so the storefront can show the Google button when enabled. */
export const googleConfig = (_req, res) => {
  res.json({
    success: true,
    enabled: Boolean(env.google.clientId),
    clientId: env.google.clientId || '',
  });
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

/**
 * Customer Google Sign-In. Verifies the Google ID token, then finds or creates
 * a customer account and issues the same session cookie as email login.
 */
export const googleLogin = asyncHandler(async (req, res) => {
  if (!googleClient || !env.google.clientId) {
    throw ApiError.badRequest('Google sign-in is not configured on this server');
  }

  const credential = String(req.body.credential || '').trim();
  if (!credential) throw ApiError.badRequest('Google credential is required');

  let ticket;
  try {
    ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: env.google.clientId,
    });
  } catch {
    throw ApiError.unauthorized('Google sign-in failed. Please try again.');
  }

  const payload = ticket.getPayload();
  const googleId = payload?.sub;
  const email = String(payload?.email || '').toLowerCase();
  const name = String(payload?.name || email.split('@')[0] || 'Customer').trim().slice(0, 80);
  const emailVerified = Boolean(payload?.email_verified);

  if (!googleId || !email || !emailVerified) {
    throw ApiError.unauthorized('Google account email could not be verified');
  }

  let user = await User.findOne({ $or: [{ googleId }, { email }] });
  let created = false;

  if (user) {
    if (user.isBlocked) throw ApiError.forbidden('Your account has been blocked. Please contact support.');
    if (user.role === 'admin') {
      throw ApiError.forbidden('Administrator accounts must sign in with email and password at /admin/login');
    }
    if (!user.googleId) {
      user.googleId = googleId;
      await user.save();
    }
  } else {
    user = await User.create({
      name: name.length >= 2 ? name : 'Customer',
      email,
      googleId,
      role: 'customer',
    });
    created = true;
    emitToAdmins('customer:new', { _id: user._id, name: user.name });
  }

  sendAuth(res, user, created ? 201 : 200);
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
      district: address.district ?? user.address?.district ?? '',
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
