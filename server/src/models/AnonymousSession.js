import mongoose from 'mongoose';

const anonymousSessionSchema = new mongoose.Schema(
  {
    sessionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    anonymousName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40,
    },
    role: {
      type: String,
      enum: ['guest', 'interviewer'],
      default: 'guest',
    },
    selectedTopics: {
      type: [String],
      default: [],
    },
    preferences: {
      voiceModEnabled: { type: Boolean, default: false },
      voiceModIntensity: { type: Number, min: 0, max: 100, default: 35 },
      voiceModPreset: { type: String, enum: ['warm_lower', 'clear_higher', 'soft_radio'], default: 'warm_lower' },
      preferredMicId: { type: String, default: '' },
      relayOnly: { type: Boolean, default: false },
    },
    status: {
      type: String,
      enum: ['active', 'suspended', 'ended'],
      default: 'active',
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

// MongoDB TTL index automatically cleans up expired anonymous sessions
anonymousSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const AnonymousSession = mongoose.model('AnonymousSession', anonymousSessionSchema);
