import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import {
  listProjects, createProject, getProject, updateProject, deleteProject, addMember, removeMember,
} from '../controllers/projectController.js';
import { listTasks, createTask } from '../controllers/taskController.js';

const router = Router();
router.use(protect);

router.route('/').get(listProjects).post(createProject);
router.route('/:id').get(getProject).put(updateProject).delete(deleteProject);
router.post('/:id/members', addMember);
router.delete('/:id/members/:userId', removeMember);

// Tasks that belong to a project
router.route('/:projectId/tasks').get(listTasks).post(createTask);

export default router;
