import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { AvatarStack } from '../components/Avatar.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Spinner from '../components/Spinner.jsx';
import { PRIORITIES, STATUSES, dueLabel, greeting, isOverdue, priorityMeta, statusMeta } from '../utils/format.js';

export default function Dashboard() {
  const { user } = useAuth();
  const socket = useSocket();
  const toast = useToast();
  const [data, setData] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/dashboard');
      setData(res.data);
    } catch (err) {
      toast(errMsg(err), 'error');
    }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  // New notification = something changed for me, so refresh the numbers.
  useEffect(() => {
    if (!socket) return undefined;
    socket.on('notification:new', load);
    socket.on('project:added', load);
    return () => {
      socket.off('notification:new', load);
      socket.off('project:added', load);
    };
  }, [socket, load]);

  if (!data) return <div className="center-screen"><Spinner /></div>;

  const { counts, byStatus, byPriority, upcoming, projects, recentTasks } = data;
  const firstName = user.name.split(' ')[0];

  if (counts.projects === 0) {
    return (
      <>
        <div className="page-head"><div><h1>{greeting()}, {firstName}</h1></div></div>
        <div className="panel">
          <EmptyState
            title="Your dashboard is waiting for a project"
            text="Create a project and your tasks, progress and deadlines will appear here."
            action={<Link to="/projects" className="btn btn-primary"><Plus size={18} /> Create a project</Link>}
          />
        </div>
      </>
    );
  }

  const totalTasks = counts.tasks || 1;
  const maxPriority = Math.max(1, ...Object.values(byPriority));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{greeting()}, {firstName}</h1>
          <p>
            {counts.myOpen === 0
              ? 'Nothing is waiting on you right now.'
              : `You have ${counts.myOpen} open ${counts.myOpen === 1 ? 'task' : 'tasks'} assigned to you.`}
          </p>
        </div>
        <Link to="/projects" className="btn btn-secondary">All projects</Link>
      </div>

      <div className="stats">
        <div className="panel stat lead"><span className="num">{counts.myOpen}</span><span className="lbl">My open tasks</span></div>
        <div className={`panel stat ${counts.myOverdue > 0 ? 'hot' : ''}`}><span className="num">{counts.myOverdue}</span><span className="lbl">Overdue</span></div>
        <div className="panel stat"><span className="num">{counts.myCompleted}</span><span className="lbl">Completed by me</span></div>
        <div className="panel stat"><span className="num">{counts.projects}</span><span className="lbl">{counts.projects === 1 ? 'Project' : 'Projects'}</span></div>
      </div>

      <div className="dash-grid">
        <div className="dash-col">
          <section className="panel panel-pad">
            <div className="panel-head"><h2>Upcoming deadlines</h2></div>
            {upcoming.length === 0 ? (
              <p className="muted">No deadlines on your tasks. Add a deadline to a task assigned to you and it shows up here.</p>
            ) : (
              <div className="list">
                {upcoming.map((t) => {
                  const late = isOverdue(t.dueDate, t.status);
                  return (
                    <Link key={t._id} to={`/projects/${t.project._id}`} className="row">
                      <span className="dot" style={{ '--dot': t.project.color }} />
                      <span className="grow">
                        <span className="title" style={{ display: 'block' }}>{t.title}</span>
                        <span className="small muted">{t.project.name} / {statusMeta(t.status).label}</span>
                      </span>
                      <span className={`chip ${late ? 'chip-danger' : ''}`}>{dueLabel(t.dueDate)}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          <section className="panel panel-pad">
            <div className="panel-head"><h2>Project progress</h2></div>
            <div className="list">
              {projects.map((p) => (
                <Link key={p._id} to={`/projects/${p._id}`} className="row" style={{ alignItems: 'flex-start' }}>
                  <span className="dot" style={{ '--dot': p.color, marginTop: 7 }} />
                  <span className="grow">
                    <span style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                      <span className="title">{p.name}</span>
                      <strong>{p.stats.progress}%</strong>
                    </span>
                    <span className="progress" style={{ display: 'block', margin: '8px 0 6px', '--bar': p.color }}><span style={{ width: `${p.stats.progress}%` }} /></span>
                    <span className="small muted">{p.stats.completed} of {p.stats.total} tasks done</span>
                  </span>
                  <AvatarStack users={p.members} max={3} size={26} />
                </Link>
              ))}
            </div>
          </section>
        </div>

        <div className="dash-col">
          <section className="panel panel-pad">
            <div className="panel-head"><h2>Tasks by status</h2><span className="muted small">{counts.tasks} total</span></div>
            <div className="stack-bar" role="img" aria-label="Tasks by status">
              {STATUSES.map((s) => (
                <span key={s.key} style={{ flexGrow: byStatus[s.key], background: s.color, display: byStatus[s.key] ? 'block' : 'none' }} />
              ))}
              {counts.tasks === 0 && <span style={{ flexGrow: 1, background: 'var(--line)' }} />}
            </div>
            <div className="legend">
              {STATUSES.map((s) => (
                <span key={s.key}><i className="dot" style={{ '--dot': s.color }} /> {s.label} <b>{byStatus[s.key]}</b></span>
              ))}
            </div>
            <p className="muted small" style={{ marginTop: 10 }}>{Math.round((byStatus.completed / totalTasks) * 100)}% of all tasks are completed.</p>
          </section>

          <section className="panel panel-pad">
            <div className="panel-head"><h2>Open work by priority</h2></div>
            <div className="bars">
              {PRIORITIES.slice().reverse().map((p) => (
                <div className="bar-row" key={p.key}>
                  <span>{p.label}</span>
                  <div className="progress" style={{ '--bar': p.color }}><span style={{ width: `${(byPriority[p.key] / maxPriority) * 100}%` }} /></div>
                  <em>{byPriority[p.key]}</em>
                </div>
              ))}
            </div>
          </section>

          <section className="panel panel-pad">
            <div className="panel-head"><h2>Recent activity</h2></div>
            {recentTasks.length === 0 ? (
              <p className="muted">Task activity will appear here.</p>
            ) : (
              <div className="list">
                {recentTasks.map((t) => (
                  <Link key={t._id} to={`/projects/${t.project._id}`} className="row">
                    <span className="dot" style={{ '--dot': priorityMeta(t.priority).color }} />
                    <span className="grow">
                      <span className="title" style={{ display: 'block' }}>{t.title}</span>
                      <span className="small muted">{t.project.name}</span>
                    </span>
                    <span className="chip chip-dot" style={{ '--dot': statusMeta(t.status).color }}>{statusMeta(t.status).label}</span>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
