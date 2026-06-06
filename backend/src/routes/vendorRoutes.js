import express from 'express';
import { authenticateToken, authorize } from '../middleware/authMiddleware.js';
import { getVendors, getVendorById, createVendor, updateVendor, deleteVendor } from '../controllers/vendorController.js';

const router = express.Router();
router.get('/', authenticateToken, authorize('Admin', 'Procurement Officer'), getVendors);
router.get('/:id', authenticateToken, authorize('Admin', 'Procurement Officer'), getVendorById);
router.post('/', authenticateToken, authorize('Admin', 'Procurement Officer'), createVendor);
router.put('/:id', authenticateToken, authorize('Admin', 'Procurement Officer'), updateVendor);
router.delete('/:id', authenticateToken, authorize('Admin'), deleteVendor);
export default router;
