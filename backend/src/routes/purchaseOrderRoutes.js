import express from 'express';
import { authenticateToken, authorize } from '../middleware/authMiddleware.js';
import { getPurchaseOrders, getPurchaseOrderById, createPurchaseOrder, updatePurchaseOrderStatus } from '../controllers/purchaseOrderController.js';

const router = express.Router();
router.get('/', authenticateToken, getPurchaseOrders);
router.get('/:id', authenticateToken, getPurchaseOrderById);
router.post('/', authenticateToken, authorize('Procurement Officer'), createPurchaseOrder);
router.patch('/:id/status', authenticateToken, authorize('Vendor', 'Procurement Officer'), updatePurchaseOrderStatus);
export default router;
