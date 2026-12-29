import express from 'express';
const router = express.Router();
import { createTransferRequest, getNotifications, respondTransfer } from '../controllers/notificationController.js';
import { protect, requireRole } from '../middleware/authMiddleware.js';

router.post('/transfer', protect, requireRole('NGO'), createTransferRequest);
router.get('/', protect, requireRole('NGO'), getNotifications);
router.put('/:id/respond', protect, requireRole('NGO'), respondTransfer);

export default router;
