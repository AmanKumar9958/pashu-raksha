// Main entry file
import 'dotenv/config'; // Ensure .env is loaded before other imports

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

// Database connection
import connectDB from './config/db.js';

// Import routes
import caseRoutes from './routes/caseRoutes.js';
import ngoRoutes from './routes/ngoRoutes.js';
import userRoutes from './routes/userRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';

// Fail fast if required environment variables are missing
const requiredEnvVars = [
    'MONGO_URI',
    'CLERK_SECRET_KEY',
    'CLOUDINARY_CLOUD_NAME',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET',
];
const missingEnvVars = requiredEnvVars.filter((key) => !process.env[key]);
if (missingEnvVars.length > 0) {
    console.error(`CRITICAL: Missing required environment variables: ${missingEnvVars.join(', ')}`);
    process.exit(1);
}

// Connect to MongoDB
connectDB();

const app = express();

// Trust first proxy (needed for accurate rate-limiting behind Render/Railway/Fly/etc.)
app.set('trust proxy', 1);

// Security headers
app.use(helmet());

// Restrict browser CORS origins (native mobile apps send no Origin header and are allowed)
const allowedOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new Error('Not allowed by CORS'));
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Global rate limit
const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 500,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests, please try again later.' },
});
app.use('/api', globalLimiter);

// Body parser middleware
app.use(express.json({ limit: '10mb' }));

// Basic health check route
app.get('/', (req, res) => {
    res.send('Pashu Raksha API is running...');
});

// Routes
app.use('/api/cases', caseRoutes);  // case reporting routes
app.use('/api/ngos', ngoRoutes);    // get nearby NGOs
app.use('/api/users', userRoutes);  // user registration routes
app.use('/api/notifications', notificationRoutes); // Transfer tracking
app.use('/api/reviews', reviewRoutes); // Public user reviews

// 404 handler
app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' });
});

// Centralized error handler (prevents leaking stack traces or HTML error pages)
app.use((err, req, res, next) => {
    if (err?.type === 'entity.parse.failed') {
        return res.status(400).json({ success: false, message: 'Invalid JSON payload' });
    }
    if (err?.type === 'entity.too.large') {
        return res.status(413).json({ success: false, message: 'Request payload too large' });
    }
    if (err?.message === 'Not allowed by CORS') {
        return res.status(403).json({ success: false, message: 'Origin not allowed' });
    }
    console.error(`Unhandled error: ${err?.message || err}`);
    return res.status(500).json({ success: false, message: 'Server Error' });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});