import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 24,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    preferences: {
      anonymousName: { type: String, trim: true, maxlength: 40 },
      preferredRole: { type: String, enum: ['guest', 'interviewer'], default: 'guest' },
      selectedTopics: { type: [String], default: [] },
      voiceModEnabled: { type: Boolean, default: false },
      voiceModIntensity: { type: Number, min: 0, max: 100, default: 35 },
      voiceModPreset: { type: String, enum: ['warm_lower', 'clear_higher', 'soft_radio'], default: 'warm_lower' },
      preferredMicId: { type: String, default: '' },
      relayOnly: { type: Boolean, default: false },
    },
    status: {
      type: String,
      enum: ['active', 'suspended', 'banned'],
      default: 'active',
    },
    resetTokenHash: { type: String, default: null },
    resetTokenExpiresAt: { type: Date, default: null },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

userSchema.index({ status: 1, createdAt: -1 });

export const User = mongoose.model('User', userSchema);
