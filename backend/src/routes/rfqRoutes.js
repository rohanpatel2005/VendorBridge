import express from 'express';
import { authenticateToken, authorize } from '../middleware/authMiddleware.js';
import { getRFQs, getRFQById, createRFQ, updateRFQ, deleteRFQ, assignVendors, publishRFQ } from '../controllers/rfqController.js';

const router = express.Router();
router.get('/', authenticateToken, getRFQs);
router.get('/:id', authenticateToken, getRFQById);
router.post('/', authenticateToken, authorize('Procurement Officer'), createRFQ);
router.put('/:id', authenticateToken, authorize('Procurement Officer'), updateRFQ);
router.delete('/:id', authenticateToken, authorize('Procurement Officer'), deleteRFQ);
router.post('/:id/assign-vendors', authenticateToken, authorize('Procurement Officer'), assignVendors);
router.post('/:id/publish', authenticateToken, authorize('Procurement Officer'), publishRFQ);
export default router;
