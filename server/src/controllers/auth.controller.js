import AuthService from '../services/auth.service.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { validationResult } from 'express-validator';
import ApiError from '../utils/ApiError.js';

// ── Validation helper — called at the top of every controller method ──────────
const checkValidation = (req) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ApiError(
      422,
      'Validation failed',
      errors.array().map((e) => ({ field: e.path, message: e.msg }))
    );
  }
};

const AuthController = {
  // POST /api/auth/register
  register: asyncHandler(async (req, res) => {
    checkValidation(req);

    const { name, email, password } = req.body;
    const user = await AuthService.register({ name, email, password });

    res.status(201).json(
      new ApiResponse(201, 'Registration successful. Please check your email to verify your account.', {
        user: user.toPublicProfile(),
      })
    );
  }),

  // GET /api/auth/verify-email/:token
  verifyEmail: asyncHandler(async (req, res) => {
    const { token } = req.params;
    await AuthService.verifyEmail(token);

    res.status(200).json(
      new ApiResponse(200, 'Email verified successfully. You can now log in.')
    );
  }),

  // POST /api/auth/login
  login: asyncHandler(async (req, res) => {
    checkValidation(req);

    const { email, password } = req.body;
    const { accessToken, refreshToken, user } = await AuthService.login({ email, password });

    res.status(200).json(
      new ApiResponse(200, 'Login successful', {
        accessToken,
        refreshToken,
        user: user.toPublicProfile(),
      })
    );
  }),

  // POST /api/auth/refresh-token
  refreshToken: asyncHandler(async (req, res) => {
    checkValidation(req);

    const { refreshToken } = req.body;
    const tokens = await AuthService.refreshToken(refreshToken);

    res.status(200).json(
      new ApiResponse(200, 'Token refreshed successfully', tokens)
    );
  }),

  // POST /api/auth/logout
  logout: asyncHandler(async (req, res) => {
    checkValidation(req);

    const { refreshToken } = req.body;
    // req.user is set by the protect middleware
    await AuthService.logout(req.user._id, refreshToken);

    res.status(200).json(
      new ApiResponse(200, 'Logged out successfully')
    );
  }),

  // POST /api/auth/logout-all
  logoutAll: asyncHandler(async (req, res) => {
    await AuthService.logoutAll(req.user._id);

    res.status(200).json(
      new ApiResponse(200, 'Logged out from all devices successfully')
    );
  }),

  // POST /api/auth/forgot-password
  forgotPassword: asyncHandler(async (req, res) => {
    checkValidation(req);

    const { email } = req.body;
    await AuthService.forgotPassword(email);

    // Always the same message — never confirm whether email exists
    res.status(200).json(
      new ApiResponse(200, 'If an account with that email exists, a password reset link has been sent.')
    );
  }),

  // POST /api/auth/reset-password
  resetPassword: asyncHandler(async (req, res) => {
    checkValidation(req);

    const { token, password } = req.body;
    await AuthService.resetPassword(token, password);

    res.status(200).json(
      new ApiResponse(200, 'Password reset successful. You can now log in with your new password.')
    );
  }),

  // PATCH /api/auth/change-password
  changePassword: asyncHandler(async (req, res) => {
    checkValidation(req);

    const { currentPassword, newPassword } = req.body;
    await AuthService.changePassword(req.user._id, currentPassword, newPassword);

    res.status(200).json(
      new ApiResponse(200, 'Password changed successfully. Please log in again.')
    );
  }),

  // GET /api/auth/me
  getMe: asyncHandler(async (req, res) => {
    // req.user already populated by protect middleware — no DB call needed
    res.status(200).json(
      new ApiResponse(200, 'User profile fetched successfully', {
        user: req.user.toPublicProfile(),
      })
    );
  }),
};

export default AuthController;