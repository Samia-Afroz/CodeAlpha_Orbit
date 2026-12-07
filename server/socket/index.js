import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Project from '../models/Project.js';
import { setIO } from './io.js';

export function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true },
  });
  setIO(io);

  // 1) Authenticate every connection with the same JWT used by the REST API.
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('No token'));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('_id');
      if (!user) return next(new Error('User not found'));
      socket.data.userId = String(user._id);
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  // Tell everyone in a project room who is currently online.
  const broadcastPresence = async (projectId) => {
    const sockets = await io.in(`project:${projectId}`).fetchSockets();
    const userIds = [...new Set(sockets.map((s) => s.data.userId))];
    io.to(`project:${projectId}`).emit('presence:update', { projectId, userIds });
  };

  io.on('connection', (socket) => {
    // Personal room: used for notifications.
    socket.join(`user:${socket.data.userId}`);

    socket.on('project:join', async (projectId) => {
      try {
        const ok = await Project.exists({ _id: projectId, members: socket.data.userId });
        if (!ok) return;
        socket.join(`project:${projectId}`);
        broadcastPresence(projectId);
      } catch {
        /* ignore invalid ids */
      }
    });

    socket.on('project:leave', (projectId) => {
      socket.leave(`project:${projectId}`);
      broadcastPresence(projectId);
    });

    socket.on('disconnecting', () => {
      const projectRooms = [...socket.rooms]
        .filter((r) => r.startsWith('project:'))
        .map((r) => r.replace('project:', ''));
      // Wait a tick so the socket has actually left the room.
      setTimeout(() => projectRooms.forEach(broadcastPresence), 150);
    });
  });

  return io;
}
