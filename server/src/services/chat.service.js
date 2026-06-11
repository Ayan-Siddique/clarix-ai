// server/src/services/chat.service.js

import chatRepository from "../repositories/chat.repository.js";
import  messageRepository from "../repositories/message.repository.js";
import { generateAIResponse } from "./gemini.service.js";
import  ApiError  from "../utils/ApiError.js";
import  logger  from "../utils/logger.js";

// ─── Chat CRUD ────────────────────────────────────────────────────────────────

export const createChat = async (userId) => {
  const chat = await chatRepository.create({ userId });
  return chat;
};

export const getUserChats = async (userId) => {
  const chats = await chatRepository.findAllByUserId(userId);
  return chats;
};

export const getChatById = async (chatId, userId) => {
  const chat = await chatRepository.findByIdAndUserId(chatId, userId);
  if (!chat) throw new ApiError(404, "Chat not found.");
  return chat;
};

export const renameChat = async (chatId, userId, title) => {
  const chat = await chatRepository.findByIdAndUserId(chatId, userId);
  if (!chat) throw new ApiError(404, "Chat not found.");

  const updated = await chatRepository.updateTitleById(chatId, title);
  return updated;
};

export const deleteChat = async (chatId, userId) => {
  const chat = await chatRepository.findByIdAndUserId(chatId, userId);
  if (!chat) throw new ApiError(404, "Chat not found.");

  // Delete messages first, then the chat (avoids orphaned documents)
  await messageRepository.deleteAllByChatId(chatId);
  await chatRepository.deleteByIdAndUserId(chatId, userId);
};

// ─── Messaging ────────────────────────────────────────────────────────────────

/**
 * Core flow:
 *  1. Verify the chat belongs to this user.
 *  2. Auto-title the chat on its very first message.
 *  3. Persist the user message.
 *  4. Fetch recent history (last 20 turns) to give Gemini context.
 *     The history passed to Gemini excludes the message we JUST saved,
 *     because generateAIResponse() receives it separately as `userMessage`.
 *  5. Call Gemini and get the AI reply.
 *  6. Persist the assistant message.
 *  7. Return both saved documents to the controller.
 */
export const sendMessage = async (chatId, userId, content) => {
  // 1. Ownership check
  const chat = await chatRepository.findByIdAndUserId(chatId, userId);
  if (!chat) throw new ApiError(404, "Chat not found.");

  // 2. Auto-title on first message
  if (chat.title === "New Chat") {
    const autoTitle = content.trim().slice(0, 60);
    await chatRepository.updateTitleById(chatId, autoTitle);
    logger.info(`Chat ${chatId} auto-titled: "${autoTitle}"`);
  }

  // 3. Persist the user message
  const userMessage = await messageRepository.create({
    chatId,
    role: "user",
    content: content.trim(),
  });

  // 4. Fetch the last 20 messages for context.
  //    findRecentByChatId returns messages in chronological order (oldest first).
  //    We exclude the message we just saved so we don't double-send it.
  const recentMessages = await messageRepository.findRecentByChatId(chatId, 20);
  const historyForAI = recentMessages.filter(
    (msg) => msg._id.toString() !== userMessage._id.toString()
  );

  // 5. Call Gemini
  logger.info(`Sending message to Gemini for chat ${chatId} with ${historyForAI.length} history turns.`);
  const aiText = await generateAIResponse(content.trim(), historyForAI);

  // 6. Persist the assistant response
  const assistantMessage = await messageRepository.create({
    chatId,
    role: "assistant",
    content: aiText,
  });

  // 7. Return both messages so the controller can send them to the client
  return { userMessage, assistantMessage };
};

// ─── Message retrieval ────────────────────────────────────────────────────────

export const getChatMessages = async (chatId, userId) => {
  // Confirm the chat belongs to the requesting user before exposing messages
  const chat = await chatRepository.findByIdAndUserId(chatId, userId);
  if (!chat) throw new ApiError(404, "Chat not found.");

  const messages = await messageRepository.findByChatId(chatId);
  return messages;
};