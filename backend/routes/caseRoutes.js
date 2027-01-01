import express from 'express';
import rateLimit from 'express-rate-limit';
const router = express.Router();

import { createCase, getAllCases, getNearByCases, acceptCase, resolveCase, getUserCases, getSuccessStories, getPublicCases, getPublicStats, getNgoCases, updateCaseStatus } from '../controllers/caseController.js';
import { protect, requireRole } from '../middleware/authMiddleware.js';

const createCaseLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many case reports submitted, please try again later.' },
});

// Nearby cases (NGO only — protects reporter PII and exact locations)
router.get('/nearby', protect, requireRole('NGO'), getNearByCases);

// Public success stories + monthly saved count (sanitized — no reporter PII)
router.get('/success', getSuccessStories);

// Public reported cases feed (sanitized — no reporter PII or exact GPS)
router.get('/public', getPublicCases);

// Public aggregate rescue stats (no PII)
router.get('/stats', getPublicStats);

// Fetch cases reported by the logged-in user
router.get('/user/:clerkId', protect, getUserCases);

// Fetch cases assigned to the logged-in NGO
router.get('/ngo/:clerkId', protect, requireRole('NGO'), getNgoCases);

router.route('/')
    .post(createCaseLimiter, protect, createCase)
    .get(protect, requireRole('NGO'), getAllCases);

// NGO accepts a case
router.put('/:id/accept', protect, requireRole('NGO'), acceptCase);

// NGO completes a case
router.put('/:id/resolve', protect, requireRole('NGO'), resolveCase);

// NGO updates case status (IN PROGRESS / RESOLVED / TRANSFERRED / PENDING)
router.put('/:id/status', protect, requireRole('NGO'), updateCaseStatus);

export default router;