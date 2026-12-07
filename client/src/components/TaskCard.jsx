import { Calendar, MessageSquare } from 'lucide-react';
import { AvatarStack } from './Avatar.jsx';
import { priorityMeta, formatDate, isOverdue } from '../utils/format.js';

// One card on the board. Drag it to another column, or click to open it.
export default function TaskCard({ task, dragging, onOpen, onDragStart, onDragEnd }) {
  const priority = priorityMeta(task.priority);
  const late = isOverdue(task.dueDate, task.status);

  return (
    <div
      className={`card-task ${dragging ? 'dragging' : ''}`}
      style={{ '--pc': priority.color }}
      draggable
      role="button"
      tabIndex={0}
      onClick={() => onOpen(task)}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen(task))}
      onDragStart={(e) => onDragStart(e, task)}
      onDragEnd={onDragEnd}
    >
      <span className="chip chip-dot" style={{ '--dot': priority.color, justifySelf: 'start' }}>
        {priority.label}
      </span>
      <span className="t-title">{task.title}</span>
      <div className="t-foot">
        <div className="t-meta">
          {task.dueDate && (
            <span className={late ? 'late' : ''}>
              <Calendar size={14} /> {formatDate(task.dueDate)}
            </span>
          )}
          {task.commentCount > 0 && (
            <span>
              <MessageSquare size={14} /> {task.commentCount}
            </span>
          )}
        </div>
        <AvatarStack users={task.assignees} max={3} size={26} />
      </div>
    </div>
  );
}
