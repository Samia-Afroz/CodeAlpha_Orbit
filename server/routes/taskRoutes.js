import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { updateTask, deleteTask } from '../controllers/taskController.js';
import { listComments, addComment } from '../controllers/commentController.js';

const router = Router();
router.use(protect);

router.route('/:id').put(updateTask).delete(deleteTask);
router.route('/:taskId/comments').get(listComments).post(addComment);

export default router;
