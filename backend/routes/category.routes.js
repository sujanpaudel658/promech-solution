import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  createCategory,
  deleteCategory,
  getCategories,
  getCategory,
  updateCategory,
} from '../controllers/category.controller.js';
import { adminOnly } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = Router();

const idParam = param('id').isMongoId().withMessage('Invalid category id');
const rules = (isUpdate) => [
  (isUpdate ? body('name').optional() : body('name'))
    .isString()
    .trim()
    .isLength({ min: 2, max: 60 })
    .withMessage('Category name must be 2-60 characters'),
  body('description').optional().isString().trim().isLength({ max: 500 }),
  body('image').optional().isString().trim().isLength({ max: 1000 }),
];

router.get('/', getCategories);
router.get('/:id', validate([idParam]), getCategory);
router.post('/', ...adminOnly, validate(rules(false)), createCategory);
router.put('/:id', ...adminOnly, validate([idParam, ...rules(true)]), updateCategory);
router.delete('/:id', ...adminOnly, validate([idParam]), deleteCategory);

export default router;
