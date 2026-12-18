import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  getConversation,
  getMyConversation,
  getUnreadCount,
  listConversations,
  markRead,
  sendMessage,
} from '../controllers/chat.controller.js';
import { adminOnly, authorize, protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.get('/unread', getUnreadCount);
router.post(
  '/messages',
  validate([
    body('body').isString().trim().isLength({ min: 1, max: 2000 }).withMessage('Enter a message (max 2000 characters)'),
    body('conversationId').optional().isMongoId(),
  ]),
  sendMessage,
);

router.get('/mine', authorize('customer'), getMyConversation);
router.put('/mine/read', authorize('customer'), markRead);

router.get('/conversations', ...adminOnly, listConversations);
router.get(
  '/conversations/:id',
  ...adminOnly,
  validate([param('id').isMongoId()]),
  getConversation,
);
router.put(
  '/conversations/:id/read',
  ...adminOnly,
  validate([param('id').isMongoId()]),
  markRead,
);

export default router;
