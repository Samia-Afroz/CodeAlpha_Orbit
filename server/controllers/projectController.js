import mongoose from 'mongoose';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import Comment from '../models/Comment.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getMemberProject, isOwner, populateProject } from '../utils/access.js';
import { attachStats } from '../utils/stats.js';
import { notify } from '../utils/notify.js';
import { emitToProject, emitToUser, removeUserFromProjectRoom } from '../socket/io.js';

// GET /api/projects  -> every project I belong to, with progress stats
export const listProjects = asyncHandler(async (req, res) => {
  const projects = await populateProject(
    Project.find({ members: req.user._id }).sort({ updatedAt: -1 })
  ).lean();
  res.json({ projects: await attachStats(projects) });
});

// POST /api/projects
export const createProject = asyncHandler(async (req, res) => {
  const { name, description, color } = req.body;
  if (!name || !String(name).trim()) {
    res.status(400);
    throw new Error('Project name is required');
  }

  const project = await Project.create({
    name,
    description,
    color,
    owner: req.user._id,
    members: [req.user._id],
  });

  const lean = await populateProject(Project.findById(project._id)).lean();
  const [withStats] = await attachStats([lean]);
  res.status(201).json({ project: withStats });
});

// GET /api/projects/:id
export const getProject = asyncHandler(async (req, res) => {
  await getMemberProject(req.params.id, req.user._id, res);
  const lean = await populateProject(Project.findById(req.params.id)).lean();
  const [withStats] = await attachStats([lean]);
  res.json({ project: withStats });
});

// PUT /api/projects/:id  (owner only)
export const updateProject = asyncHandler(async (req, res) => {
  const project = await getMemberProject(req.params.id, req.user._id, res);
  if (!isOwner(project, req.user._id)) {
    res.status(403);
    throw new Error('Only the project owner can edit the project');
  }

  const { name, description, color } = req.body;
  if (name !== undefined) {
    if (!String(name).trim()) {
      res.status(400);
      throw new Error('Project name cannot be empty');
    }
    project.name = name;
  }
  if (description !== undefined) project.description = description;
  if (color !== undefined) project.color = color;
  await project.save();

  const lean = await populateProject(Project.findById(project._id)).lean();
  const [withStats] = await attachStats([lean]);
  emitToProject(project._id, 'project:updated', { project: withStats });
  res.json({ project: withStats });
});

// DELETE /api/projects/:id  (owner only)
export const deleteProject = asyncHandler(async (req, res) => {
  const project = await getMemberProject(req.params.id, req.user._id, res);
  if (!isOwner(project, req.user._id)) {
    res.status(403);
    throw new Error('Only the project owner can delete the project');
  }

  await Promise.all([
    Task.deleteMany({ project: project._id }),
    Comment.deleteMany({ project: project._id }),
    Notification.deleteMany({ project: project._id }),
  ]);
  await project.deleteOne();

  emitToProject(project._id, 'project:deleted', { projectId: String(project._id) });
  res.json({ message: 'Project deleted' });
});

// POST /api/projects/:id/members  { email }  (owner only)
export const addMember = asyncHandler(async (req, res) => {
  const project = await getMemberProject(req.params.id, req.user._id, res);
  if (!isOwner(project, req.user._id)) {
    res.status(403);
    throw new Error('Only the project owner can add members');
  }

  const email = String(req.body.email || '').toLowerCase().trim();
  if (!email) {
    res.status(400);
    throw new Error('Enter the email address of the person to add');
  }

  const user = await User.findOne({ email });
  if (!user) {
    res.status(404);
    throw new Error('No Orbit account uses that email. Ask them to register first.');
  }
  if (project.members.some((m) => m.toString() === user._id.toString())) {
    res.status(400);
    throw new Error(`${user.name} is already in this project`);
  }

  project.members.push(user._id);
  await project.save();

  const lean = await populateProject(Project.findById(project._id)).lean();
  const [withStats] = await attachStats([lean]);

  emitToProject(project._id, 'project:updated', { project: withStats });
  emitToUser(user._id, 'project:added', { projectId: String(project._id) });
  await notify({
    users: [user._id],
    actor: req.user,
    type: 'project_invite',
    message: `${req.user.name} added you to the project "${project.name}"`,
    project: project._id,
  });

  res.status(201).json({ project: withStats });
});

// DELETE /api/projects/:id/members/:userId  (owner removes anyone, members can leave)
export const removeMember = asyncHandler(async (req, res) => {
  const project = await getMemberProject(req.params.id, req.user._id, res);
  const { userId } = req.params;

  if (!mongoose.isValidObjectId(userId)) {
    res.status(400);
    throw new Error('Invalid user id');
  }
  const leavingSelf = userId === req.user._id.toString();
  if (!leavingSelf && !isOwner(project, req.user._id)) {
    res.status(403);
    throw new Error('Only the project owner can remove other members');
  }
  if (project.owner.toString() === userId) {
    res.status(400);
    throw new Error('The project owner cannot be removed. Delete the project instead.');
  }
  if (!project.members.some((m) => m.toString() === userId)) {
    res.status(404);
    throw new Error('That person is not a member of this project');
  }

  project.members = project.members.filter((m) => m.toString() !== userId);
  await project.save();
  await Task.updateMany({ project: project._id }, { $pull: { assignees: userId } });

  const lean = await populateProject(Project.findById(project._id)).lean();
  const [withStats] = await attachStats([lean]);

  emitToUser(userId, 'project:removed', { projectId: String(project._id) });
  removeUserFromProjectRoom(userId, project._id);
  emitToProject(project._id, 'project:updated', { project: withStats });

  res.json({ project: withStats });
});
