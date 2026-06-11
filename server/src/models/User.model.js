import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const refreshTokenSchema = new mongoose.Schema(
  {
    token: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false } // sub-documents don't need their own _id
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [50, 'Name cannot exceed 50 characters'],
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,          // creates a unique index automatically
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },

    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,         // never returned in queries unless explicitly asked
    },

    isVerified: {
      type: Boolean,
      default: false,
    },

    verificationToken: {
      type: String,
      default: null,
    },

    passwordResetToken: {
      type: String,
      default: null,
    },

    passwordResetExpires: {
      type: Date,
      default: null,
    },

    // Array of active refresh tokens — one per device/session
    refreshTokens: {
      type: [refreshTokenSchema],
      default: [],
    },
  },
  {
    timestamps: true, // adds createdAt and updatedAt automatically
  }
);

// ─── Indexes ──────────────────────────────────────────────────────────────────
// email already indexed via unique:true above
// Index reset token for fast lookup during password reset flow
userSchema.index({ passwordResetToken: 1 });
userSchema.index({ verificationToken: 1 });

// ─── Pre-save hook: hash password before saving ───────────────────────────────
// Only runs when the password field is actually modified
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();

  const saltRounds = 12;
  this.password = await bcrypt.hash(this.password, saltRounds);
  next();
});

// ─── Instance method: compare a plain-text password with the stored hash ──────
userSchema.methods.comparePassword = async function (candidatePassword) {
  // 'this.password' is available here because we use select:false in queries
  // but services explicitly select '+password' when needed
  return bcrypt.compare(candidatePassword, this.password);
};

// ─── Instance method: return safe public profile (no secrets) ─────────────────
userSchema.methods.toPublicProfile = function () {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    isVerified: this.isVerified,
    createdAt: this.createdAt,
  };
};

// ─── Instance method: remove a specific refresh token (logout single device) ──
userSchema.methods.removeRefreshToken = function (token) {
  this.refreshTokens = this.refreshTokens.filter((t) => t.token !== token);
};

const User = mongoose.model('User', userSchema);

export default User;