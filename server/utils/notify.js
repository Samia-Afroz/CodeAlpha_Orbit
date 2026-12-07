import Notification from '../models/Notification.js';
import { emitToUser } from '../socket/io.js';

/**
 * Creates notifications and pushes them live over Socket.IO.
 * The person who caused the event (actor) never notifies themselves.
 */
export async function notify({ users, actor, type, message, project, task }) {
  const ids = [...new Set(users.map((u) => String(u._id || u)))].filter(
    (id) => id !== String(actor._id)
  );
  if (!ids.length) return;

  const docs = await Notification.insertMany(
    ids.map((user) => ({ user, actor: actor._id, type, message, project, task }))
  );

  for (const doc of docs) {
    emitToUser(doc.user, 'notification:new', {
      ...doc.toObject(),
      actor: { _id: actor._id, name: actor.name, avatarColor: actor.avatarColor },
    });
  }
}
