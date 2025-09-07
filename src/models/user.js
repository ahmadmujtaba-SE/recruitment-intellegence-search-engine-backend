import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    unique: true,
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
  },
  profilePicture: {
    type: String,
    default: '',
  },
  phone: {
    code: {
      type: String,
    },
    number: {
      type: String,
      trim: true,
    },
  },
  googleId: { type: String },
  facebookId: { type: String },
  password: {
    type: String,
    minlength: [8, 'Password must be at least 8 characters long'],
  },
  role: {
    type: String,
    enum: ['recruiter', 'admin'],
    default: 'recruiter',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  verified: {
    type: Boolean,
    default: false,
  },
  active: {
    type: Boolean,
    default: true,
  },
  verifyAt: {
    type: Date,
  },
  deletedAt: { type: Date, index: true },
  planId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Plan',
    default: null,
  },

  // 🔐 2FA-related fields
  twoFactorEnabled: {
    type: Boolean,
    default: false,
  },
  twoFactorCode: {
    type: String,
  },
  twoFactorCodeExpiresAt: {
    type: Date,
  },
  twoFactorCodeUsed: {
    type: Boolean,
    default: false,
  },
});

userSchema.pre('save', function (next) {
  if (this.isModified('password')) {
    this.password = bcrypt.hashSync(this.password, 10);
  }
  next();
});

export const userModel = mongoose.model('User', userSchema);
