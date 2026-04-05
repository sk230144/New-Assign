import { Server } from 'socket.io';
import { env } from '../config/env.js';

export const createSocketServer = (server) =>
  new Server(server, {
    cors: {
      origin: env.clientUrl,
      credentials: true,
    },
  }).on('connection', (socket) => {
    socket.on('auth:join', ({ userId, tenantId }) => {
      if (userId) {
        socket.join(`user:${userId}`);
      }

      if (tenantId) {
        socket.join(`tenant:${tenantId}`);
      }
    });
  });
