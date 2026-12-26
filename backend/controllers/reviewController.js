import Review from '../models/Review.js';

const ALLOWED_ROLES = ['Citizen', 'Volunteer', 'NGO', 'Other'];
const ALLOWED_CLIENT_SOURCES = ['in_app', 'website'];
const MAX_LIMIT = 50;

const parseLimit = (raw, defaultLimit = 20) => {
    const parsed = parseInt(String(raw ?? defaultLimit), 10);
    if (Number.isNaN(parsed) || parsed <= 0) return defaultLimit;
    return Math.min(parsed, MAX_LIMIT);
};

// Public: Fetch approved reviews + summary stats
export const getReviews = async (req, res) => {
    try {
        const limit = parseLimit(req.query.limit, 20);
        const sourceFilter = typeof req.query.source === 'string' && ['in_app', 'website', 'google_play'].includes(req.query.source)
            ? { source: req.query.source }
            : {};

        const matchStage = { isApproved: true, ...sourceFilter };

        const [reviews, summaryAgg] = await Promise.all([
            Review.find(matchStage)
                .select('name role rating comment source createdAt')
                .sort({ createdAt: -1 })
                .limit(limit),
            Review.aggregate([
                { $match: matchStage },
                {
                    $group: {
                        _id: null,
                        totalReviews: { $sum: 1 },
                        averageRating: { $avg: '$rating' },
                    },
                },
            ]),
        ]);

        const summary = summaryAgg[0] || { totalReviews: 0, averageRating: 0 };

        return res.status(200).json({
            success: true,
            data: {
                totalReviews: summary.totalReviews,
                averageRating: summary.totalReviews > 0 ? Math.round(summary.averageRating * 10) / 10 : 0,
                reviews,
            },
        });
    } catch (error) {
        console.error(`Error fetching reviews: ${error.message}`);
        return res.status(500).json({ success: false, message: 'Server Error' });
    }
};

// Public (rate-limited): Submit a new user review from website or mobile app
export const createReview = async (req, res) => {
    try {
        const { name, role, rating, comment, source } = req.body ?? {};

        if (typeof name !== 'string' || !name.trim() || name.trim().length < 2) {
            return res.status(400).json({
                success: false,
                message: 'Please provide your name (at least 2 characters).',
            });
        }

        const numericRating = Number(rating);
        if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
            return res.status(400).json({
                success: false,
                message: 'Rating must be a whole number between 1 and 5.',
            });
        }

        if (typeof comment !== 'string' || comment.trim().length < 10) {
            return res.status(400).json({
                success: false,
                message: 'Please share a short review (at least 10 characters).',
            });
        }

        const safeRole = ALLOWED_ROLES.includes(role) ? role : 'Citizen';
        // Never let public clients spoof 'google_play' source
        const safeSource = ALLOWED_CLIENT_SOURCES.includes(source) ? source : 'website';

        const review = await Review.create({
            name: name.trim(),
            role: safeRole,
            rating: numericRating,
            comment: comment.trim(),
            source: safeSource,
            isApproved: true,
        });

        return res.status(201).json({
            success: true,
            data: {
                _id: review._id,
                name: review.name,
                role: review.role,
                rating: review.rating,
                comment: review.comment,
                source: review.source,
                createdAt: review.createdAt,
            },
        });
    } catch (error) {
        console.error(`Error creating review: ${error.message}`);
        if (error?.name === 'ValidationError') {
            return res.status(400).json({ success: false, message: error.message });
        }
        return res.status(500).json({ success: false, message: 'Server Error' });
    }
};
