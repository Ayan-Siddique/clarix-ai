// server/src/middlewares/error.middleware.js

import mongoose from "mongoose";
import  ApiError  from "../utils/ApiError.js";
import  ApiResponse  from "../utils/ApiResponse.js";
import logger from "../utils/logger.js";

// ─── 404 handler ──────────────────────────────────────────────────────────────
// Mounted after all routes. If a request reaches here, no route matched.
export const notFoundHandler = (req, _res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

// ─── Central error handler ────────────────────────────────────────────────────
// Express identifies this as an error handler via the 4-argument signature.
// All errors forwarded via next(err) land here.
export const errorHandler = (err, req, res, _next) => {
  let error = err;

  // ── Mongoose: invalid ObjectId (e.g. /chats/not-a-valid-id) ──────────────
  if (err instanceof mongoose.Error.CastError) {
    error = new ApiError(400, `Invalid value for field '${err.path}': ${err.value}`);
  }

  // ── Mongoose: schema validation failed ───────────────────────────────────
  else if (err instanceof mongoose.Error.ValidationError) {
    const messages = Object.values(err.errors).map((e) => e.message);
    error = new ApiError(422, messages.join(". "));
  }

  // ── MongoDB: duplicate key (e.g. email already registered) ───────────────
  else if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";
    const value = err.keyValue?.[field] || "";
    error = new ApiError(409, `'${value}' is already in use. Please use a different ${field}.`);
  }

  // ── JWT: token malformed or wrong secret ─────────────────────────────────
  else if (err.name === "JsonWebTokenError") {
    error = new ApiError(401, "Invalid token. Please log in again.");
  }

  // ── JWT: token has expired ────────────────────────────────────────────────
  else if (err.name === "TokenExpiredError") {
    error = new ApiError(401, "Your session has expired. Please log in again.");
  }

  // ── CORS: origin not allowed (thrown by our cors() config) ───────────────
  else if (err.message?.startsWith("CORS policy:")) {
    error = new ApiError(403, err.message);
  }

  // ── Multer: file too large ────────────────────────────────────────────────
  else if (err.code === "LIMIT_FILE_SIZE") {
    error = new ApiError(413, "File too large. Maximum allowed size is 20 MB.");
  }

  // ── SyntaxError: malformed JSON body ─────────────────────────────────────
  else if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    error = new ApiError(400, "Malformed JSON in request body.");
  }

  // ── Unknown / non-operational errors ─────────────────────────────────────
  // ApiErrors are operational (expected). Anything else is a programmer error
  // or an unexpected runtime failure — log the full stack in that case.
  if (!(error instanceof ApiError)) {
    logger.error(`[${req.method} ${req.originalUrl}] Unexpected error:`, err);
    error = new ApiError(500, "An unexpected error occurred. Please try again later.");
  } else if (!error.isOperational) {
    logger.error(`[${req.method} ${req.originalUrl}] Non-operational ApiError:`, err);
  } else {
    // Operational errors (expected flows like 404, 401, 422) — info level only
    logger.info(`[${req.method} ${req.originalUrl}] ${error.statusCode}: ${error.message}`);
  }

  return res
    .status(error.statusCode || 500)
    .json(new ApiResponse(error.statusCode || 500, error.message, null));
};