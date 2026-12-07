import { useEffect, useRef, useState } from 'react';
import { Send, Trash2 } from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Modal from './Modal.jsx';
import Avatar from './Avatar.jsx';
import { PRIORITIES, STATUSES, timeAgo } from '../utils/format.js';

const blankForm = (status) => ({
  title: '', description: '', status, priority: 'medium', dueDate: '', assignees: [],
});

// Create a task (task = null) or edit one. Existing tasks also show their comments.
export default function TaskModal({ open, onClose, project, task, defaultStatus = 'todo', onSaved, onDeleted }) {
  const { user } = useAuth();
  const socket = useSocket();
  const toast = useToast();

  const [form, setForm] = useState(blankForm(defaultStatus));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const listRef = useRef(null);
  const taskId = task?._id;

  // Fill the form when the modal opens (not on every live update, so typing is never overwritten).
  useEffect(() => {
    if (!open) return;
    setError('');
    setText('');
    if (task) {
      setForm({
        title: task.title,
        description: task.description || '',
        status: task.status,
        priority: task.priority,
        dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
        assignees: task.assignees.map((a) => a._id),
      });
    } else {
      setForm(blankForm(defaultStatus));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, taskId, defaultStatus]);

  // Load comments for an existing task.
  useEffect(() => {
    if (!open || !taskId) {
      setComments([]);
      return;
    }
    api.get(`/tasks/${taskId}/comments`).then((res) => setComments(res.data.comments)).catch(() => {});
  }, [open, taskId]);

  // Live comments from teammates.
  useEffect(() => {
    if (!socket || !open || !taskId) return undefined;
    const onCreated = ({ comment, taskId: id }) => {
      if (id !== taskId) return;
      setComments((prev) => (prev.some((c) => c._id === comment._id) ? prev : [...prev, comment]));
    };
    const onDeletedComment = ({ commentId, taskId: id }) => {
      if (id === taskId) setComments((prev) => prev.filter((c) => c._id !== commentId));
    };
    socket.on('comment:created', onCreated);
    socket.on('comment:deleted', onDeletedComment);
    return () => {
      socket.off('comment:created', onCreated);
      socket.off('comment:deleted', onDeletedComment);
    };
  }, [socket, open, taskId]);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [comments.length]);

  if (!open) return null;

  const isOwner = project.owner._id === user._id;
  const canDelete = task && (task.createdBy?._id === user._id || isOwner);

  const toggleAssignee = (id) =>
    setForm((f) => ({
      ...f,
      assignees: f.assignees.includes(id) ? f.assignees.filter((a) => a !== id) : [...f.assignees, id],
    }));

  const save = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const payload = { ...form, dueDate: form.dueDate || null };
    try {
      const { data } = task
        ? await api.put(`/tasks/${task._id}`, payload)
        : await api.post(`/projects/${project._id}/tasks`, payload);
      onSaved(data.task);
      toast(task ? 'Task saved' : 'Task created');
      onClose();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm('Delete this task and its comments? This cannot be undone.')) return;
    try {
      await api.delete(`/tasks/${task._id}`);
      onDeleted(task._id);
      toast('Task deleted');
      onClose();
    } catch (err) {
      setError(errMsg(err));
    }
  };

  const sendComment = async () => {
    const value = text.trim();
    if (!value) return;
    try {
      const { data } = await api.post(`/tasks/${task._id}/comments`, { text: value });
      setComments((prev) => (prev.some((c) => c._id === data.comment._id) ? prev : [...prev, data.comment]));
      setText('');
    } catch (err) {
      toast(errMsg(err), 'error');
    }
  };

  const deleteComment = async (id) => {
    try {
      await api.delete(`/comments/${id}`);
      setComments((prev) => prev.filter((c) => c._id !== id));
    } catch (err) {
      toast(errMsg(err), 'error');
    }
  };

  const onCommentKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendComment();
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={task ? 'Task details' : 'New task'} size={task ? 'lg' : 'md'}>
      <div className={task ? 'task-layout' : ''}>
        <form className="form-grid" onSubmit={save}>
          {error && <div className="form-error" role="alert">{error}</div>}

          <div className="field">
            <label htmlFor="t-title">Title</label>
            <input id="t-title" className="input" value={form.title} maxLength={140} placeholder="What needs to be done?" onChange={(e) => setForm({ ...form, title: e.target.value })} required autoFocus />
          </div>

          <div className="field">
            <label htmlFor="t-desc">Description</label>
            <textarea id="t-desc" className="textarea" value={form.description} maxLength={2000} placeholder="Add details, links or acceptance criteria" onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>

          <div className="field">
            <span className="label">Status</span>
            <div className="seg">
              {STATUSES.map((s) => (
                <button type="button" key={s.key} className={form.status === s.key ? 'on' : ''} style={{ '--c': s.color }} onClick={() => setForm({ ...form, status: s.key })}>
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="form-row">
            <div className="field">
              <span className="label">Priority</span>
              <div className="seg">
                {PRIORITIES.map((p) => (
                  <button type="button" key={p.key} className={form.priority === p.key ? 'on' : ''} style={{ '--c': p.color }} onClick={() => setForm({ ...form, priority: p.key })}>
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="field">
              <label htmlFor="t-due">Deadline</label>
              <input id="t-due" type="date" className="input" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </div>
          </div>

          <div className="field">
            <span className="label">Assigned to</span>
            <div className="assignee-picker">
              {project.members.map((m) => (
                <button type="button" key={m._id} className={`pick ${form.assignees.includes(m._id) ? 'on' : ''}`} onClick={() => toggleAssignee(m._id)} aria-pressed={form.assignees.includes(m._id)}>
                  <Avatar user={m} size={24} /> {m.name}
                </button>
              ))}
            </div>
          </div>

          <div className="modal-actions" style={{ justifyContent: 'space-between' }}>
            {canDelete ? (
              <button type="button" className="btn btn-danger" onClick={remove}><Trash2 size={16} /> Delete</button>
            ) : <span />}
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
              <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving...' : task ? 'Save changes' : 'Create task'}</button>
            </div>
          </div>
        </form>

        {task && (
          <section className="comments" aria-label="Comments">
            <h3>Comments {comments.length > 0 && <span className="muted">({comments.length})</span>}</h3>
            <div className="comment-list" ref={listRef}>
              {comments.length === 0 && <p className="muted small">No comments yet. Start the conversation about this task.</p>}
              {comments.map((c) => (
                <div className="comment" key={c._id}>
                  <Avatar user={c.author} size={30} />
                  <div className="bubble">
                    <div className="who">
                      <span><strong>{c.author?.name}</strong> <span className="muted">{timeAgo(c.createdAt)}</span></span>
                      {(c.author?._id === user._id || isOwner) && (
                        <button className="icon-btn" style={{ width: 26, height: 26 }} onClick={() => deleteComment(c._id)} aria-label="Delete comment">
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                    <p>{c.text}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="comment-form">
              <textarea className="textarea" placeholder="Write a comment (Enter to send)" value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} onKeyDown={onCommentKey} aria-label="Write a comment" />
              <button className="btn btn-primary" style={{ height: 44 }} onClick={sendComment} disabled={!text.trim()} aria-label="Send comment">
                <Send size={17} />
              </button>
            </div>
          </section>
        )}
      </div>
    </Modal>
  );
}
