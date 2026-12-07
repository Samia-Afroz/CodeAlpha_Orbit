import { useState } from 'react';
import { UserPlus, X } from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Modal from './Modal.jsx';
import Avatar from './Avatar.jsx';

export default function MembersModal({ open, onClose, project, onChanged, onLeft }) {
  const { user } = useAuth();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!project) return null;
  const isOwner = project.owner._id === user._id;

  const invite = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { data } = await api.post(`/projects/${project._id}/members`, { email });
      onChanged(data.project);
      setEmail('');
      toast('Member added to the project');
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (member) => {
    const leaving = member._id === user._id;
    if (!window.confirm(leaving ? 'Leave this project?' : `Remove ${member.name} from this project?`)) return;
    try {
      const { data } = await api.delete(`/projects/${project._id}/members/${member._id}`);
      if (leaving) {
        onLeft();
      } else {
        onChanged(data.project);
        toast(`${member.name} was removed`);
      }
    } catch (err) {
      toast(errMsg(err), 'error');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Team members">
      {isOwner ? (
        <form onSubmit={invite}>
          <div className="invite">
            <input className="input" type="email" placeholder="teammate@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required aria-label="Teammate email" />
            <button className="btn btn-primary" disabled={busy}><UserPlus size={17} /> Add</button>
          </div>
          <p className="muted small" style={{ marginBottom: 6 }}>Your teammate needs an Orbit account first.</p>
          {error && <div className="form-error" role="alert" style={{ margin: '10px 0' }}>{error}</div>}
        </form>
      ) : (
        <p className="muted small">Only the project owner can add or remove members.</p>
      )}

      <div style={{ marginTop: 14 }}>
        {project.members.map((m) => {
          const owner = m._id === project.owner._id;
          return (
            <div className="member-row" key={m._id}>
              <Avatar user={m} size={38} />
              <div className="grow">
                <strong>{m.name}{m._id === user._id ? ' (you)' : ''}</strong>
                <span className="muted small">{m.email}</span>
              </div>
              {owner ? (
                <span className="chip">Owner</span>
              ) : (
                (isOwner || m._id === user._id) && (
                  <button className="icon-btn" onClick={() => remove(m)} aria-label={m._id === user._id ? 'Leave project' : `Remove ${m.name}`} title={m._id === user._id ? 'Leave project' : 'Remove'}>
                    <X size={18} />
                  </button>
                )
              )}
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
