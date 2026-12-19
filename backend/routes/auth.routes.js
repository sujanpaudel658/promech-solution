import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  changePassword,
  forgotPassword,
  getMe,
  googleConfig,
  googleLogin,
  login,
  logout,
  register,
  resetPassword,
  updateProfile,
} from '../controllers/auth.controller.js';
import { protect } from '../middleware/auth.js';
import { authLimiter, passwordResetLimiter } from '../middleware/rateLimit.js';
import validate from '../middleware/validate.js';

const router = Router();

const strongPassword = (field) =>
  body(field)
    .isString()
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be 8-128 characters')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain a letter')
    .matches(/\d/)
    .withMessage('Password must contain a number');

const emailRule = body('email').isString().trim().isEmail().withMessage('Please enter a valid email').normalizeEmail({ gmail_remove_dots: false });
const phoneRule = (optional = true) => {
  const chain = body('phone');
  return (optional ? chain.optional({ values: 'falsy' }) : chain)
    .isString()
    .trim()
    .matches(/^\+?[0-9\s-]{7,20}$/)
    .withMessage('Please enter a valid phone number');
};

router.post(
  '/register',
  authLimiter,
  validate([
    body('name').isString().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'),
    emailRule,
    strongPassword('password'),
    phoneRule(),
  ]),
  register,
);

router.post(
  '/login',
  authLimiter,
  validate([emailRule, body('password').isString().notEmpty().withMessage('Password is required')]),
  login,
);

router.get('/google/config', googleConfig);

router.post(
  '/google',
  authLimiter,
  validate([body('credential').isString().notEmpty().withMessage('Google credential is required')]),
  googleLogin,
);

router.post('/logout', logout);
router.get('/me', protect, getMe);

router.put(
  '/profile',
  protect,
  validate([
    body('name').optional().isString().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'),
    phoneRule(),
    body('address').optional().isObject().withMessage('Invalid address'),
    body(['address.street', 'address.city', 'address.district', 'address.province', 'address.postalCode'])
      .optional()
      .isString()
      .trim()
      .isLength({ max: 200 }),
  ]),
  updateProfile,
);

router.put(
  '/password',
  protect,
  validate([body('currentPassword').isString().notEmpty().withMessage('Current password is required'), strongPassword('newPassword')]),
  changePassword,
);

router.post('/forgot-password', passwordResetLimiter, validate([emailRule]), forgotPassword);

router.post(
  '/reset-password/:token',
  passwordResetLimiter,
  validate([param('token').isHexadecimal().isLength({ min: 64, max: 64 }).withMessage('Invalid reset link'), strongPassword('password')]),
  resetPassword,
);

export default router;
