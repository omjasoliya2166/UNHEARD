import { Room } from '../models/Room.js';
import {
  generateInviteCode,
  generateRoomId,
  hashInviteCode,
} from '../utils/crypto.js';

export async function createPrivateRoom({ creatorActorId, displayName, topic }) {
  const roomId = generateRoomId();
  const inviteCode = generateInviteCode();
  const roomCodeHash = hashInviteCode(inviteCode);

  const room = await Room.create({
    roomId,
    roomCodeHash,
    roomType: 'private',
    creatorActorId,
    topic: topic || 'General Conversation',
    maxParticipants: 2,
    status: 'waiting',
    participants: [
      {
        actorId: creatorActorId,
        displayName,
        role: 'host',
        joinedAt: new Date(),
      },
    ],
  });

  return {
    room,
    inviteCode,
  };
}

export async function createRandomRoom({ actorA, actorB, topic }) {
  const roomId = generateRoomId();
  const room = await Room.create({
    roomId,
    roomType: 'random',
    creatorActorId: actorA.actorId,
    topic: topic || 'General Conversation',
    maxParticipants: 2,
    status: 'active',
    participants: [
      {
        actorId: actorA.actorId,
        displayName: actorA.displayName,
        role: actorA.role,
        joinedAt: new Date(),
      },
      {
        actorId: actorB.actorId,
        displayName: actorB.displayName,
        role: actorB.role,
        joinedAt: new Date(),
      },
    ],
  });
  return room;
}

export async function findAndJoinPrivateRoom({ inviteCode, actorId, displayName }) {
  const roomCodeHash = hashInviteCode(inviteCode);
  const room = await Room.findOne({ roomCodeHash });

  if (!room) {
    throw Object.assign(new Error('Invalid or expired invitation code'), { status: 404 });
  }

  if (room.status === 'ended') {
    throw Object.assign(new Error('This private room has already ended'), { status: 410 });
  }

  const alreadyIn = room.participants.some((p) => p.actorId === actorId);
  if (alreadyIn) {
    return room;
  }

  if (room.participants.length >= room.maxParticipants) {
    throw Object.assign(new Error('This private room is already full'), { status: 409 });
  }

  room.participants.push({
    actorId,
    displayName,
    role: 'participant',
    joinedAt: new Date(),
  });

  if (room.participants.length >= 2) {
    room.status = 'active';
  }

  await room.save();
  return room;
}

export async function endRoom(roomId, actorId = null) {
  const room = await Room.findOne({ roomId });
  if (!room) return null;

  if (actorId && room.roomType === 'private' && room.creatorActorId !== actorId) {
    // Non-creator leaving a private room doesn't necessarily destroy it unless empty,
    // but if creator ends it, mark ended.
    return room;
  }

  if (room.status !== 'ended') {
    room.status = 'ended';
    room.endedAt = new Date();
    await room.save();
  }
  return room;
}

export async function removeParticipantFromRoom(roomId, actorId) {
  const room = await Room.findOne({ roomId });
  if (!room) return null;

  room.participants = room.participants.filter((p) => p.actorId !== actorId);
  if (room.roomType === 'random' || room.participants.length === 0) {
    room.status = 'ended';
    room.endedAt = new Date();
  } else if (room.participants.length < 2 && room.status === 'active') {
    room.status = 'waiting';
  }

  await room.save();
  return room;
}
