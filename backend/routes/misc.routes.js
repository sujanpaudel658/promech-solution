import { Router } from 'express';
import { body } from 'express-validator';
import { getDashboardStats, getInventory } from '../controllers/admin.controller.js';
import { subscribe, uploadImages } from '../controllers/misc.controller.js';
import { getPaymentConfig, initiateKhalti, verifyKhalti } from '../controllers/payment.controller.js';
import { adminOnly, protect } from '../middleware/auth.js';
import upload from '../middleware/upload.js';
import validate from '../middleware/validate.js';

const router = Router();

router.post(
  '/newsletter',
  validate([body('email').isString().trim().isEmail().withMessage('Please enter a valid email')]),
  subscribe,
);

router.post('/upload', ...adminOnly, upload.array('images', 8), uploadImages);

router.get('/admin/stats', ...adminOnly, getDashboardStats);
router.get('/admin/inventory', ...adminOnly, getInventory);

router.get('/payments/config', getPaymentConfig);
router.post('/payments/khalti/initiate', protect, validate([body('orderId').isMongoId()]), initiateKhalti);
router.post(
  '/payments/khalti/verify',
  protect,
  validate([body('pidx').isString().trim().isLength({ min: 5, max: 100 }).withMessage('Invalid payment identifier')]),
  verifyKhalti,
);

export default router;
