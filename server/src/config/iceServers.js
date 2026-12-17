import { env } from './env.js';

export function getIceServers() {
  const iceServers = [];

  if (env.stunServers.length > 0) {
    iceServers.push({ urls: env.stunServers });
  }

  if (env.turnServers.length > 0 && env.turnUsername && env.turnCredential) {
    iceServers.push({
      urls: env.turnServers,
      username: env.turnUsername,
      credential: env.turnCredential,
    });
  }

  return {
    iceServers,
    turnConfigured: env.turnServers.length > 0 && Boolean(env.turnUsername && env.turnCredential),
  };
}
