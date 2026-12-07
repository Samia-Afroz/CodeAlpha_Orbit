export const STATUSES = [
  { key: 'todo', label: 'To Do', color: '#7B7F9E' },
  { key: 'in_progress', label: 'In Progress', color: '#3D8BFD' },
  { key: 'review', label: 'Review', color: '#F59F00' },
  { key: 'completed', label: 'Completed', color: '#12B886' },
];

export const PRIORITIES = [
  { key: 'low', label: 'Low', color: '#7B7F9E' },
  { key: 'medium', label: 'Medium', color: '#3D8BFD' },
  { key: 'high', label: 'High', color: '#F76707' },
  { key: 'urgent', label: 'Urgent', color: '#E5246B' },
];

export const PROJECT_COLORS = [
  '#3D5AFE', '#7048E8', '#E5246B', '#F76707', '#F59F00', '#12B886', '#0CA6C9', '#2B2F5E',
];

export const statusMeta = (key) => STATUSES.find((s) => s.key === key) || STATUSES[0];
export const priorityMeta = (key) => PRIORITIES.find((p) => p.key === key) || PRIORITIES[1];

export const initials = (name = '') =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?';

const localISODate = (d = new Date()) => {
  const off = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - off).toISOString().slice(0, 10);
};

// Due dates are stored as date-only (UTC midnight), so we compare the date part only.
export const isOverdue = (dueDate, status) =>
  Boolean(dueDate) && status !== 'completed' && dueDate.slice(0, 10) < localISODate();

export const formatDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })
    : '';

export const dueLabel = (iso) => {
  if (!iso) return '';
  const today = localISODate();
  const date = iso.slice(0, 10);
  const diff = Math.round((new Date(date) - new Date(today)) / 86400000);
  if (diff === 0) return 'Due today';
  if (diff === 1) return 'Due tomorrow';
  if (diff === -1) return 'Due yesterday';
  if (diff < 0) return `${Math.abs(diff)} days overdue`;
  if (diff < 7) return `Due in ${diff} days`;
  return `Due ${formatDate(iso)}`;
};

export const timeAgo = (iso) => {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

export const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
};
