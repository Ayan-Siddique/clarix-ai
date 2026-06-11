import crypto from 'crypto';
import UserRepository from '../repositories/user.repository.js';
import TokenService from './token.service.js';
import EmailService from './email.service.js';
import ApiError from '../utils/ApiError.js';
import logger from '../utils/logger.js';

const AuthService = {
  // ── Register ──────────────────────────────────────────────────────────────
  async register({ name, email, password }) {
    // 1. Check email is not already taken
    const existingUser = await UserRepository.findByEmail(email);
    if (existingUser) {
      throw new ApiError(409, 'An account with this email already exists');
    }

    // 2. Generate a secure verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');

    // 3. Create user — password is hashed by the pre-save hook in User.model.js
    const user = await UserRepository.create({
      name,
      email,
      password,
      verificationToken,
    });

    // 4. Send verification email (non-fatal if it fails in development)
    try {
      await EmailService.sendVerificationEmail(user, verificationToken);
    } catch (emailError) {
      logger.warn(`Verification email failed for ${email}: ${emailError.message}`);
      // Don't block registration if email fails — user can request resend later
    }

    logger.info(`New user registered: ${email}`);
    return user;
  },

  // ── Verify email ──────────────────────────────────────────────────────────
  async verifyEmail(token) {
    if (!token) {
      throw new ApiError(400, 'Verification token is required');
    }

    const user = await UserRepository.verifyEmail(token);
    if (!user) {
      throw new ApiError(400, 'Invalid or expired verification token');
    }

    logger.info(`Email verified for user: ${user.email}`);
    return user;
  },

  // ── Login ─────────────────────────────────────────────────────────────────
  async login({ email, password }) {
    // 1. Find user and explicitly select password (select:false by default)
    const user = await UserRepository.findByEmailWithPassword(email);
    if (!user) {
      // Deliberately vague — don't reveal whether email exists
      throw new ApiError(401, 'Invalid email or password');
    }

    // 2. Compare password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new ApiError(401, 'Invalid email or password');
    }

    // 3. Check email is verified
    if (!user.isVerified) {
      throw new ApiError(403, 'Please verify your email before logging in');
    }

    // 4. Generate token pair
    const payload = { id: user._id, email: user.email };
    const { accessToken, refreshToken } = TokenService.generateTokenPair(payload);

    // 5. Store refresh token in user's session array
    user.refreshTokens.push({ token: refreshToken });
    await UserRepository.save(user);

    logger.info(`User logged in: ${email}`);
    return { accessToken, refreshToken, user };
  },

  // ── Refresh access token ──────────────────────────────────────────────────
  async refreshToken(incomingRefreshToken) {
    if (!incomingRefreshToken) {
      throw new ApiError(400, 'Refresh token is required');
    }

    // Decode without verifying first — just to get the user id
    let decoded;
    try {
      decoded = TokenService.verifyRefreshToken(incomingRefreshToken);
    } catch {
      throw new ApiError(401, 'Invalid refresh token');
    }

    // Find the user who owns this token
    const user = await UserRepository.findById(decoded.id);
    if (!user) {
      throw new ApiError(401, 'User not found');
    }

    // Rotate: verify token is in DB, remove old, issue new pair
    const tokens = await TokenService.rotateRefreshToken(incomingRefreshToken, user);

    logger.info(`Token refreshed for user: ${user.email}`);
    return tokens;
  },

  // ── Logout (current device) ───────────────────────────────────────────────
  async logout(userId, refreshToken) {
    const user = await UserRepository.findById(userId);
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    user.removeRefreshToken(refreshToken);
    await UserRepository.save(user);

    logger.info(`User logged out: ${user.email}`);
  },

  // ── Logout all devices ────────────────────────────────────────────────────
  async logoutAll(userId) {
    const user = await UserRepository.findById(userId);
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    user.refreshTokens = [];
    await UserRepository.save(user);

    logger.info(`All sessions cleared for user: ${user.email}`);
  },

  // ── Forgot password ───────────────────────────────────────────────────────
  async forgotPassword(email) {
    const user = await UserRepository.findByEmail(email);

    // Always return success — never reveal whether email exists
    if (!user) {
      logger.warn(`Password reset requested for non-existent email: ${email}`);
      return;
    }

    // Generate a reset token valid for 1 hour
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await UserRepository.updateById(user._id, {
      passwordResetToken: resetToken,
      passwordResetExpires: resetExpires,
    });

    try {
      await EmailService.sendPasswordResetEmail(user, resetToken);
    } catch (emailError) {
      // Roll back token if email fails
      await UserRepository.clearResetToken(user._id);
      throw new ApiError(500, 'Failed to send reset email. Please try again.');
    }

    logger.info(`Password reset email sent to: ${email}`);
  },

  // ── Reset password ────────────────────────────────────────────────────────
  async resetPassword(token, newPassword) {
    // Find user with a valid (non-expired) reset token
    const user = await UserRepository.findByResetToken(token);
    if (!user) {
      throw new ApiError(400, 'Invalid or expired password reset token');
    }

    // Update password — pre-save hook handles hashing
    user.password = newPassword;
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    // Invalidate all existing sessions on password change
    user.refreshTokens = [];
    await UserRepository.save(user);

    logger.info(`Password reset successful for: ${user.email}`);
  },

  // ── Change password (authenticated) ──────────────────────────────────────
  async changePassword(userId, currentPassword, newPassword) {
    const user = await UserRepository.findByIdWithPassword(userId);
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      throw new ApiError(401, 'Current password is incorrect');
    }

    user.password = newPassword; // pre-save hook hashes it
    user.refreshTokens = [];     // log out all other sessions
    await UserRepository.save(user);

    logger.info(`Password changed for user: ${user.email}`);
  },
};

export default AuthService;