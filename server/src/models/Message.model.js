import mongoose from 'mongoose';

// A source is a web citation attached to an AI response
const sourceSchema = new mongoose.Schema(
  {
    title: { type: String, default: '' },
    url: { type: String, default: '' },
    snippet: { type: String, default: '' },
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    chatId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Chat',
      required: [true, 'Message must belong to a chat'],
      index: true,
    },

    role: {
      type: String,
      enum: {
        values: ['user', 'assistant'],
        message: 'Role must be either "user" or "assistant"',
      },
      required: [true, 'Message role is required'],
    },

    content: {
      type: String,
      required: [true, 'Message content cannot be empty'],
      trim: true,
    },

    sources: {
      type: [sourceSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// ─── Compound index: retrieve full conversation history in order ──────────────
messageSchema.index({ chatId: 1, createdAt: 1 });

const Message = mongoose.model('Message', messageSchema);

export default Message;