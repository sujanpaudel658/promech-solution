import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createProduct,
  deleteProduct,
  getAdminProducts,
  getPriceRange,
  getProduct,
  getProducts,
  updateProduct,
  updateStock,
} from '../controllers/product.controller.js';
import { adminOnly, optionalAuth } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = Router();

const idParam = param('id').isMongoId().withMessage('Invalid product id');

const productRules = (isUpdate) => {
  const req = (chain) => (isUpdate ? chain.optional() : chain);
  return [
    req(body('name')).isString().trim().isLength({ min: 2, max: 150 }).withMessage('Name must be 2-150 characters'),
    req(body('description')).isString().trim().isLength({ min: 10, max: 5000 }).withMessage('Description must be 10-5000 characters'),
    body('shortDescription').optional().isString().trim().isLength({ max: 300 }),
    req(body('category')).isMongoId().withMessage('Please select a valid category'),
    body('brand').optional().isString().trim().isLength({ max: 80 }),
    req(body('price')).isFloat({ min: 0, max: 100000000 }).withMessage('Price must be a positive number').toFloat(),
    body('discountPrice').optional({ values: 'null' }).isFloat({ min: 0 }).withMessage('Discount must be a positive number').toFloat(),
    req(body('stock')).isInt({ min: 0, max: 1000000 }).withMessage('Stock must be a whole number ≥ 0').toInt(),
    body('lowStockThreshold').optional().isInt({ min: 0, max: 100000 }).toInt(),
    body('sku').optional().isString().trim().isLength({ max: 40 }).matches(/^[A-Za-z0-9-_]*$/).withMessage('SKU may contain letters, numbers, - and _ only'),
    body('images').optional().isArray({ max: 8 }).withMessage('A product can have at most 8 images'),
    body('images.*.url').optional().isString().isLength({ max: 1000 }),
    body('specifications').optional().isArray({ max: 40 }),
    body('isActive').optional().isBoolean().toBoolean(),
    body('isFeatured').optional().isBoolean().toBoolean(),
  ];
};

router.get('/', getProducts);
router.get('/price-range', getPriceRange);
router.get('/admin/all', ...adminOnly, getAdminProducts);
router.get('/:id', optionalAuth, validate([param('id').isString().isLength({ min: 1, max: 200 })]), getProduct);

router.post('/', ...adminOnly, validate(productRules(false)), createProduct);
router.put('/:id', ...adminOnly, validate([idParam, ...productRules(true)]), updateProduct);
router.patch(
  '/:id/stock',
  ...adminOnly,
  validate([
    idParam,
    body('stock').optional().isInt({ min: 0, max: 1000000 }).withMessage('Stock must be a whole number ≥ 0').toInt(),
    body('adjustment').optional().isInt({ min: -1000000, max: 1000000 }).toInt(),
    body('lowStockThreshold').optional().isInt({ min: 0, max: 100000 }).toInt(),
    body().custom((b) => b.stock !== undefined || b.adjustment !== undefined).withMessage('Provide stock or adjustment'),
  ]),
  updateStock,
);
router.delete('/:id', ...adminOnly, validate([idParam]), deleteProduct);

export default router;
