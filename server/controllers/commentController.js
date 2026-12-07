import mongoose from 'mongoose';
import Comment from '../models/Comment.js';
import Task from '../models/Task.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getMemberProject, isOwner } from '../utils/access.js';
import { notify } from '../utils/notify.js';
import { emitToProject } from '../socket/io.js';

const loadTask = async (taskId, res) => {
  if (!mongoose.isValidObjectId(taskId)) {
    res.status(400);
    throw new Error('Invalid task id');
  }
  const task = await Task.findById(taskId);
  if (!task) {
    res.status(404);
    throw new Error('Task not found');
  }
  return task;
};

// GET /api/tasks/:taskId/comments
export const listComments = asyncHandler(async (req, res) => {
  const task = await loadTask(req.params.taskId, res);
  await getMemberProject(task.project, req.user._id, res);
  const comments = await Comment.find({ task: task._id })
    .sort({ createdAt: 1 })
    .populate('author', 'name avatarColor');
  res.json({ comments });
});

// POST /api/tasks/:taskId/comments  { text }
export const addComment = asyncHandler(async (req, res) => {
  const task = await loadTask(req.params.taskId, res);
  const project = await getMemberProject(task.project, req.user._id, res);

  const text = String(req.body.text || '').trim();
  if (!text) {
    res.status(400);
    throw new Error('Comment cannot be empty');
  }

  const created = await Comment.create({
    task: task._id,
    project: project._id,
    author: req.user._id,
    text,
  });
  const updatedTask = await Task.findByIdAndUpdate(task._id, { $inc: { commentCount: 1 } }, { new: true });
  const comment = await Comment.findById(created._id).populate('author', 'name avatarColor');

  emitToProject(project._id, 'comment:created', {
    comment,
    taskId: String(task._id),
    commentCount: updatedTask.commentCount,
  });

  await notify({
    users: [...task.assignees, task.createdBy],
    actor: req.user,
    type: 'comment',
    message: `${req.user.name} commented on "${task.title}"`,
    project: project._id,
    task: task._id,
  });

  res.status(201).json({ comment, commentCount: updatedTask.commentCount });
});

// DELETE /api/comments/:id  (author or project owner)
export const deleteComment = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400);
    throw new Error('Invalid comment id');
  }
  const comment = await Comment.findById(req.params.id);
  if (!comment) {
    res.status(404);
    throw new Error('Comment not found');
  }
  const project = await getMemberProject(comment.project, req.user._id, res);

  const isAuthor = comment.author.toString() === req.user._id.toString();
  if (!isAuthor && !isOwner(project, req.user._id)) {
    res.status(403);
    throw new Error('You can only delete your own comments');
  }

  await comment.deleteOne();
  const updatedTask = await Task.findByIdAndUpdate(
    comment.task,
    { $inc: { commentCount: -1 } },
    { new: true }
  );
  const commentCount = Math.max(0, updatedTask?.commentCount ?? 0);

  emitToProject(project._id, 'comment:deleted', {
    commentId: String(comment._id),
    taskId: String(comment.task),
    commentCount,
  });
  res.json({ message: 'Comment deleted', commentCount });
});
