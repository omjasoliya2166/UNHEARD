import { AnonymousSession } from '../models/AnonymousSession.js';
import { signActorToken } from '../middleware/auth.js';
import { generateAnonymousName } from '../utils/anonymousNames.js';
import { generateSessionId } from '../utils/crypto.js';
import { createSessionSchema, updateSessionSchema } from '../validators/sessionValidators.js';

function sanitizeSession(session) {
  return {
    sessionId: session.sessionId,
    actorId: `anon:${session.sessionId}`,
    anonymousName: session.anonymousName,
    role: session.role,
    selectedTopics: session.selectedTopics,
    preferences: session.preferences,
    status: session.status,
    expiresAt: session.expiresAt,
    createdAt: session.createdAt,
  };
}

export async function createAnonymousSession(req, res, next) {
  try {
    const data = createSessionSchema.parse(req.body || {});
    const sessionId = generateSessionId();
    const anonymousName = data.anonymousName || generateAnonymousName();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const session = await AnonymousSession.create({
      sessionId,
      anonymousName,
      role: data.role,
      selectedTopics: data.selectedTopics,
      expiresAt,
    });

    const token = signActorToken({ type: 'anon', sessionId: session.sessionId });
    return res.status(201).json({
      token,
      session: sanitizeSession(session),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getMySession(req, res) {
  if (req.actor.type !== 'anon') {
    return res.status(400).json({ error: 'Current authentication is a registered user account' });
  }
  return res.json({ session: sanitizeSession(req.actor.session) });
}

export async function updateMySession(req, res, next) {
  try {
    if (req.actor.type !== 'anon') {
      return res.status(400).json({ error: 'Use /api/users/me for registered accounts' });
    }

    const data = updateSessionSchema.parse(req.body || {});
    const session = req.actor.session;

    if (data.anonymousName) session.anonymousName = data.anonymousName;
    if (data.role) session.role = data.role;
    if (data.selectedTopics) session.selectedTopics = data.selectedTopics;
    if (data.preferences) {
      session.preferences = {
        ...session.preferences?.toObject?.(),
        ...session.preferences,
        ...data.preferences,
      };
    }

    await session.save();
    return res.json({ session: sanitizeSession(session) });
  } catch (err) {
    return next(err);
  }
}

export async function deleteMySession(req, res, next) {
  try {
    if (req.actor.type !== 'anon') {
      return res.status(400).json({ error: 'Not an anonymous session' });
    }

    await AnonymousSession.deleteOne({ sessionId: req.actor.sessionId });
    return res.json({ message: 'Anonymous session deleted' });
  } catch (err) {
    return next(err);
  }
}
