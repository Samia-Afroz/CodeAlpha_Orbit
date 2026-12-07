import mongoose from 'mongoose';
import Project from '../models/Project.js';

const USER_FIELDS = 'name email avatarColor';

export const populateProject = (query) =>
  query.populate('owner', USER_FIELDS).populate('members', USER_FIELDS);

// Returns the project if the user is a member, otherwise throws 400/403/404.
export async function getMemberProject(projectId, userId, res) {
  if (!mongoose.isValidObjectId(projectId)) {
    res.status(400);
    throw new Error('Invalid project id');
  }
  const project = await Project.findById(projectId);
  if (!project) {
    res.status(404);
    throw new Error('Project not found');
  }
  const isMember = project.members.some((m) => m.toString() === userId.toString());
  if (!isMember) {
    res.status(403);
    throw new Error('You are not a member of this project');
  }
  return project;
}

export const isOwner = (project, userId) => project.owner.toString() === userId.toString();
