import { Router } from 'express';
import { body } from 'express-validator';
import { getUser, getUsers, toggleBlockUser } from '../controllers/user.controller.js';
import { adminOnly } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = Router();

router.use(...adminOnly);

router.get('/', getUsers);
router.get('/:id', getUser);
router.put('/:id/block', validate([body('isBlocked').optional().isBoolean().toBoolean()]), toggleBlockUser);

export default router;
