import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  addWishlist,
  createCoupon,
  createEnquiry,
  createReturn,
  createReview,
  deleteCoupon,
  getWishlist,
  listAdminReviews,
  listCoupons,
  listEnquiries,
  listProductReviews,
  listReturns,
  listSubscribers,
  markEnquiryRead,
  myReturns,
  quoteOrderCoupon,
  removeWishlist,
  trackOrder,
  updateCoupon,
  updateReturn,
  updateReviewStatus,
} from '../controllers/commerce.controller.js';
import { adminOnly, authorize, protect } from '../middleware/auth.js';
import { formLimiter } from '../middleware/rateLimit.js';
import validate from '../middleware/validate.js';

const router = Router();
const customer = [protect, authorize('customer')];

router.post(
  '/coupons/quote',
  ...customer,
  validate([
    body('code').isString().trim().isLength({ min: 3, max: 24 }),
    body('fromCart').optional().isBoolean().toBoolean(),
    body('items').optional().isArray({ max: 100 }),
  ]),
  quoteOrderCoupon,
);
router.get('/admin/coupons', ...adminOnly, listCoupons);
router.post(
  '/admin/coupons',
  ...adminOnly,
  validate([
    body('code').isString().trim().isLength({ min: 3, max: 24 }),
    body('type').isIn(['percent', 'fixed']),
    body('value').isFloat({ min: 0 }).toFloat(),
    body('minOrder').optional().isFloat({ min: 0 }).toFloat(),
    body('maxDiscount').optional().isFloat({ min: 0 }).toFloat(),
    body('usageLimit').optional().isInt({ min: 0 }).toInt(),
    body('expiresAt').optional({ nullable: true }).isISO8601(),
    body('isActive').optional().isBoolean(),
  ]),
  createCoupon,
);
router.put('/admin/coupons/:id', ...adminOnly, validate([param('id').isMongoId()]), updateCoupon);
router.delete('/admin/coupons/:id', ...adminOnly, validate([param('id').isMongoId()]), deleteCoupon);

router.get('/wishlist', ...customer, getWishlist);
router.post('/wishlist', ...customer, validate([body('productId').isMongoId()]), addWishlist);
router.delete('/wishlist/:productId', ...customer, validate([param('productId').isMongoId()]), removeWishlist);

router.get('/reviews/product/:productId', listProductReviews);
router.post(
  '/reviews',
  ...customer,
  validate([
    body('productId').isMongoId(),
    body('rating').isInt({ min: 1, max: 5 }).toInt(),
    body('comment').isString().trim().isLength({ min: 8, max: 800 }),
  ]),
  createReview,
);
router.get('/admin/reviews', ...adminOnly, listAdminReviews);
router.put(
  '/admin/reviews/:id',
  ...adminOnly,
  validate([param('id').isMongoId(), body('status').isIn(['approved', 'rejected'])]),
  updateReviewStatus,
);

router.post(
  '/returns',
  ...customer,
  validate([
    body('orderId').isMongoId(),
    body('reason').isString().trim().isLength({ min: 8, max: 500 }),
  ]),
  createReturn,
);
router.get('/returns/mine', ...customer, myReturns);
router.get('/admin/returns', ...adminOnly, listReturns);
router.put(
  '/admin/returns/:id',
  ...adminOnly,
  validate([
    param('id').isMongoId(),
    body('status').isIn(['Approved', 'Rejected', 'Refunded']),
    body('adminNote').optional().isString().trim().isLength({ max: 400 }),
  ]),
  updateReturn,
);

router.post(
  '/enquiries',
  formLimiter,
  validate([
    body('name').isString().trim().isLength({ min: 2, max: 80 }),
    body('email').isString().trim().isEmail(),
    body('phone').optional({ values: 'falsy' }).isString().trim().isLength({ max: 20 }),
    body('message').isString().trim().isLength({ min: 10, max: 2000 }),
  ]),
  createEnquiry,
);
router.get('/admin/enquiries', ...adminOnly, listEnquiries);
router.put('/admin/enquiries/:id', ...adminOnly, validate([param('id').isMongoId()]), markEnquiryRead);
router.get('/admin/subscribers', ...adminOnly, listSubscribers);

router.post(
  '/orders/track',
  formLimiter,
  validate([
    body('orderId').isString().trim().isLength({ min: 6, max: 40 }),
    body('phone').isString().trim().isLength({ min: 10, max: 20 }),
  ]),
  trackOrder,
);

export default router;
