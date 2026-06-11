// server/src/services/file.service.js

import path from "path";
import fs from "fs";
import * as fileRepository from "../repositories/file.repository.js";
import * as chatRepository from "../repositories/chat.repository.js";
import  ApiError  from "../utils/ApiError.js";
import  logger  from "../utils/logger.js";

const UPLOAD_DIR = path.resolve("uploads");

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Safely remove a file from disk without throwing if it doesn't exist.
 * We use this both in deleteFile() and as a rollback in uploadFile() if
 * the DB write fails after Multer already saved the file to disk.
 */
const removeFromDisk = (fileName) => {
  const filePath = path.join(UPLOAD_DIR, fileName);
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      logger.info(`Deleted file from disk: ${fileName}`);
    }
  } catch (err) {
    // Log but don't throw — a failed disk delete should not break the response
    logger.error(`Failed to delete file from disk: ${fileName}`, err);
  }
};

// ─── Service methods ──────────────────────────────────────────────────────────

/**
 * Persist file metadata after Multer has saved the file to disk.
 *
 * @param {Object} options
 * @param {string}   options.userId        - Authenticated user's ID
 * @param {string}   [options.chatId]      - Optional: associate file with a chat
 * @param {Object}   options.multerFile    - req.file object from Multer
 * @param {string}   options.baseUrl       - req.protocol + '://' + req.get('host')
 */
export const uploadFile = async ({ userId, chatId, multerFile, baseUrl }) => {
  // If chatId was supplied, verify it actually belongs to this user
  if (chatId) {
    const chat = await chatRepository.findByIdAndUserId(chatId, userId);
    if (!chat) {
      // Chat not found — rollback the disk write before throwing
      removeFromDisk(multerFile.filename);
      throw new ApiError(404, "Chat not found. File upload aborted.");
    }
  }

  // Build the public URL that will be stored and returned
  // e.g. http://localhost:5000/uploads/uuid.pdf
  const fileUrl = `${baseUrl}/uploads/${multerFile.filename}`;

  let fileDoc;
  try {
    fileDoc = await fileRepository.create({
      userId,
      chatId: chatId || null,
      originalName: multerFile.originalname,
      fileName: multerFile.filename,       // UUID name on disk
      fileType: multerFile.mimetype,
      fileSize: multerFile.size,
      fileUrl,
    });
  } catch (err) {
    // DB write failed — remove the orphaned file from disk
    removeFromDisk(multerFile.filename);
    logger.error("DB error saving file metadata, rolled back disk write.", err);
    throw new ApiError(500, "Failed to save file metadata. Please try again.");
  }

  return fileDoc;
};

/**
 * Return all files the user has ever uploaded.
 */
export const getUserFiles = async (userId) => {
  return await fileRepository.findAllByUserId(userId);
};

/**
 * Delete a file: remove metadata from DB and the actual file from disk.
 * Throws 404 if the file doesn't exist or doesn't belong to this user.
 */
export const deleteFile = async (fileId, userId) => {
  const file = await fileRepository.findByIdAndUserId(fileId, userId);
  if (!file) throw new ApiError(404, "File not found.");

  // Remove DB record first
  await fileRepository.deleteById(fileId);

  // Then remove from disk (non-fatal if already gone)
  removeFromDisk(file.fileName);
};