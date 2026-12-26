import express from 'express';
import rateLimit from 'express-rate-limit';
import { getReviews, createReview } from '../controllers/reviewController.js';

const router = express.Router();

const reviewLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many reviews submitted. Please try again later.' },
});

router.get('/', getReviews);
router.post('/', reviewLimiter, createReview);

export default router;
