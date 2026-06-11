import User from '../models/User.model.js';

const UserRepository = {
  // ── Create ────────────────────────────────────────────────────────────────

  async create(userData) {
    const user = new User(userData);
    return user.save();
  },

  // ── Read ──────────────────────────────────────────────────────────────────

  async findById(id) {
    return User.findById(id);
  },

  async findByIdWithPassword(id) {
    // password is select:false by default — use this only when you need it
    return User.findById(id).select('+password');
  },

  async findByEmail(email) {
    return User.findOne({ email: email.toLowerCase() });
  },

  async findByEmailWithPassword(email) {
    return User.findOne({ email: email.toLowerCase() }).select('+password');
  },

  async findByVerificationToken(token) {
    return User.findOne({ verificationToken: token });
  },

  async findByResetToken(token) {
    return User.findOne({
      passwordResetToken: token,
      passwordResetExpires: { $gt: Date.now() }, // token must not be expired
    });
  },

  // ── Update ────────────────────────────────────────────────────────────────

  async save(user) {
    // Used after mutating an instance (e.g. pushing a refresh token)
    return user.save();
  },

  async updateById(id, updates) {
    return User.findByIdAndUpdate(id, updates, {
      new: true,           // return the updated document
      runValidators: true, // run schema validators on the update
    });
  },

  // Verify email — set isVerified:true and clear the token
  async verifyEmail(token) {
    return User.findOneAndUpdate(
      { verificationToken: token },
      {
        isVerified: true,
        verificationToken: null,
      },
      { new: true }
    );
  },

  // Clear the password reset token after use
  async clearResetToken(userId) {
    return User.findByIdAndUpdate(userId, {
      passwordResetToken: null,
      passwordResetExpires: null,
    });
  },
};

export default UserRepository;