import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import AuthController from '../controllers/auth.controller.js';
import { protect } from '../middlewares/auth.middleware.js';
import {
  registerValidator,
  loginValidator,
  refreshTokenValidator,
  logoutValidator,
  forgotPasswordValidator,
  resetPasswordValidator,
  changePasswordValidator,
} from '../validators/auth.validator.js';

const router = Router();

// Stricter rate limiter for sensitive auth endpoints — 10 attempts per 15 min
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many attempts. Please try again in 15 minutes.',
  },
});

// ── Public routes (no token required) ────────────────────────────────────────
router.post('/register', authLimiter, ...registerValidator, AuthController.register);
router.get('/verify-email/:token', AuthController.verifyEmail);
router.post('/login', authLimiter, ...loginValidator, AuthController.login);
router.post('/refresh-token', ...refreshTokenValidator, AuthController.refreshToken);
router.post('/forgot-password', authLimiter, ...forgotPasswordValidator, AuthController.forgotPassword);
router.post('/reset-password', ...resetPasswordValidator, AuthController.resetPassword);

// ── Protected routes (valid access token required) ───────────────────────────
router.post('/logout', protect, ...logoutValidator, AuthController.logout);
router.post('/logout-all', protect, AuthController.logoutAll);
router.patch('/change-password', protect, ...changePasswordValidator, AuthController.changePassword);
router.get('/me', protect, AuthController.getMe);

export default router;