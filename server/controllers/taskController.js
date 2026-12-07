import mongoose from 'mongoose';
import Task, { STATUSES, PRIORITIES } from '../models/Task.js';
import Comment from '../models/Comment.js';
import Notification from '../models/Notification.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getMemberProject, isOwner } from '../utils/access.js';
import { notify } from '../utils/notify.js';
import { emitToProject } from '../socket/io.js';

const populateTask = (query) =>
  query
    .populate('assignees', 'name email avatarColor')
    .populate('createdBy', 'name avatarColor');

// Keep only assignee ids that really belong to the project.
const cleanAssignees = (ids, project) => {
  if (!Array.isArray(ids)) return [];
  const memberIds = project.members.map(String);
  return [...new Set(ids.map(String))].filter((id) => memberIds.includes(id));
};

const parseDate = (value, res) => {
  if (value === null || value === '') return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    res.status(400);
    throw new Error('Invalid due date');
  }
  return d;
};

// GET /api/projects/:projectId/tasks
export const listTasks = asyncHandler(async (req, res) => {
  await getMemberProject(req.params.projectId, req.user._id, res);
  const tasks = await populateTask(Task.find({ project: req.params.projectId }).sort({ position: 1 }));
  res.json({ tasks });
});

// POST /api/projects/:projectId/tasks
export const createTask = asyncHandler(async (req, res) => {
  const project = await getMemberProject(req.params.projectId, req.user._id, res);
  const { title, description, status, priority, dueDate, assignees } = req.body;

  if (!title || !String(title).trim()) {
    res.status(400);
    throw new Error('Task title is required');
  }
  if (status && !STATUSES.includes(status)) {
    res.status(400);
    throw new Error('Invalid status');
  }
  if (priority && !PRIORITIES.includes(priority)) {
    res.status(400);
    throw new Error('Invalid priority');
  }

  const task = await Task.create({
    project: project._id,
    title,
    description,
    status: status || 'todo',
    priority: priority || 'medium',
    dueDate: dueDate ? parseDate(dueDate, res) : null,
    assignees: cleanAssignees(assignees, project),
    createdBy: req.user._id,
    position: Date.now(),
    completedAt: status === 'completed' ? new Date() : null,
  });

  const full = await populateTask(Task.findById(task._id));
  emitToProject(project._id, 'task:created', { task: full });

  await notify({
    users: task.assignees,
    actor: req.user,
    type: 'task_assigned',
    message: `${req.user.name} assigned you to "${task.title}"`,
    project: project._id,
    task: task._id,
  });

  res.status(201).json({ task: full });
});

// PUT /api/tasks/:id
export const updateTask = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400);
    throw new Error('Invalid task id');
  }
  const task = await Task.findById(req.params.id);
  if (!task) {
    res.status(404);
    throw new Error('Task not found');
  }
  const project = await getMemberProject(task.project, req.user._id, res);

  const { title, description, status, priority, dueDate, assignees } = req.body;
  const previousStatus = task.status;
  const previousAssignees = task.assignees.map(String);

  if (title !== undefined) {
    if (!String(title).trim()) {
      res.status(400);
      throw new Error('Task title cannot be empty');
    }
    task.title = title;
  }
  if (description !== undefined) task.description = description;
  if (priority !== undefined) {
    if (!PRIORITIES.includes(priority)) {
      res.status(400);
      throw new Error('Invalid priority');
    }
    task.priority = priority;
  }
  if (dueDate !== undefined) task.dueDate = parseDate(dueDate, res);
  if (assignees !== undefined) task.assignees = cleanAssignees(assignees, project);
  if (status !== undefined && status !== task.status) {
    if (!STATUSES.includes(status)) {
      res.status(400);
      throw new Error('Invalid status');
    }
    task.status = status;
    task.position = Date.now(); // moved cards land at the bottom of the new column
    task.completedAt = status === 'completed' ? new Date() : null;
  }

  await task.save();
  const full = await populateTask(Task.findById(task._id));
  emitToProject(project._id, 'task:updated', { task: full });

  // Notify people who were newly assigned.
  const newlyAssigned = task.assignees.filter((id) => !previousAssignees.includes(String(id)));
  await notify({
    users: newlyAssigned,
    actor: req.user,
    type: 'task_assigned',
    message: `${req.user.name} assigned you to "${task.title}"`,
    project: project._id,
    task: task._id,
  });

  // Tell the creator when their task is completed by someone else.
  if (previousStatus !== 'completed' && task.status === 'completed') {
    await notify({
      users: [task.createdBy],
      actor: req.user,
      type: 'task_completed',
      message: `${req.user.name} completed "${task.title}"`,
      project: project._id,
      task: task._id,
    });
  }

  res.json({ task: full });
});

// DELETE /api/tasks/:id  (task creator or project owner)
export const deleteTask = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400);
    throw new Error('Invalid task id');
  }
  const task = await Task.findById(req.params.id);
  if (!task) {
    res.status(404);
    throw new Error('Task not found');
  }
  const project = await getMemberProject(task.project, req.user._id, res);

  const isCreator = task.createdBy.toString() === req.user._id.toString();
  if (!isCreator && !isOwner(project, req.user._id)) {
    res.status(403);
    throw new Error('Only the task creator or the project owner can delete this task');
  }

  await Promise.all([
    Comment.deleteMany({ task: task._id }),
    Notification.deleteMany({ task: task._id }),
  ]);
  await task.deleteOne();

  emitToProject(project._id, 'task:deleted', {
    taskId: String(task._id),
    projectId: String(project._id),
  });
  res.json({ message: 'Task deleted' });
});
