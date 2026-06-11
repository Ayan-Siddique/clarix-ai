// server/src/validators/file.validator.js

import { param, body } from "express-validator";
import { isValidObjectId } from "mongoose";

/**
 * Validates the optional chatId body field on file upload.
 * If provided it must be a valid MongoDB ObjectId.
 */
export const uploadFileValidator = [
  body("chatId")
    .optional()
    .custom((value) => {
      if (!isValidObjectId(value)) {
        throw new Error("chatId must be a valid MongoDB ObjectId.");
      }
      return true;
    }),
];

/**
 * Validates the :fileId route parameter on delete.
 */
export const fileIdParamValidator = [
  param("fileId")
    .custom((value) => {
      if (!isValidObjectId(value)) {
        throw new Error("fileId must be a valid MongoDB ObjectId.");
      }
      return true;
    }),
];