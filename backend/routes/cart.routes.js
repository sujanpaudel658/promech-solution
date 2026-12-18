import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  addToCart,
  clearCart,
  getCart,
  mergeCart,
  removeCartItem,
  updateCartItem,
} from '../controllers/cart.controller.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = Router();

router.use(protect);

const productRule = body('productId').isMongoId().withMessage('Invalid product');

router.get('/', getCart);
router.post(
  '/',
  validate([productRule, body('quantity').optional().isInt({ min: 1, max: 999 }).withMessage('Invalid quantity').toInt()]),
  addToCart,
);
router.put(
  '/',
  validate([productRule, body('quantity').isInt({ min: 1, max: 999 }).withMessage('Invalid quantity').toInt()]),
  updateCartItem,
);
router.post('/merge', validate([body('items').isArray({ max: 100 })]), mergeCart);
router.delete('/', clearCart);
router.delete('/:productId', validate([param('productId').isMongoId().withMessage('Invalid product')]), removeCartItem);

export default router;
