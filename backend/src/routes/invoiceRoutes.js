import express from 'express';
import { authenticateToken, authorize } from '../middleware/authMiddleware.js';
import { getInvoices, getInvoiceById, createInvoice, updateInvoiceStatus } from '../controllers/invoiceController.js';

const router = express.Router();
router.get('/', authenticateToken, getInvoices);
router.get('/:id', authenticateToken, getInvoiceById);
router.post('/', authenticateToken, authorize('Procurement Officer'), createInvoice);
router.patch('/:id/status', authenticateToken, authorize('Procurement Officer', 'Admin'), updateInvoiceStatus);
export default router;
