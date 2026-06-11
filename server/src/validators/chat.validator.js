import { body } from 'express-validator';

export const renameChatValidator = [
  body('title')
    .trim()
    .notEmpty().withMessage('Title is required')
    .isLength({ min: 1, max: 100 })
    .withMessage('Title must be between 1 and 100 characters'),
];

export const sendMessageValidator = [
  body('message')
    .trim()
    .notEmpty().withMessage('Message cannot be empty')
    .isLength({ min: 1, max: 10000 })
    .withMessage('Message cannot exceed 10,000 characters'),
];