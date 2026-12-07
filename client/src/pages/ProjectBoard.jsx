import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { AvatarStack } from '../components/Avatar.jsx';
import TaskCard from '../components/TaskCard.jsx';
import TaskModal from '../components/TaskModal.jsx';
import MembersModal from '../components/MembersModal.jsx';
import ProjectFormModal from '../components/ProjectFormModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Spinner from '../components/Spinner.jsx';
import { PRIORITIES, STATUSES } from '../utils/format.js';

// Add the task if it is new, replace it if it already exists.
const upsert = (list, task) =>
  list.some((t) => t._id === task._id) ? list.map((t) => (t._id === task._id ? task : t)) : [...list, task];

export default function ProjectBoard() {
  const { id } = useParams();
  const { user } = useAuth();
  const socket = useSocket();
  const toast = useToast();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState('');
  const [onlineIds, setOnlineIds] = useState([]);

  const [taskModal, setTaskModal] = useState({ open: false, task: null, status: 'todo' });
  const [membersOpen, setMembersOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const [dragId, setDragId] = useState(null);
  const [overCol, setOverCol] = useState(null);

  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState('all');
  const [assignee, setAssignee] = useState('all');

  // ---- Load project + tasks ----
  useEffect(() => {
    let cancelled = false;
    setProject(null);
    setError('');
    Promise.all([api.get(`/projects/${id}`), api.get(`/projects/${id}/tasks`)])
      .then(([p, t]) => {
        if (cancelled) return;
        setProject(p.data.project);
        setTasks(t.data.tasks);
      })
      .catch((err) => !cancelled && setError(errMsg(err)));
    return () => { cancelled = true; };
  }, [id]);

  // ---- Real-time updates (Socket.IO) ----
  useEffect(() => {
    if (!socket) return undefined;

    const join = () => socket.emit('project:join', id);
    join();
    socket.on('connect', join); // re-join automatically after a reconnect

    const onCreated = ({ task }) => setTasks((prev) => upsert(prev, task));
    const onUpdated = ({ task }) => setTasks((prev) => upsert(prev, task));
    const onDeleted = ({ taskId }) => setTasks((prev) => prev.filter((t) => t._id !== taskId));
    const onCommentCreated = ({ taskId, commentCount }) =>
      setTasks((prev) => prev.map((t) => (t._id === taskId ? { ...t, commentCount } : t)));
    const onCommentDeleted = onCommentCreated;
    const onProjectUpdated = ({ project: p }) => setProject(p);
    const onProjectDeleted = () => { toast('This project was deleted by its owner', 'info'); navigate('/projects'); };
    const onRemoved = ({ projectId }) => {
      if (projectId === id) { toast('You were removed from this project', 'info'); navigate('/projects'); }
    };
    const onPresence = ({ projectId, userIds }) => projectId === id && setOnlineIds(userIds);

    socket.on('task:created', onCreated);
    socket.on('task:updated', onUpdated);
    socket.on('task:deleted', onDeleted);
    socket.on('comment:created', onCommentCreated);
    socket.on('comment:deleted', onCommentDeleted);
    socket.on('project:updated', onProjectUpdated);
    socket.on('project:deleted', onProjectDeleted);
    socket.on('project:removed', onRemoved);
    socket.on('presence:update', onPresence);

    return () => {
      socket.emit('project:leave', id);
      socket.off('connect', join);
      socket.off('task:created', onCreated);
      socket.off('task:updated', onUpdated);
      socket.off('task:deleted', onDeleted);
      socket.off('comment:created', onCommentCreated);
      socket.off('comment:deleted', onCommentDeleted);
      socket.off('project:updated', onProjectUpdated);
      socket.off('project:deleted', onProjectDeleted);
      socket.off('project:removed', onRemoved);
      socket.off('presence:update', onPresence);
    };
  }, [socket, id, navigate, toast]);

  // ---- Filtering ----
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (q && !t.title.toLowerCase().includes(q)) return false;
      if (priority !== 'all' && t.priority !== priority) return false;
      if (assignee === 'mine' && !t.assignees.some((a) => a._id === user._id)) return false;
      if (assignee === 'none' && t.assignees.length > 0) return false;
      if (!['all', 'mine', 'none'].includes(assignee) && !t.assignees.some((a) => a._id === assignee)) return false;
      return true;
    });
  }, [tasks, search, priority, assignee, user._id]);

  const byStatus = useCallback(
    (status) => visible.filter((t) => t.status === status).sort((a, b) => a.position - b.position),
    [visible]
  );

  // ---- Drag and drop ----
  const moveTask = async (taskId, status) => {
    const task = tasks.find((t) => t._id === taskId);
    if (!task || task.status === status) return;

    const before = tasks;
    setTasks((prev) => prev.map((t) => (t._id === taskId ? { ...t, status, position: Date.now() } : t)));
    try {
      const { data } = await api.put(`/tasks/${taskId}`, { status });
      setTasks((prev) => upsert(prev, data.task));
    } catch (err) {
      setTasks(before);
      toast(errMsg(err), 'error');
    }
  };

  const onDrop = (e, status) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain') || dragId;
    setOverCol(null);
    setDragId(null);
    if (taskId) moveTask(taskId, status);
  };

  const deleteProject = async () => {
    if (!window.confirm(`Delete "${project.name}" with all its tasks and comments? This cannot be undone.`)) return;
    try {
      await api.delete(`/projects/${project._id}`);
      toast('Project deleted');
      navigate('/projects');
    } catch (err) {
      toast(errMsg(err), 'error');
    }
  };

  // ---- Render ----
  if (error) {
    return (
      <div className="panel">
        <EmptyState title="Cannot open this project" text={error} action={<Link className="btn btn-primary" to="/projects">Back to projects</Link>} />
      </div>
    );
  }
  if (!project) return <div className="center-screen"><Spinner /></div>;

  const isOwner = project.owner._id === user._id;
  const total = tasks.length;
  const done = tasks.filter((t) => t.status === 'completed').length;
  const progress = total ? Math.round((done / total) * 100) : 0;

  return (
    <>
      <div className="board-head">
        <div className="board-title" style={{ '--accent': project.color }}>
          <span className="mark" />
          <div style={{ minWidth: 0 }}>
            <h1>{project.name}</h1>
            {project.description && <p>{project.description}</p>}
          </div>
        </div>

        <div className="board-actions">
          <button className="btn btn-secondary" onClick={() => setMembersOpen(true)} aria-label="Manage team members">
            <AvatarStack users={project.members} max={4} size={24} onlineIds={onlineIds} />
            <Users size={16} /> {project.members.length}
          </button>
          {isOwner && (
            <>
              <button className="icon-btn" onClick={() => setEditOpen(true)} aria-label="Edit project" title="Edit project"><Pencil size={18} /></button>
              <button className="icon-btn" onClick={deleteProject} aria-label="Delete project" title="Delete project"><Trash2 size={18} /></button>
            </>
          )}
          <button className="btn btn-primary" onClick={() => setTaskModal({ open: true, task: null, status: 'todo' })}>
            <Plus size={18} /> New task
          </button>
        </div>
      </div>

      <div className="panel panel-pad" style={{ marginBottom: 18, display: 'flex', alignItems: 'center', gap: 16 }}>
        <strong style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}>{progress}%</strong>
        <div style={{ flex: 1 }}>
          <div className="progress" style={{ '--bar': project.color }}><span style={{ width: `${progress}%` }} /></div>
        </div>
        <span className="muted small">{done} of {total} tasks completed</span>
      </div>

      <div className="filters">
        <div className="search">
          <Search size={17} />
          <input className="input" style={{ height: 38 }} placeholder="Search tasks" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search tasks" />
        </div>
        <select className="select" value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Filter by priority">
          <option value="all">All priorities</option>
          {PRIORITIES.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
        </select>
        <select className="select" value={assignee} onChange={(e) => setAssignee(e.target.value)} aria-label="Filter by person">
          <option value="all">Everyone</option>
          <option value="mine">Assigned to me</option>
          <option value="none">Unassigned</option>
          {project.members.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
        </select>
      </div>

      <div className="board">
        {STATUSES.map((col) => {
          const items = byStatus(col.key);
          const share = total ? Math.round((tasks.filter((t) => t.status === col.key).length / total) * 100) : 0;
          return (
            <section
              key={col.key}
              className={`column ${overCol === col.key ? 'over' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setOverCol(col.key); }}
              onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOverCol(null); }}
              onDrop={(e) => onDrop(e, col.key)}
              aria-label={col.label}
            >
              <div className="column-head">
                <span className="ring" style={{ '--c': col.color, '--p': share }} title={`${share}% of all tasks`}>
                  <span>{items.length}</span>
                </span>
                <h3>{col.label}</h3>
                <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={() => setTaskModal({ open: true, task: null, status: col.key })} aria-label={`Add task to ${col.label}`}>
                  <Plus size={17} />
                </button>
              </div>

              <div className="cards">
                {items.map((t) => (
                  <TaskCard
                    key={t._id}
                    task={t}
                    dragging={dragId === t._id}
                    onOpen={(task) => setTaskModal({ open: true, task, status: task.status })}
                    onDragStart={(e, task) => { e.dataTransfer.setData('text/plain', task._id); e.dataTransfer.effectAllowed = 'move'; setDragId(task._id); }}
                    onDragEnd={() => { setDragId(null); setOverCol(null); }}
                  />
                ))}
                {items.length === 0 && (
                  <div className="col-empty">{tasks.length === 0 ? 'Add the first task' : 'Drop a task here'}</div>
                )}
              </div>
            </section>
          );
        })}
      </div>
      <p className="muted small" style={{ marginTop: 6 }}>Tip: drag cards between columns. On a phone, open a card and change its status.</p>

      <TaskModal
        open={taskModal.open}
        onClose={() => setTaskModal((m) => ({ ...m, open: false }))}
        project={project}
        task={taskModal.task}
        defaultStatus={taskModal.status}
        onSaved={(task) => setTasks((prev) => upsert(prev, task))}
        onDeleted={(taskId) => setTasks((prev) => prev.filter((t) => t._id !== taskId))}
      />
      <MembersModal
        open={membersOpen}
        onClose={() => setMembersOpen(false)}
        project={project}
        onChanged={setProject}
        onLeft={() => { toast('You left the project'); navigate('/projects'); }}
      />
      <ProjectFormModal open={editOpen} onClose={() => setEditOpen(false)} project={project} onSaved={(p) => { setProject(p); toast('Project updated'); }} />
    </>
  );
}
