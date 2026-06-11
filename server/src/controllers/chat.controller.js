import {
  createChat,
  getUserChats,
  getChatById,
  renameChat,
  deleteChat,
  sendMessage,
  getChatMessages,
} from "../services/chat.service.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { validationResult } from "express-validator";

// ── Validation helper ─────────────────────────────────────────────────────────
const checkValidation = (req) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ApiError(
      422,
      "Validation failed",
      errors.array().map((e) => ({ field: e.path, message: e.msg })),
    );
  }
};

const ChatController = {
  // POST /api/chats
  createChat: asyncHandler(async (req, res) => {
    const chat = await createChat(req.user._id);

    res
      .status(201)
      .json(new ApiResponse(201, "Chat created successfully", { chat }));
  }),

  // GET /api/chats
  getUserChats: asyncHandler(async (req, res) => {
    const chats = await getUserChats(req.user._id);

    res.status(200).json(
      new ApiResponse(200, "Chats fetched successfully", {
        count: chats.length,
        chats,
      }),
    );
  }),

  // GET /api/chats/:chatId
  getChatById: asyncHandler(async (req, res) => {
    const chat = await getChatById(req.params.chatId, req.user._id);

    res
      .status(200)
      .json(new ApiResponse(200, "Chat fetched successfully", { chat }));
  }),

  // PATCH /api/chats/:chatId
  renameChat: asyncHandler(async (req, res) => {
    checkValidation(req);

    const chat = await renameChat(
      req.params.chatId,
      req.user._id,
      req.body.title,
    );

    res
      .status(200)
      .json(new ApiResponse(200, "Chat renamed successfully", { chat }));
  }),

  // DELETE /api/chats/:chatId
  deleteChat: asyncHandler(async (req, res) => {
    await deleteChat(req.params.chatId, req.user._id);

    res.status(200).json(new ApiResponse(200, "Chat deleted successfully"));
  }),

  // POST /api/chats/:chatId/messages
  sendMessage: asyncHandler(async (req, res) => {
    checkValidation(req);

    const result = await sendMessage(
      req.params.chatId,
      req.user._id,
      req.body.message,
    );

    res.status(200).json(
      new ApiResponse(200, "Message sent successfully", {
        answer: result.answer,
        sources: result.sources,
      }),
    );
  }),

  // GET /api/chats/:chatId/messages
  getChatMessages: asyncHandler(async (req, res) => {
    const messages = await getChatMessages(
      req.params.chatId,
      req.user._id,
    );

    res.status(200).json(
      new ApiResponse(200, "Messages fetched successfully", {
        count: messages.length,
        messages,
      }),
    );
  }),
};

export default ChatController;
