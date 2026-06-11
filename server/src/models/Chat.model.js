import mongoose from 'mongoose';

const chatSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Chat must belong to a user'],
      index: true, // fast lookup of all chats for a user
    },

    title: {
      type: String,
      trim: true,
      default: 'New Chat',
      maxlength: [100, 'Chat title cannot exceed 100 characters'],
    },
  },
  {
    timestamps: true,
  }
);

// ─── Compound index: get all chats for a user sorted by newest first ──────────
chatSchema.index({ userId: 1, createdAt: -1 });

const Chat = mongoose.model('Chat', chatSchema);

export default Chat;