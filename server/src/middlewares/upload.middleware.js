// server/src/middlewares/upload.middleware.js

import multer from "multer";
import path from "path";
import fs from "fs";
import { v4 as uuidv4 } from "uuid";
import { ALLOWED_MIME_TYPES } from "../models/File.model.js";
import  ApiError  from "../utils/ApiError.js";

// ─── Ensure upload directory exists ──────────────────────────────────────────
// Resolve relative to project root (server/uploads/)
const UPLOAD_DIR = path.resolve("uploads");

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// ─── Multer disk storage ──────────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },

  filename: (_req, file, cb) => {
    // UUID filename preserves the original extension but prevents:
    //  - path traversal attacks
    //  - filename collisions
    //  - exposing original filenames on disk
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${uuidv4()}${ext}`;
    cb(null, uniqueName);
  },
});

// ─── MIME type filter ─────────────────────────────────────────────────────────
const fileFilter = (_req, file, cb) => {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new ApiError(
        415,
        `Unsupported file type: ${file.mimetype}. Allowed types: ${ALLOWED_MIME_TYPES.join(", ")}`
      ),
      false
    );
  }
};

// ─── Multer instance ──────────────────────────────────────────────────────────
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20 MB hard limit
    files: 1,                   // one file per request
  },
});

// ─── Middleware wrapper ───────────────────────────────────────────────────────
// Multer doesn't call next(err) natively for all error types — we wrap it so
// Multer errors (file too large, unexpected field) flow into our central
// error handler as proper ApiErrors instead of crashing or sending raw responses.

export const uploadSingle = (req, res, next) => {
  upload.single("file")(req, res, (err) => {
    if (!err) return next();

    // Multer-specific error codes
    if (err.code === "LIMIT_FILE_SIZE") {
      return next(new ApiError(413, "File too large. Maximum allowed size is 20 MB."));
    }
    if (err.code === "LIMIT_UNEXPECTED_FILE") {
      return next(new ApiError(400, 'Unexpected field. Use "file" as the form field name.'));
    }
    if (err.code === "LIMIT_FILE_COUNT") {
      return next(new ApiError(400, "Only one file can be uploaded per request."));
    }

    // ApiErrors we threw in fileFilter pass through as-is
    if (err instanceof ApiError) return next(err);

    // Unknown Multer errors
    return next(new ApiError(400, err.message || "File upload failed."));
  });
};