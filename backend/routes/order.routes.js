import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  cancelMyOrder,
  createOrder,
  getMyOrders,
  getOrder,
  getOrders,
  updateOrderStatus,
} from '../controllers/order.controller.js';
import { adminOnly, authorize, protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { ORDER_STATUSES, PAYMENT_METHODS } from '../models/Order.js';

const router = Router();

const idParam = param('id').isString().isLength({ min: 1, max: 40 }).withMessage('Invalid order id');

router.post(
  '/',
  protect,
  authorize('customer'),
  validate([
    body('paymentMethod').isIn(PAYMENT_METHODS).withMessage('Please choose a valid payment method'),
    body('fromCart').optional().isBoolean().toBoolean(),
    body('items').if((_value, { req }) => !req.body.fromCart).isArray({ min: 1, max: 100 }).withMessage('Order items are required'),
    body('items.*.product').optional().isMongoId().withMessage('Invalid product'),
    body('items.*.quantity').optional().isInt({ min: 1, max: 999 }).withMessage('Invalid quantity').toInt(),
    body('shippingAddress.fullName').isString().trim().isLength({ min: 2, max: 80 }).withMessage('Full name is required'),
    body('shippingAddress.email').isString().trim().isEmail().withMessage('A valid email is required'),
    body('shippingAddress.phone')
      .isString()
      .trim()
      .custom((value) => /^(?:\+?977[-\s]?)?(97|98)\d{8}$/.test(String(value).replace(/[\s-]/g, '')))
      .withMessage('Enter a valid Nepal mobile number'),
    body('shippingAddress.address').isString().trim().isLength({ min: 5, max: 250 }).withMessage('Delivery address is required'),
    body('shippingAddress.city').isString().trim().isLength({ min: 2, max: 80 }).withMessage('City is required'),
    body('shippingAddress.district').isString().trim().isLength({ min: 2, max: 80 }).withMessage('District is required'),
    body('shippingAddress.province').isIn(['Koshi', 'Madhesh', 'Bagmati', 'Gandaki', 'Lumbini', 'Karnali', 'Sudurpashchim']).withMessage('Province is required'),
    body('shippingAddress.notes').optional().isString().trim().isLength({ max: 500 }),
    body('couponCode').optional({ values: 'falsy' }).isString().trim().isLength({ min: 3, max: 24 }),
    body('acceptedTerms').custom((value) => value === true || value === 'true').withMessage('Please accept the terms and return policy'),
  ]),
  createOrder,
);

router.get('/my-orders', protect, getMyOrders);
router.get('/', ...adminOnly, getOrders);
router.get('/:id', protect, validate([idParam]), getOrder);

router.put(
  '/:id/status',
  ...adminOnly,
  validate([
    idParam,
    body('status').isIn(ORDER_STATUSES).withMessage('Invalid order status'),
    body('note').optional().isString().trim().isLength({ max: 300 }),
  ]),
  updateOrderStatus,
);

router.put(
  '/:id/cancel',
  protect,
  validate([idParam, body('reason').optional().isString().trim().isLength({ max: 300 })]),
  cancelMyOrder,
);

export default router;
