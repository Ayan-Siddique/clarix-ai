import mongoose from 'mongoose';

// Allowed MIME types as defined in the PRD
const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
  'text/plain',
  'image/png',
  'image/jpeg',
];

const fileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'File must belong to a user'],
      index: true,
    },

    chatId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Chat',
      required: [true, 'File must be associated with a chat'],
      index: true,
    },

    // Original name as the user named it on their device
    originalName: {
      type: String,
      required: [true, 'Original file name is required'],
      trim: true,
    },

    // UUID-based name stored on disk — prevents collisions and path-traversal attacks
    fileName: {
      type: String,
      required: [true, 'Stored file name is required'],
      unique: true,
    },

    fileType: {
      type: String,
      required: [true, 'File MIME type is required'],
      enum: {
        values: ALLOWED_MIME_TYPES,
        message: 'File type not supported',
      },
    },

    fileSize: {
      type: Number,
      required: [true, 'File size is required'],
      max: [20 * 1024 * 1024, 'File size cannot exceed 20 MB'],
    },

    // Relative URL served from /uploads/
    fileUrl: {
      type: String,
      required: [true, 'File URL is required'],
    },
  },
  {
    timestamps: { createdAt: 'uploadedAt', updatedAt: false }, // only uploadedAt needed
  }
);

// Export allowed types so Multer config can reuse the same list
export { ALLOWED_MIME_TYPES };

const File = mongoose.model('File', fileSchema);

export default File;