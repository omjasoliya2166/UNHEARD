import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { resolveActorFromToken } from '../middleware/auth.js';
import { registerSocketHandlers } from './handlers.js';

export function initSocketIO(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.clientUrl.split(',').map((s) => s.trim()),
      credentials: true,
    },
    pingTimeout: 25000,
    pingInterval: 10000,
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      const actor = await resolveActorFromToken(token);
      if (!actor) {
        return next(new Error('Unauthorized socket connection'));
      }
      socket.data.actor = actor;
      return next();
    } catch {
      return next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    registerSocketHandlers(io, socket);
  });

  return io;
}
