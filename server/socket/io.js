// Holds the Socket.IO instance so controllers can emit events.
let io = null;

export const setIO = (instance) => {
  io = instance;
};

export const getIO = () => io;

export const emitToProject = (projectId, event, payload) => {
  if (io) io.to(`project:${projectId}`).emit(event, payload);
};

export const emitToUser = (userId, event, payload) => {
  if (io) io.to(`user:${userId}`).emit(event, payload);
};

// Make every socket of a user leave a project room (used when removing a member).
export const removeUserFromProjectRoom = (userId, projectId) => {
  if (io) io.in(`user:${userId}`).socketsLeave(`project:${projectId}`);
};
