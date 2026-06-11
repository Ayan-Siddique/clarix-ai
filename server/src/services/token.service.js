import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import ApiError from '../utils/ApiError.js';

const TokenService = {
  // ── Generate tokens ───────────────────────────────────────────────────────

  generateAccessToken(payload) {
    // payload: { id, email }
    return jwt.sign(payload, env.jwt.secret, {
      expiresIn: env.jwt.expiresIn, // 15m
    });
  },

  generateRefreshToken(payload) {
    return jwt.sign(payload, env.jwt.refreshSecret, {
      expiresIn: env.jwt.refreshExpiresIn, // 7d
    });
  },

  // Generate both at once — used on login and after rotation
  generateTokenPair(payload) {
    return {
      accessToken: this.generateAccessToken(payload),
      refreshToken: this.generateRefreshToken(payload),
    };
  },

  // ── Verify tokens ─────────────────────────────────────────────────────────

  verifyAccessToken(token) {
    try {
      return jwt.verify(token, env.jwt.secret);
    } catch (err) {
      throw new ApiError(401, 'Invalid or expired access token');
    }
  },

  verifyRefreshToken(token) {
    try {
      return jwt.verify(token, env.jwt.refreshSecret);
    } catch (err) {
      throw new ApiError(401, 'Invalid or expired refresh token');
    }
  },

  // ── Refresh token rotation ────────────────────────────────────────────────
  // 1. Verify the incoming refresh token
  // 2. Check it exists in the user's refreshTokens array (not revoked)
  // 3. Remove the old token
  // 4. Issue a new token pair
  // 5. Save the new refresh token to the user's array
  async rotateRefreshToken(incomingToken, user) {
    // Step 1: verify signature
    const decoded = this.verifyRefreshToken(incomingToken);

    // Step 2: check it hasn't been revoked
    const tokenExists = user.refreshTokens.some((t) => t.token === incomingToken);
    if (!tokenExists) {
      // Possible token reuse attack — revoke ALL sessions for safety
      user.refreshTokens = [];
      await user.save();
      throw new ApiError(401, 'Refresh token reuse detected. All sessions revoked.');
    }

    // Step 3: remove old token
    user.removeRefreshToken(incomingToken);

    // Step 4: generate new pair
    const payload = { id: decoded.id, email: decoded.email };
    const { accessToken, refreshToken: newRefreshToken } = this.generateTokenPair(payload);

    // Step 5: store new refresh token
    user.refreshTokens.push({ token: newRefreshToken });
    await user.save();

    return { accessToken, refreshToken: newRefreshToken };
  },
};

export default TokenService;