import Message from '../models/Message.model.js';

const MessageRepository = {
  // ── Create ────────────────────────────────────────────────────────────────

  async create({ chatId, role, content, sources = [] }) {
    const message = new Message({ chatId, role, content, sources });
    return message.save();
  },

  // ── Read ──────────────────────────────────────────────────────────────────

  // Full conversation history for a chat — oldest first (chronological)
  async findByChatId(chatId) {
    return Message.find({ chatId }).sort({ createdAt: 1 });
  },

  // Last N messages — used to build Gemini context window
  // Fetches from the end of the conversation to keep context recent
  async findRecentByChatId(chatId, limit = 20) {
    return Message.find({ chatId })
      .sort({ createdAt: -1 }) // newest first
      .limit(limit)
      .then((messages) => messages.reverse()); // flip back to chronological
  },

  // ── Delete ────────────────────────────────────────────────────────────────

  // Delete all messages when a chat is deleted
  async deleteAllByChatId(chatId) {
    return Message.deleteMany({ chatId });
  },
};

export default MessageRepository;