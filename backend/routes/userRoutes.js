import express from 'express';
import rateLimit from 'express-rate-limit';
import { syncUser, getUserProfile } from '../controllers/userController.js';
import { protect, requireAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

const syncLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many profile sync requests, please try again later.' },
});

// Profile update/sync karne ke liye
router.post('/sync', syncLimiter, protect, requireAuth, syncUser);

// Profile fetch karne ke liye
router.get('/profile/:clerkId', protect, getUserProfile);

export default router;