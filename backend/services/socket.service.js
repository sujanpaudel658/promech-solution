import { Server } from 'socket.io';
import env from '../config/env.js';
import { resolveUser } from '../middleware/auth.js';
import { COOKIE_NAME } from '../utils/token.js';

let io = null;

const readCookie = (header = '', name) => {
  const match = header.split(';').find((c) => c.trim().startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split('=').slice(1).join('=').trim()) : null;
};

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin || origin === env.clientUrl) return callback(null, true);
        return callback(null, false);
      },
      credentials: true,
    },
  });

  // Visitors may connect without signing in: they only ever receive the public
  // "catalog:changed" broadcast. Private rooms require a valid session.
  io.use(async (socket, next) => {
    socket.user = null;
    const token = socket.handshake.auth?.token || readCookie(socket.handshake.headers.cookie, COOKIE_NAME);
    if (token) {
      try {
        socket.user = await resolveUser(token);
      } catch {
        socket.user = null;
      }
    }
    next();
  });

  io.on('connection', (socket) => {
    if (!socket.user) return;
    socket.join(`user:${socket.user._id}`);
    if (socket.user.role === 'admin') socket.join('admins');
  });

  return io;
};

export const emitToAdmins = (event, payload) => io?.to('admins').emit(event, payload);

export const emitToUser = (userId, event, payload) => io?.to(`user:${userId}`).emit(event, payload);

/** Tells every connected browser that products, categories or stock levels changed. */
export const emitCatalogChanged = (reason) => io?.emit('catalog:changed', { reason, at: Date.now() });
