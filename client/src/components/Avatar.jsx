import { initials } from '../utils/format.js';

// Round avatar made from initials (no images needed).
export default function Avatar({ user, size = 30, online = false, className = '' }) {
  if (!user) return null;
  return (
    <span
      className={`avatar ${online ? 'online' : ''} ${className}`}
      style={{ '--size': `${size}px`, '--bg': user.avatarColor }}
      title={user.name}
    >
      {initials(user.name)}
    </span>
  );
}

// A row of overlapping avatars, e.g. <AvatarStack users={members} max={4} />
export function AvatarStack({ users = [], max = 4, size = 28, onlineIds = [] }) {
  const shown = users.slice(0, max);
  const extra = users.length - shown.length;
  return (
    <span className="avatar-stack">
      {shown.map((u) => (
        <Avatar key={u._id} user={u} size={size} online={onlineIds.includes(u._id)} />
      ))}
      {extra > 0 && (
        <span className="avatar avatar-more" style={{ '--size': `${size}px` }}>
          +{extra}
        </span>
      )}
    </span>
  );
}
