import express from 'express';
import { authenticateToken, authorize } from '../middleware/authMiddleware.js';
import { getQuotations, getQuotationById, submitQuotation, updateQuotation, compareQuotations, recommendQuotation } from '../controllers/quotationController.js';

const router = express.Router();
router.get('/', authenticateToken, getQuotations);
router.get('/rfq/:rfqId/compare', authenticateToken, authorize('Procurement Officer'), compareQuotations);
router.get('/:id', authenticateToken, getQuotationById);
router.post('/', authenticateToken, authorize('Vendor'), submitQuotation);
router.put('/:id', authenticateToken, authorize('Vendor'), updateQuotation);
router.post('/:id/recommend', authenticateToken, authorize('Procurement Officer'), recommendQuotation);
export default router;
