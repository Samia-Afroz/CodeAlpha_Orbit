import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { deleteComment } from '../controllers/commentController.js';

const router = Router();
router.delete('/:id', protect, deleteComment);

export default router;
