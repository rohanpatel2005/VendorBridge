import express from 'express';
import { authenticateToken, authorize } from '../middleware/authMiddleware.js';
import { getApprovals, createApproval, processApproval, deleteApproval } from '../controllers/approvalController.js';

const router = express.Router();
router.get('/', authenticateToken, authorize('Admin', 'Manager', 'Procurement Officer'), getApprovals);
router.post('/', authenticateToken, authorize('Procurement Officer'), createApproval);
router.patch('/:id/action', authenticateToken, authorize('Manager'), processApproval);
router.delete('/:id', authenticateToken, authorize('Admin'), deleteApproval);
export default router;
