import express from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { syncUser, getUserProfile } from '../controllers/userController.js';
import { protect, requireAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

const syncLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 40,
    standardHeaders: true,
    legacyHeaders: false,
    // Key by authenticated Clerk userId when available so shared Wi-Fi/CGNAT/proxy IPs don't collide
    keyGenerator: (req) => req.auth?.userId || ipKeyGenerator(req.ip),
    message: { success: false, message: 'Too many profile sync requests, please try again later.' },
});

// Profile update/sync karne ke liye (auth first so rate limit is per user)
router.post('/sync', protect, requireAuth, syncLimiter, syncUser);

// Profile fetch karne ke liye
router.get('/profile/:clerkId', protect, getUserProfile);

export default router;