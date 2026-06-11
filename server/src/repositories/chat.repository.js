import Chat from '../models/Chat.model.js';

const ChatRepository = {
  // ── Create ────────────────────────────────────────────────────────────────

  async create({ userId, title }) {
    const chat = new Chat({ userId, title });
    return chat.save();
  },

  // ── Read ──────────────────────────────────────────────────────────────────

  async findById(chatId) {
    return Chat.findById(chatId);
  },

  // Find a chat only if it belongs to a specific user
  // Used for ownership checks — prevents users accessing each other's chats
  async findByIdAndUserId(chatId, userId) {
    return Chat.findOne({ _id: chatId, userId });
  },

  // All chats for a user — newest first
  async findAllByUserId(userId) {
    return Chat.find({ userId }).sort({ createdAt: -1 });
  },

  // ── Update ────────────────────────────────────────────────────────────────

  async updateTitle(chatId, userId, title) {
    return Chat.findOneAndUpdate(
      { _id: chatId, userId },  // ownership enforced at query level
      { title },
      { new: true, runValidators: true }
    );
  },

  // Used by ChatService to auto-title a chat from the first message
  async updateTitleById(chatId, title) {
    return Chat.findByIdAndUpdate(
      chatId,
      { title },
      { new: true }
    );
  },

  // ── Delete ────────────────────────────────────────────────────────────────

  async deleteByIdAndUserId(chatId, userId) {
    return Chat.findOneAndDelete({ _id: chatId, userId });
  },
};

export default ChatRepository;