import express from 'express';

import { getNearByNGOs, getAllNGOsWithStats, updateNgoDetails } from '../controllers/ngoController.js';
import { protect, requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/nearby', protect, getNearByNGOs);
router.get('/all', protect, requireRole('NGO'), getAllNGOsWithStats);
router.put('/details', protect, requireAuth, requireRole('NGO'), updateNgoDetails);

export default router;