import { User } from '../models/User.js';
import { Room } from '../models/Room.js';
import { Report } from '../models/Report.js';
import { AnonymousSession } from '../models/AnonymousSession.js';
import { Guideline } from '../models/Guideline.js';
import { matchmakingService } from '../services/matchmakingService.js';
import { updateGuidelinesSchema, updateUserStatusSchema } from '../validators/userValidators.js';

export async function getDashboard(_req, res, next) {
  try {
    const [
      totalUsers,
      activeAnonymousSessions,
      activeRoomsCount,
      totalRoomsCount,
      pendingReportsCount,
      totalReportsCount,
      activeRooms,
      recentReports,
    ] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      AnonymousSession.countDocuments({ status: 'active', expiresAt: { $gt: new Date() } }),
      Room.countDocuments({ status: { $in: ['waiting', 'active'] } }),
      Room.countDocuments(),
      Report.countDocuments({ status: 'pending' }),
      Report.countDocuments(),
      Room.find({ status: { $in: ['waiting', 'active'] } })
        .sort({ createdAt: -1 })
        .limit(20)
        .select('roomId roomType topic status participants createdAt')
        .lean(),
      Report.find().sort({ createdAt: -1 }).limit(10).lean(),
    ]);

    return res.json({
      metrics: {
        totalUsers,
        activeAnonymousSessions,
        activeRoomsCount,
        totalRoomsCount,
        pendingReportsCount,
        totalReportsCount,
        queueStats: matchmakingService.getStats(),
      },
      activeRooms,
      recentReports,
    });
  } catch (err) {
    return next(err);
  }
}

export async function listUsers(req, res, next) {
  try {
    const users = await User.find({ role: 'user' })
      .sort({ createdAt: -1 })
      .limit(100)
      .select('username email status role preferences.anonymousName createdAt')
      .lean();
    return res.json({ users });
  } catch (err) {
    return next(err);
  }
}

export async function updateUserStatus(req, res, next) {
  try {
    const { userId } = req.params;
    const data = updateUserStatusSchema.parse(req.body);

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    if (user.role === 'admin') {
      return res.status(403).json({ error: 'Cannot modify admin account status' });
    }

    user.status = data.status;
    await user.save();

    return res.json({
      user: {
        id: user._id.toString(),
        username: user.username,
        email: user.email,
        status: user.status,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getGuidelines(_req, res, next) {
  try {
    let doc = await Guideline.findOne({ slug: 'community-guidelines' }).lean();
    if (!doc) {
      doc = await Guideline.create({ slug: 'community-guidelines' });
    }
    return res.json({ guidelines: doc });
  } catch (err) {
    return next(err);
  }
}

export async function updateGuidelines(req, res, next) {
  try {
    const data = updateGuidelinesSchema.parse(req.body);
    const doc = await Guideline.findOneAndUpdate(
      { slug: 'community-guidelines' },
      {
        $set: {
          title: data.title,
          items: data.items,
          updatedBy: req.actor.actorId,
        },
      },
      { new: true, upsert: true }
    );
    return res.json({ guidelines: doc });
  } catch (err) {
    return next(err);
  }
}
