import { Router } from 'express';
import ChatController from '../controllers/chat.controller.js';
import { protect } from '../middlewares/auth.middleware.js';
import {
  renameChatValidator,
  sendMessageValidator,
} from '../validators/chat.validator.js';

const router = Router();

// All chat routes require authentication
router.use(protect);

// ── Chat CRUD ──────────────────────────────────────────────────────────────────
router.post('/', ChatController.createChat);
router.get('/', ChatController.getUserChats);
router.get('/:chatId', ChatController.getChatById);
router.patch('/:chatId', ...renameChatValidator, ChatController.renameChat);
router.delete('/:chatId', ChatController.deleteChat);

// ── Messages ──────────────────────────────────────────────────────────────────
router.post('/:chatId/messages', ...sendMessageValidator, ChatController.sendMessage);
router.get('/:chatId/messages', ChatController.getChatMessages);

export default router;