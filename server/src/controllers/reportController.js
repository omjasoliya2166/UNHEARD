import { Report } from '../models/Report.js';
import { Room } from '../models/Room.js';
import { createReport } from '../services/moderationService.js';
import { createReportSchema, updateReportSchema } from '../validators/reportValidators.js';

export async function submitReport(req, res, next) {
  try {
    const data = createReportSchema.parse(req.body);
    const room = await Room.findOne({ roomId: data.roomId });
    if (!room) {
      return res.status(404).json({ error: 'Conversation room not found' });
    }

    const isReporterInRoom = room.participants.some((p) => p.actorId === req.actor.actorId);
    const isReportedInRoom = room.participants.some((p) => p.actorId === data.reportedSessionId);

    if (!isReporterInRoom || !isReportedInRoom) {
      return res.status(403).json({ error: 'Report must reference participants from your conversation' });
    }

    const report = await createReport({
      reporterSessionId: req.actor.actorId,
      reportedSessionId: data.reportedSessionId,
      roomId: data.roomId,
      reason: data.reason,
      description: data.description,
    });

    return res.status(201).json({
      report: {
        id: report._id.toString(),
        reason: report.reason,
        status: report.status,
        createdAt: report.createdAt,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function listReports(req, res, next) {
  try {
    const status = req.query.status;
    const filter = status ? { status } : {};
    const reports = await Report.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    return res.json({ reports });
  } catch (err) {
    return next(err);
  }
}

export async function updateReport(req, res, next) {
  try {
    const { reportId } = req.params;
    const data = updateReportSchema.parse(req.body);

    const report = await Report.findByIdAndUpdate(
      reportId,
      {
        $set: {
          status: data.status,
          ...(data.adminNotes !== undefined ? { adminNotes: data.adminNotes } : {}),
        },
      },
      { new: true }
    );

    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    return res.json({ report });
  } catch (err) {
    return next(err);
  }
}
