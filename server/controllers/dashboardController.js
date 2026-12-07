import Project from '../models/Project.js';
import Task from '../models/Task.js';
import asyncHandler from '../utils/asyncHandler.js';
import { attachStats } from '../utils/stats.js';

// GET /api/dashboard
export const getDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const projects = await Project.find({ members: userId })
    .sort({ updatedAt: -1 })
    .populate('members', 'name avatarColor')
    .lean();
  const projectIds = projects.map((p) => p._id);

  const startOfToday = new Date(new Date().toISOString().slice(0, 10)); // UTC midnight
  const inMyProjects = { project: { $in: projectIds } };
  const mine = { ...inMyProjects, assignees: userId };

  const [statusRows, priorityRows, myTotal, myCompleted, myOverdue, upcoming, recentTasks, withStats] =
    await Promise.all([
      Task.aggregate([{ $match: inMyProjects }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      Task.aggregate([
        { $match: { ...inMyProjects, status: { $ne: 'completed' } } },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),
      Task.countDocuments(mine),
      Task.countDocuments({ ...mine, status: 'completed' }),
      Task.countDocuments({ ...mine, status: { $ne: 'completed' }, dueDate: { $lt: startOfToday } }),
      Task.find({ ...mine, status: { $ne: 'completed' }, dueDate: { $ne: null } })
        .sort({ dueDate: 1 })
        .limit(8)
        .populate('project', 'name color')
        .populate('assignees', 'name avatarColor'),
      Task.find(inMyProjects)
        .sort({ updatedAt: -1 })
        .limit(6)
        .populate('project', 'name color')
        .populate('assignees', 'name avatarColor'),
      attachStats(projects),
    ]);

  const byStatus = { todo: 0, in_progress: 0, review: 0, completed: 0 };
  statusRows.forEach((r) => { byStatus[r._id] = r.count; });
  const byPriority = { low: 0, medium: 0, high: 0, urgent: 0 };
  priorityRows.forEach((r) => { byPriority[r._id] = r.count; });

  const totalTasks = Object.values(byStatus).reduce((a, b) => a + b, 0);

  res.json({
    counts: {
      projects: projects.length,
      tasks: totalTasks,
      completed: byStatus.completed,
      myTasks: myTotal,
      myCompleted,
      myOpen: myTotal - myCompleted,
      myOverdue,
    },
    byStatus,
    byPriority,
    upcoming,
    recentTasks,
    projects: withStats.slice(0, 6),
  });
});
