import { getBlockedSetForActor } from './moderationService.js';
import { createRandomRoom } from './roomService.js';

/**
 * In-memory matchmaking queues for real-time low-latency pairing.
 * Each entry: { actorId, socketId, displayName, role, topics, blockedSet, joinedAt }
 */
class MatchmakingService {
  constructor() {
    this.queues = {
      guest: [],
      interviewer: [],
    };
    this.activeRoomByActor = new Map(); // actorId -> roomId
  }

  setActorRoom(actorId, roomId) {
    if (roomId) {
      this.activeRoomByActor.set(actorId, roomId);
    } else {
      this.activeRoomByActor.delete(actorId);
    }
  }

  getActorRoom(actorId) {
    return this.activeRoomByActor.get(actorId) || null;
  }

  removeFromQueues(actorId, socketId = null) {
    for (const roleKey of ['guest', 'interviewer']) {
      this.queues[roleKey] = this.queues[roleKey].filter((entry) => {
        if (socketId && entry.socketId === socketId) return false;
        if (actorId && entry.actorId === actorId) return false;
        return true;
      });
    }
  }

  computeMatchScore(entryA, entryB) {
    const topicsA = (entryA.topics || []).filter((t) => t !== 'Random');
    const topicsB = (entryB.topics || []).filter((t) => t !== 'Random');

    if (topicsA.length === 0 || topicsB.length === 0) {
      return { score: 1, topic: topicsA[0] || topicsB[0] || 'General Conversation' };
    }

    const overlap = topicsA.filter((t) => topicsB.includes(t));
    if (overlap.length > 0) {
      return { score: 10 + overlap.length, topic: overlap[0] };
    }

    // General matching fallback if no topic overlap
    return { score: 0, topic: topicsA[0] || 'General Conversation' };
  }

  /**
   * Enqueue an actor and attempt immediate synchronous match.
   * Returns { matched: true, room, partner, topic } or { matched: false }.
   */
  async enqueueAndMatch({ actorId, socketId, displayName, role, topics = [] }) {
    if (role !== 'guest' && role !== 'interviewer') {
      throw Object.assign(new Error('Invalid role for matchmaking'), { status: 400 });
    }

    if (this.activeRoomByActor.has(actorId)) {
      throw Object.assign(new Error('You already have an active conversation'), { status: 409 });
    }

    // Fetch blocks BEFORE synchronous queue critical section
    const blockedSet = await getBlockedSetForActor(actorId);

    // Ensure no duplicate entry for this actor
    this.removeFromQueues(actorId);

    const targetRole = role === 'guest' ? 'interviewer' : 'guest';
    const candidateQueue = this.queues[targetRole];

    const incoming = {
      actorId,
      socketId,
      displayName,
      role,
      topics,
      blockedSet,
      joinedAt: Date.now(),
    };

    // Synchronous selection to prevent race conditions
    let bestIndex = -1;
    let bestScore = -1;
    let bestTopic = 'General Conversation';

    for (let i = 0; i < candidateQueue.length; i += 1) {
      const candidate = candidateQueue[i];
      if (candidate.actorId === actorId) continue;
      if (blockedSet.has(candidate.actorId) || candidate.blockedSet.has(actorId)) continue;
      if (this.activeRoomByActor.has(candidate.actorId)) continue;

      const { score, topic } = this.computeMatchScore(incoming, candidate);
      if (score > bestScore) {
        bestScore = score;
        bestIndex = i;
        bestTopic = topic;
      }
    }

    if (bestIndex === -1) {
      this.queues[role].push(incoming);
      return { matched: false };
    }

    const [partner] = candidateQueue.splice(bestIndex, 1);

    // Reserve both actors immediately before awaiting DB write
    const placeholderRoomId = 'pending';
    this.activeRoomByActor.set(actorId, placeholderRoomId);
    this.activeRoomByActor.set(partner.actorId, placeholderRoomId);

    try {
      const room = await createRandomRoom({
        actorA: incoming,
        actorB: partner,
        topic: bestTopic,
      });

      this.activeRoomByActor.set(actorId, room.roomId);
      this.activeRoomByActor.set(partner.actorId, room.roomId);

      return {
        matched: true,
        room,
        actorA: incoming,
        actorB: partner,
        topic: bestTopic,
      };
    } catch (err) {
      this.activeRoomByActor.delete(actorId);
      this.activeRoomByActor.delete(partner.actorId);
      throw err;
    }
  }

  getStats() {
    return {
      waitingGuests: this.queues.guest.length,
      waitingInterviewers: this.queues.interviewer.length,
      activeMappedActors: this.activeRoomByActor.size,
    };
  }
}

export const matchmakingService = new MatchmakingService();
