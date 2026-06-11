// server/src/controllers/file.controller.js

import * as fileService from "../services/file.service.js";
import  ApiResponse  from "../utils/ApiResponse.js";
import  asyncHandler  from "../utils/asyncHandler.js";

/**
 * POST /api/files/upload
 * Multipart form-data. Field name: "file". Optional body field: "chatId".
 * Protected — req.user is always present.
 */
export const uploadFile = asyncHandler(async (req, res) => {
  // uploadSingle middleware has already validated and saved the file to disk
  // req.file is guaranteed to exist here (Multer would have errored otherwise)
  if (!req.file) {
    // Safety net — should never reach here if uploadSingle ran correctly
    throw new ApiError(400, "No file received. Please attach a file with field name 'file'.");
  }

  const baseUrl = `${req.protocol}://${req.get("host")}`;

  const file = await fileService.uploadFile({
    userId: req.user._id,
    chatId: req.body.chatId || null,
    multerFile: req.file,
    baseUrl,
  });

  return res
    .status(201)
    .json(new ApiResponse(201, "File uploaded successfully.", { file }));
});

/**
 * GET /api/files
 * Returns all files belonging to the authenticated user.
 */
export const getUserFiles = asyncHandler(async (req, res) => {
  const files = await fileService.getUserFiles(req.user._id);

  return res
    .status(200)
    .json(new ApiResponse(200, "Files retrieved successfully.", { files }));
});

/**
 * DELETE /api/files/:fileId
 * Deletes file metadata from DB and removes the file from disk.
 */
export const deleteFile = asyncHandler(async (req, res) => {
  await fileService.deleteFile(req.params.fileId, req.user._id);

  return res
    .status(200)
    .json(new ApiResponse(200, "File deleted successfully.", null));
})