import { useEffect, useState } from 'react';
import api, { errMsg } from '../api/client.js';
import Modal from './Modal.jsx';
import { PROJECT_COLORS } from '../utils/format.js';

// Used for both "New project" (project = null) and "Edit project".
export default function ProjectFormModal({ open, onClose, project, onSaved }) {
  const [form, setForm] = useState({ name: '', description: '', color: PROJECT_COLORS[0] });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setForm({
        name: project?.name || '',
        description: project?.description || '',
        color: project?.color || PROJECT_COLORS[0],
      });
      setError('');
    }
  }, [open, project]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { data } = project
        ? await api.put(`/projects/${project._id}`, form)
        : await api.post('/projects', form);
      onSaved(data.project);
      onClose();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={project ? 'Edit project' : 'New project'}>
      <form className="form-grid" onSubmit={submit}>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="field">
          <label htmlFor="p-name">Project name</label>
          <input id="p-name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Website redesign" maxLength={80} required autoFocus />
        </div>
        <div className="field">
          <label htmlFor="p-desc">Description</label>
          <textarea id="p-desc" className="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What is this project about?" maxLength={500} />
        </div>
        <div className="field">
          <span className="label">Colour</span>
          <div className="swatches">
            {PROJECT_COLORS.map((c) => (
              <button type="button" key={c} className={`swatch ${form.color === c ? 'selected' : ''}`} style={{ '--c': c }} onClick={() => setForm({ ...form, color: c })} aria-label={`Colour ${c}`} aria-pressed={form.color === c} />
            ))}
          </div>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving...' : project ? 'Save changes' : 'Create project'}</button>
        </div>
      </form>
    </Modal>
  );
}
