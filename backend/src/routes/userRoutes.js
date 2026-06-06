import express from 'express';
import { authenticateToken, authorize } from '../middleware/authMiddleware.js';
import { getUsers, getUserById, updateUser, deleteUser } from '../controllers/userController.js';

const router = express.Router();
router.get('/', authenticateToken, authorize('Admin'), getUsers);
router.get('/:id', authenticateToken, authorize('Admin'), getUserById);
router.put('/:id', authenticateToken, authorize('Admin'), updateUser);
router.delete('/:id', authenticateToken, authorize('Admin'), deleteUser);
export default router;
