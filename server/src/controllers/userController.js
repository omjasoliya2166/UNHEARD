import { User } from '../models/User.js';
import { AnonymousSession } from '../models/AnonymousSession.js';
import { Block } from '../models/Block.js';
import { updateUserSchema } from '../validators/userValidators.js';

export async function getProfile(req, res) {
  const user = req.actor.user;
  return res.json({
    user: {
      id: user._id.toString(),
      username: user.username,
      email: user.email,
      role: user.role,
      status: user.status,
      preferences: user.preferences,
      createdAt: user.createdAt,
    },
  });
}

export async function updateProfile(req, res, next) {
  try {
    const data = updateUserSchema.parse(req.body || {});
    const user = req.actor.user;

    if (data.preferences) {
      user.preferences = {
        ...user.preferences?.toObject?.(),
        ...user.preferences,
        ...data.preferences,
      };
    }

    await user.save();
    return res.json({
      user: {
        id: user._id.toString(),
        username: user.username,
        email: user.email,
        role: user.role,
        status: user.status,
        preferences: user.preferences,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteAccount(req, res, next) {
  try {
    const actorId = req.actor.actorId;
    await User.deleteOne({ _id: req.actor.userId });
    await Block.deleteMany({ $or: [{ blockerId: actorId }, { blockedId: actorId }] });
    await AnonymousSession.deleteMany({ sessionId: req.actor.userId });
    return res.json({ message: 'Account deleted permanently' });
  } catch (err) {
    return next(err);
  }
}
