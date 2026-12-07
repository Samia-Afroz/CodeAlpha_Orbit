import Task from '../models/Task.js';

// Adds { stats: { total, todo, in_progress, review, completed, progress } } to each lean project.
export async function attachStats(projects) {
  if (!projects.length) return projects;

  const rows = await Task.aggregate([
    { $match: { project: { $in: projects.map((p) => p._id) } } },
    { $group: { _id: { project: '$project', status: '$status' }, count: { $sum: 1 } } },
  ]);

  const map = {};
  for (const r of rows) {
    const key = String(r._id.project);
    map[key] = map[key] || { total: 0, todo: 0, in_progress: 0, review: 0, completed: 0 };
    map[key][r._id.status] = r.count;
    map[key].total += r.count;
  }

  return projects.map((p) => {
    const s = map[String(p._id)] || { total: 0, todo: 0, in_progress: 0, review: 0, completed: 0 };
    return { ...p, stats: { ...s, progress: s.total ? Math.round((s.completed / s.total) * 100) : 0 } };
  });
}
