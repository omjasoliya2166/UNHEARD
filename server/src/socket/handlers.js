import { Room } from '../models/Room.js';
import { matchmakingService } from '../services/matchmakingService.js';
import {
  createPrivateRoom,
  endRoom,
  findAndJoinPrivateRoom,
  removeParticipantFromRoom,
} from '../services/roomService.js';
import { createBlock, createReport } from '../services/moderationService.js';
import { REPORT_REASONS, ROLES, TOPICS } from '../utils/topics.js';

async function verifyRoomMembership(roomId, actorId) {
  if (!roomId || typeof roomId !== 'string') return null;
  const room = await Room.findOne({ roomId });
  if (!room || room.status === 'ended') return null;
  const isMember = room.participants.some((p) => p.actorId === actorId);
  return isMember ? room : null;
}

export function registerSocketHandlers(io, socket) {
  const actor = socket.data.actor;
  const actorId = actor.actorId;

  // Personal room for direct signaling/match notifications
  socket.join(`actor:${actorId}`);

  // ── MATCHMAKING ──────────────────────────────────────────────────────────────
  socket.on('join_queue', async (payload = {}, ack) => {
    try {
      const role = ROLES.includes(payload.role) ? payload.role : actor.preferredRole || 'guest';
      const topics = Array.isArray(payload.topics)
        ? payload.topics.filter((t) => TOPICS.includes(t))
        : actor.selectedTopics || [];

      const result = await matchmakingService.enqueueAndMatch({
        actorId,
        socketId: socket.id,
        displayName: actor.displayName,
        role,
        topics,
      });

      if (!result.matched) {
        if (typeof ack === 'function') ack({ ok: true, status: 'searching' });
        return;
      }

      const { room, actorA, actorB, topic } = result;

      // Join both sockets to the room channel
      const socketA = io.sockets.sockets.get(actorA.socketId);
      const socketB = io.sockets.sockets.get(actorB.socketId);
      if (socketA) socketA.join(room.roomId);
      if (socketB) socketB.join(room.roomId);

      // actorA (incoming) initiates the WebRTC offer
      io.to(actorA.socketId).emit('match_found', {
        roomId: room.roomId,
        roomType: 'random',
        topic,
        initiator: true,
        partner: {
          actorId: actorB.actorId,
          displayName: actorB.displayName,
          role: actorB.role,
        },
        self: {
          actorId: actorA.actorId,
          displayName: actorA.displayName,
          role: actorA.role,
        },
      });

      io.to(actorB.socketId).emit('match_found', {
        roomId: room.roomId,
        roomType: 'random',
        topic,
        initiator: false,
        partner: {
          actorId: actorA.actorId,
          displayName: actorA.displayName,
          role: actorA.role,
        },
        self: {
          actorId: actorB.actorId,
          displayName: actorB.displayName,
          role: actorB.role,
        },
      });

      if (typeof ack === 'function') ack({ ok: true, status: 'matched', roomId: room.roomId });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
      else socket.emit('error_event', { error: err.message });
    }
  });

  socket.on('leave_queue', (_payload, ack) => {
    matchmakingService.removeFromQueues(actorId, socket.id);
    socket.emit('matching_cancelled', { reason: 'cancelled_by_user' });
    if (typeof ack === 'function') ack({ ok: true });
  });

  // ── PRIVATE ROOMS ────────────────────────────────────────────────────────────
  socket.on('create_room', async (payload = {}, ack) => {
    try {
      if (matchmakingService.getActorRoom(actorId)) {
        throw new Error('You already have an active conversation');
      }

      const topic = TOPICS.includes(payload.topic) ? payload.topic : 'General Conversation';
      const { room, inviteCode } = await createPrivateRoom({
        creatorActorId: actorId,
        displayName: actor.displayName,
        topic,
      });

      matchmakingService.setActorRoom(actorId, room.roomId);
      socket.join(room.roomId);

      const response = {
        ok: true,
        roomId: room.roomId,
        inviteCode,
        topic: room.topic,
        status: room.status,
        isCreator: true,
        self: {
          actorId,
          displayName: actor.displayName,
          role: 'host',
        },
      };

      socket.emit('room_joined', response);
      if (typeof ack === 'function') ack(response);
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  socket.on('join_room', async (payload = {}, ack) => {
    try {
      let room;
      if (payload.roomId) {
        room = await verifyRoomMembership(payload.roomId, actorId);
        if (!room) throw new Error('Room not found or access denied');
      } else if (payload.inviteCode) {
        if (matchmakingService.getActorRoom(actorId)) {
          throw new Error('You already have an active conversation');
        }
        room = await findAndJoinPrivateRoom({
          inviteCode: payload.inviteCode,
          actorId,
          displayName: actor.displayName,
        });
      } else {
        throw new Error('Invitation code or roomId is required');
      }

      matchmakingService.setActorRoom(actorId, room.roomId);
      socket.join(room.roomId);

      const otherParticipants = room.participants.filter((p) => p.actorId !== actorId);
      const selfParticipant = room.participants.find((p) => p.actorId === actorId);

      const joinPayload = {
        ok: true,
        roomId: room.roomId,
        roomType: room.roomType,
        topic: room.topic,
        status: room.status,
        isCreator: room.creatorActorId === actorId,
        initiator: otherParticipants.length > 0 && room.creatorActorId !== actorId,
        partner: otherParticipants[0] || null,
        self: selfParticipant,
      };

      socket.emit('room_joined', joinPayload);

      // Notify existing participant(s) that a peer joined
      if (otherParticipants.length > 0) {
        socket.to(room.roomId).emit('room_joined', {
          roomId: room.roomId,
          roomType: room.roomType,
          topic: room.topic,
          status: room.status,
          isCreator: true,
          initiator: false,
          partner: selfParticipant,
          self: otherParticipants[0],
        });
      }

      if (typeof ack === 'function') ack(joinPayload);
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  // ── WEBRTC SIGNALING ─────────────────────────────────────────────────────────
  socket.on('webrtc_offer', async (payload = {}) => {
    const room = await verifyRoomMembership(payload.roomId, actorId);
    if (!room || !payload.sdp) return;
    socket.to(room.roomId).emit('webrtc_offer', {
      roomId: room.roomId,
      fromActorId: actorId,
      sdp: payload.sdp,
    });
  });

  socket.on('webrtc_answer', async (payload = {}) => {
    const room = await verifyRoomMembership(payload.roomId, actorId);
    if (!room || !payload.sdp) return;
    socket.to(room.roomId).emit('webrtc_answer', {
      roomId: room.roomId,
      fromActorId: actorId,
      sdp: payload.sdp,
    });
  });

  socket.on('webrtc_ice_candidate', async (payload = {}) => {
    const room = await verifyRoomMembership(payload.roomId, actorId);
    if (!room || !payload.candidate) return;
    socket.to(room.roomId).emit('webrtc_ice_candidate', {
      roomId: room.roomId,
      fromActorId: actorId,
      candidate: payload.candidate,
    });
  });

  // ── PARTICIPANT STATE & ROOM LIFECYCLE ───────────────────────────────────────
  socket.on('participant_muted', async (payload = {}) => {
    const room = await verifyRoomMembership(payload.roomId, actorId);
    if (!room) return;
    socket.to(room.roomId).emit('participant_muted', {
      roomId: room.roomId,
      actorId,
    });
  });

  socket.on('participant_unmuted', async (payload = {}) => {
    const room = await verifyRoomMembership(payload.roomId, actorId);
    if (!room) return;
    socket.to(room.roomId).emit('participant_unmuted', {
      roomId: room.roomId,
      actorId,
    });
  });

  socket.on('room_left', async (payload = {}, ack) => {
    try {
      const roomId = payload.roomId || matchmakingService.getActorRoom(actorId);
      if (!roomId) {
        if (typeof ack === 'function') ack({ ok: true });
        return;
      }

      const room = await Room.findOne({ roomId });
      matchmakingService.setActorRoom(actorId, null);
      socket.leave(roomId);

      if (room && room.status !== 'ended') {
        if (room.roomType === 'private' && room.creatorActorId === actorId && payload.endForAll) {
          await endRoom(roomId, actorId);
          for (const p of room.participants) {
            matchmakingService.setActorRoom(p.actorId, null);
          }
          io.to(roomId).emit('room_ended', { roomId, reason: 'ended_by_host' });
        } else {
          const updated = await removeParticipantFromRoom(roomId, actorId);
          socket.to(roomId).emit('room_left', { roomId, actorId });
          if (updated?.status === 'ended') {
            for (const p of room.participants) {
              matchmakingService.setActorRoom(p.actorId, null);
            }
            socket.to(roomId).emit('room_ended', { roomId, reason: 'participant_left' });
          }
        }
      }

      if (typeof ack === 'function') ack({ ok: true });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  // ── MODERATION EVENTS ────────────────────────────────────────────────────────
  socket.on('report_user', async (payload = {}, ack) => {
    try {
      const { roomId, reportedActorId, reason, description } = payload;
      const room = await Room.findOne({ roomId });
      if (!room) throw new Error('Room not found');

      const isReporterInRoom = room.participants.some((p) => p.actorId === actorId);
      const isReportedInRoom = room.participants.some((p) => p.actorId === reportedActorId);
      if (!isReporterInRoom || !isReportedInRoom) {
        throw new Error('Unauthorized report target');
      }
      if (!REPORT_REASONS.includes(reason)) {
        throw new Error('Invalid report reason');
      }

      const report = await createReport({
        reporterSessionId: actorId,
        reportedSessionId: reportedActorId,
        roomId,
        reason,
        description,
      });

      if (typeof ack === 'function') ack({ ok: true, reportId: report._id.toString() });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  socket.on('block_user', async (payload = {}, ack) => {
    try {
      const { roomId, blockedActorId } = payload;
      const room = await Room.findOne({ roomId });
      if (!room) throw new Error('Room not found');

      const isBlockerInRoom = room.participants.some((p) => p.actorId === actorId);
      const isBlockedInRoom = room.participants.some((p) => p.actorId === blockedActorId);
      if (!isBlockerInRoom || !isBlockedInRoom) {
        throw new Error('Unauthorized block target');
      }

      await createBlock(actorId, blockedActorId);
      if (typeof ack === 'function') ack({ ok: true });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  // ── DISCONNECT CLEANUP ───────────────────────────────────────────────────────
  socket.on('disconnect', async () => {
    matchmakingService.removeFromQueues(actorId, socket.id);

    const activeRoomId = matchmakingService.getActorRoom(actorId);
    if (activeRoomId && activeRoomId !== 'pending') {
      matchmakingService.setActorRoom(actorId, null);
      const room = await Room.findOne({ roomId: activeRoomId });
      if (room && room.status !== 'ended') {
        const updated = await removeParticipantFromRoom(activeRoomId, actorId);
        socket.to(activeRoomId).emit('participant_disconnected', {
          roomId: activeRoomId,
          actorId,
        });
        if (updated?.status === 'ended') {
          for (const p of room.participants) {
            matchmakingService.setActorRoom(p.actorId, null);
          }
          socket.to(activeRoomId).emit('room_ended', {
            roomId: activeRoomId,
            reason: 'participant_disconnected',
          });
        }
      }
    }
  });
}
