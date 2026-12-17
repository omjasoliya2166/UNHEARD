import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AnonymousSession } from '../models/AnonymousSession.js';

export function signActorToken(payload) {
  return jwt.sign(payload, env.jwtSecret, { expiresIn: '24h' });
}

export async function resolveActorFromToken(token) {
  if (!token) return null;

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch {
    return null;
  }

  if (decoded.type === 'user' && decoded.userId) {
    const user = await User.findById(decoded.userId).select('-passwordHash -resetTokenHash -resetTokenExpiresAt');
    if (!user || user.status !== 'active') return null;

    return {
      type: 'user',
      actorId: `user:${user._id.toString()}`,
      userId: user._id.toString(),
      role: user.role, // 'user' | 'admin'
      displayName: user.preferences?.anonymousName || user.username,
      preferredRole: user.preferences?.preferredRole || 'guest',
      selectedTopics: user.preferences?.selectedTopics || [],
      preferences: user.preferences || {},
      user,
    };
  }

  if (decoded.type === 'anon' && decoded.sessionId) {
    const session = await AnonymousSession.findOne({
      sessionId: decoded.sessionId,
      status: 'active',
      expiresAt: { $gt: new Date() },
    });
    if (!session) return null;

    return {
      type: 'anon',
      actorId: `anon:${session.sessionId}`,
      sessionId: session.sessionId,
      role: 'guest_account',
      displayName: session.anonymousName,
      preferredRole: session.role || 'guest',
      selectedTopics: session.selectedTopics || [],
      preferences: session.preferences || {},
      session,
    };
  }

  return null;
}

export async function requireActor(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
    const actor = await resolveActorFromToken(token);
    if (!actor) {
      return res.status(401).json({ error: 'Valid session or account authentication required' });
    }
    req.actor = actor;
    return next();
  } catch (err) {
    return next(err);
  }
}

export async function requireRegisteredUser(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
    const actor = await resolveActorFromToken(token);
    if (!actor || actor.type !== 'user') {
      return res.status(401).json({ error: 'Registered account authentication required' });
    }
    req.actor = actor;
    return next();
  } catch (err) {
    return next(err);
  }
}

export async function requireAdmin(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
    const actor = await resolveActorFromToken(token);
    if (!actor || actor.type !== 'user' || actor.role !== 'admin') {
      return res.status(403).json({ error: 'Admin privileges required' });
    }
    req.actor = actor;
    return next();
  } catch (err) {
    return next(err);
  }
}
