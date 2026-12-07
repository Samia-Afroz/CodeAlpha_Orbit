import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import { useSocket } from '../context/SocketContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { AvatarStack } from '../components/Avatar.jsx';
import ProjectFormModal from '../components/ProjectFormModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Spinner from '../components/Spinner.jsx';

export default function Projects() {
  const socket = useSocket();
  const toast = useToast();
  const navigate = useNavigate();
  const [projects, setProjects] = useState(null);
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/projects');
      setProjects(data.projects);
    } catch (err) {
      toast(errMsg(err), 'error');
      setProjects([]);
    }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  // Someone added or removed me from a project: refresh the list.
  useEffect(() => {
    if (!socket) return undefined;
    socket.on('project:added', load);
    socket.on('project:removed', load);
    return () => {
      socket.off('project:added', load);
      socket.off('project:removed', load);
    };
  }, [socket, load]);

  const filtered = useMemo(
    () => (projects || []).filter((p) => p.name.toLowerCase().includes(query.toLowerCase())),
    [projects, query]
  );

  if (!projects) return <div className="center-screen"><Spinner /></div>;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Projects</h1>
          <p>Every board you own or have been invited to.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setCreating(true)}><Plus size={18} /> New project</button>
      </div>

      {projects.length > 0 && (
        <div className="toolbar">
          <div className="search">
            <Search size={17} />
            <input className="input" placeholder="Search projects" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search projects" />
          </div>
        </div>
      )}

      {projects.length === 0 ? (
        <div className="panel">
          <EmptyState
            title="Start your first project"
            text="Create a board, invite your team and add the first task. It only takes a minute."
            action={<button className="btn btn-primary" onClick={() => setCreating(true)}><Plus size={18} /> New project</button>}
          />
        </div>
      ) : filtered.length === 0 ? (
        <p className="muted">No project matches "{query}".</p>
      ) : (
        <div className="project-grid">
          {filtered.map((p) => (
            <Link key={p._id} to={`/projects/${p._id}`} className="panel project-card" style={{ '--accent': p.color }}>
              <div>
                <h3>{p.name}</h3>
              </div>
              <p>{p.description || 'No description yet.'}</p>
              <div>
                <div className="meta small muted" style={{ marginBottom: 8 }}>
                  <span>{p.stats.completed} of {p.stats.total} tasks done</span>
                  <strong style={{ color: 'var(--ink)' }}>{p.stats.progress}%</strong>
                </div>
                <div className="progress" style={{ '--bar': p.color }}><span style={{ width: `${p.stats.progress}%` }} /></div>
              </div>
              <div className="meta">
                <AvatarStack users={p.members} max={5} />
                <span className="small muted">{p.members.length} {p.members.length === 1 ? 'member' : 'members'}</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <ProjectFormModal
        open={creating}
        onClose={() => setCreating(false)}
        project={null}
        onSaved={(p) => { toast('Project created'); navigate(`/projects/${p._id}`); }}
      />
    </>
  );
}
