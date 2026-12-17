import { Room } from '../models/Room.js';
import {
  createPrivateRoom,
  findAndJoinPrivateRoom,
} from '../services/roomService.js';
import { createRoomSchema, joinRoomSchema } from '../validators/roomValidators.js';

function sanitizeRoom(room) {
  return {
    roomId: room.roomId,
    roomType: room.roomType,
    topic: room.topic,
    status: room.status,
    maxParticipants: room.maxParticipants,
    creatorActorId: room.creatorActorId,
    participants: room.participants.map((p) => ({
      actorId: p.actorId,
      displayName: p.displayName,
      role: p.role,
      joinedAt: p.joinedAt,
    })),
    createdAt: room.createdAt,
    endedAt: room.endedAt,
  };
}

export async function createRoomHandler(req, res, next) {
  try {
    const data = createRoomSchema.parse(req.body || {});
    const { room, inviteCode } = await createPrivateRoom({
      creatorActorId: req.actor.actorId,
      displayName: req.actor.displayName,
      topic: data.topic,
    });

    return res.status(201).json({
      room: sanitizeRoom(room),
      inviteCode,
    });
  } catch (err) {
    return next(err);
  }
}

export async function joinRoomHandler(req, res, next) {
  try {
    const data = joinRoomSchema.parse(req.body || {});
    const room = await findAndJoinPrivateRoom({
      inviteCode: data.inviteCode,
      actorId: req.actor.actorId,
      displayName: req.actor.displayName,
    });

    return res.json({ room: sanitizeRoom(room) });
  } catch (err) {
    return next(err);
  }
}

export async function getRoomHandler(req, res, next) {
  try {
    const { roomId } = req.params;
    const room = await Room.findOne({ roomId });
    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    const isMember = room.participants.some((p) => p.actorId === req.actor.actorId);
    if (!isMember && req.actor.role !== 'admin') {
      return res.status(403).json({ error: 'You are not a participant of this room' });
    }

    return res.json({ room: sanitizeRoom(room) });
  } catch (err) {
    return next(err);
  }
}
