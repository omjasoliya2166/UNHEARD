import { Block } from '../models/Block.js';
import { Report } from '../models/Report.js';

export async function getBlockedSetForActor(actorId) {
  const blocks = await Block.find({
    $or: [{ blockerId: actorId }, { blockedId: actorId }],
  }).lean();

  const blockedSet = new Set();
  for (const b of blocks) {
    if (b.blockerId === actorId) blockedSet.add(b.blockedId);
    if (b.blockedId === actorId) blockedSet.add(b.blockerId);
  }
  return blockedSet;
}

export async function isBlockedBetween(actorA, actorB) {
  const existing = await Block.findOne({
    $or: [
      { blockerId: actorA, blockedId: actorB },
      { blockerId: actorB, blockedId: actorA },
    ],
  }).lean();
  return Boolean(existing);
}

export async function createBlock(blockerId, blockedId) {
  if (!blockerId || !blockedId || blockerId === blockedId) {
    throw Object.assign(new Error('Invalid block target'), { status: 400 });
  }
  await Block.updateOne(
    { blockerId, blockedId },
    { $setOnInsert: { blockerId, blockedId } },
    { upsert: true }
  );
  return { blockerId, blockedId };
}

export async function createReport({ reporterSessionId, reportedSessionId, roomId, reason, description }) {
  if (reporterSessionId === reportedSessionId) {
    throw Object.assign(new Error('Cannot report yourself'), { status: 400 });
  }
  const report = await Report.create({
    reporterSessionId,
    reportedSessionId,
    roomId,
    reason,
    description: description || '',
  });
  return report;
}
