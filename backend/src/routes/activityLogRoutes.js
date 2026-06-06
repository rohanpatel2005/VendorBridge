import express from 'express';
import { authenticateToken, authorize } from '../middleware/authMiddleware.js';
import { getActivityLogs } from '../controllers/activityLogController.js';

const router = express.Router();
router.get('/', authenticateToken, authorize('Admin', 'Procurement Officer', 'Manager'), getActivityLogs);
export default router;
