import mongoose from 'mongoose';

const participantSchema = new mongoose.Schema(
  {
    actorId: { type: String, required: true },
    displayName: { type: String, required: true },
    role: { type: String, enum: ['guest', 'interviewer', 'host', 'participant'], default: 'guest' },
    joinedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const roomSchema = new mongoose.Schema(
  {
    roomId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    roomCodeHash: {
      type: String,
      unique: true,
      sparse: true,
    },
    roomType: {
      type: String,
      enum: ['random', 'private'],
      required: true,
    },
    creatorActorId: {
      type: String,
      required: true,
    },
    participants: {
      type: [participantSchema],
      default: [],
    },
    topic: {
      type: String,
      default: 'General Conversation',
    },
    maxParticipants: {
      type: Number,
      default: 2,
    },
    status: {
      type: String,
      enum: ['waiting', 'active', 'ended'],
      default: 'waiting',
      index: true,
    },
    endedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

roomSchema.index({ roomType: 1, status: 1, createdAt: -1 });

export const Room = mongoose.model('Room', roomSchema);
