// backend/middleware/authMiddleware.js
import { createClerkClient } from '@clerk/clerk-sdk-node';
import User from '../models/User.js';

// Clerk client initialize karein
const clerkClient = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

export const protect = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ success: false, message: 'No token provided' });
        }

        const sessionToken = authHeader.slice(7).trim();
        if (!sessionToken) {
            return res.status(401).json({ success: false, message: 'No token provided' });
        }

        const session = await clerkClient.verifyToken(sessionToken);
        if (!session || typeof session.sub !== 'string' || !session.sub.trim()) {
            return res.status(401).json({ success: false, message: 'Invalid or expired token' });
        }

        req.auth = { userId: session.sub };
        next();
    } catch (error) {
        return res.status(401).json({ success: false, message: 'Invalid or expired token' });
    }
};

export const requireAuth = (req, res, next) => {
    if (!req.auth || !req.auth.userId) {
        return res.status(401).json({
            success: false,
            message: 'Unauthenticated! Please login first.',
        });
    }
    next();
};

export const requireRole = (...allowedRoles) => async (req, res, next) => {
    try {
        const clerkId = req.auth?.userId;
        if (!clerkId) {
            return res.status(401).json({ success: false, message: 'Unauthenticated' });
        }

        const user = await User.findOne({ clerkId });
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        if (!allowedRoles.includes(user.role)) {
            return res.status(403).json({ success: false, message: 'Forbidden' });
        }

        req.currentUser = user;
        next();
    } catch (error) {
        console.error(`Role check error: ${error.message}`);
        return res.status(500).json({ success: false, message: 'Server Error' });
    }
};