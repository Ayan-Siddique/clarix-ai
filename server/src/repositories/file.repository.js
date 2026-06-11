// server/src/repositories/file.repository.js

import File from "../models/File.model.js";

/**
 * Persist a new file metadata document.
 * @param {Object} data - { userId, chatId?, originalName, fileName, fileType, fileSize, fileUrl }
 */
export const create = async (data) => {
  const file = new File(data);
  return await file.save();
};

/**
 * Return all files belonging to a user, newest first.
 * Never returns files belonging to another user.
 */
export const findAllByUserId = async (userId) => {
  return await File.find({ userId }).sort({ uploadedAt: -1 }).lean();
};

/**
 * Find a single file by its _id, only if it belongs to userId.
 * Returns null when not found — service layer decides whether that's a 404.
 */
export const findByIdAndUserId = async (fileId, userId) => {
  return await File.findOne({ _id: fileId, userId });
};

/**
 * Find all files attached to a specific chat (for context injection later).
 */
export const findByChatId = async (chatId) => {
  return await File.find({ chatId }).sort({ uploadedAt: -1 }).lean();
};

/**
 * Hard-delete a file metadata document.
 * The actual file on disk is removed separately in the service layer.
 */
export const deleteById = async (fileId) => {
  return await File.findByIdAndDelete(fileId);
};