import bcrypt from 'bcrypt';
import { User } from '../models/User.js';
import { signActorToken } from '../middleware/auth.js';
import { generateAnonymousName } from '../utils/anonymousNames.js';
import { generateResetToken, hashToken } from '../utils/crypto.js';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../validators/authValidators.js';

function sanitizeUser(user) {
  return {
    id: user._id.toString(),
    username: user.username,
    email: user.email,
    role: user.role,
    status: user.status,
    preferences: user.preferences,
    createdAt: user.createdAt,
  };
}

export async function register(req, res, next) {
  try {
    const data = registerSchema.parse(req.body);
    const existing = await User.findOne({
      $or: [{ email: data.email }, { username: data.username }],
    });
    if (existing) {
      return res.status(409).json({
        error: existing.email === data.email ? 'Email is already registered' : 'Username is already taken',
      });
    }

    const passwordHash = await bcrypt.hash(data.password, 12);
    const user = await User.create({
      username: data.username,
      email: data.email,
      passwordHash,
      role: 'user',
      preferences: {
        anonymousName: data.anonymousName || generateAnonymousName(),
        preferredRole: 'guest',
        selectedTopics: [],
        voiceModEnabled: false,
        voiceModIntensity: 35,
        voiceModPreset: 'warm_lower',
        preferredMicId: '',
        relayOnly: false,
      },
    });

    const token = signActorToken({ type: 'user', userId: user._id.toString(), role: user.role });
    return res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const data = loginSchema.parse(req.body);
    const user = await User.findOne({ email: data.email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const valid = await bcrypt.compare(data.password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (user.status === 'banned') {
      return res.status(403).json({ error: 'This account has been banned' });
    }
    if (user.status === 'suspended') {
      return res.status(403).json({ error: 'This account is currently suspended' });
    }

    const token = signActorToken({ type: 'user', userId: user._id.toString(), role: user.role });
    return res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    return next(err);
  }
}

export async function logout(_req, res) {
  // Stateless JWT; client clears stored token
  return res.json({ message: 'Logged out successfully' });
}

export async function getMe(req, res) {
  return res.json({ user: sanitizeUser(req.actor.user) });
}

export async function forgotPassword(req, res, next) {
  try {
    const data = forgotPasswordSchema.parse(req.body);
    const user = await User.findOne({ email: data.email });
    if (user) {
      const { raw, hash } = generateResetToken();
      user.resetTokenHash = hash;
      user.resetTokenExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
      await user.save();

      if (process.env.NODE_ENV !== 'production') {
        console.log(`[DEV Password Reset Token for ${user.email}]: ${raw}`);
      }
    }

    return res.json({
      message: 'If an account with that email exists, password reset instructions have been generated.',
    });
  } catch (err) {
    return next(err);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const data = resetPasswordSchema.parse(req.body);
    const tokenHash = hashToken(data.token);
    const user = await User.findOne({
      resetTokenHash: tokenHash,
      resetTokenExpiresAt: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired reset token' });
    }

    user.passwordHash = await bcrypt.hash(data.password, 12);
    user.resetTokenHash = null;
    user.resetTokenExpiresAt = null;
    await user.save();

    return res.json({ message: 'Password updated successfully' });
  } catch (err) {
    return next(err);
  }
}
