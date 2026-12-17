import { getIceServers } from '../config/iceServers.js';
import { TOPICS, REPORT_REASONS } from '../utils/topics.js';

export function getPublicConfig(_req, res) {
  return res.json({
    topics: TOPICS,
    reportReasons: REPORT_REASONS,
  });
}

export function getRtcConfig(_req, res) {
  return res.json(getIceServers());
}
