import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import User from '../models/User.model.js';

// ─── Verify access token ──────────────────────────────────────────────────────
export const protect = asyncHandler(async (req, _res, next) => {
  // 1. Extract token from header
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Access token is required');
  }

  const token = authHeader.split(' ')[1];

  if (!token) {
    throw new ApiError(401, 'Access token is missing');
  }

  // 2. Verify signature and expiry
  // jwt.verify throws JsonWebTokenError or TokenExpiredError on failure —
  // both are caught by errorHandler in error.middleware.js
  const decoded = jwt.verify(token, env.jwt.secret);

  // 3. Confirm user still exists (handles deleted accounts)
  const user = await User.findById(decoded.id).select('-password');

  if (!user) {
    throw new ApiError(401, 'User belonging to this token no longer exists');
  }

  // 4. Confirm account is verified
  if (!user.isVerified) {
    throw new ApiError(403, 'Please verify your email address before continuing');
  }

  // 5. Attach user to request — available in all downstream handlers
  req.user = user;
  next();
});