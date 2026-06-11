// server/src/routes/file.routes.js

import { Router } from "express";
import { protect } from "../middlewares/auth.middleware.js";
import { uploadSingle } from "../middlewares/upload.middleware.js";
import { validate } from "../middlewares/validate.middleware.js"; // see note below
import {
  uploadFile,
  getUserFiles,
  deleteFile,
} from "../controllers/file.controller.js";
import {
  uploadFileValidator,
  fileIdParamValidator,
} from "../validators/file.validator.js";

const router = Router();

// All file routes require authentication
router.use(protect);

/**
 * POST /api/files/upload
 * Order matters:
 *  1. uploadSingle  — Multer parses multipart, saves file to disk, populates req.file
 *  2. uploadFileValidator — validates optional chatId in req.body (now parsed by Multer)
 *  3. validate      — checks validation result, returns 422 on failure
 *  4. uploadFile    — controller
 *
 * NOTE: express-validator body() only works AFTER Multer has run because
 * multipart/form-data body fields are not parsed by Express's JSON middleware.
 */
router.post(
  "/upload",
  uploadSingle,
  uploadFileValidator,
  validate,
  uploadFile
);

/**
 * GET /api/files
 * Returns all files for the authenticated user.
 */
router.get("/", getUserFiles);

/**
 * DELETE /api/files/:fileId
 */
router.delete("/:fileId", fileIdParamValidator, validate, deleteFile);

export default router;