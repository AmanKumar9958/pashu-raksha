import mongoose from "mongoose";
import Case from "../models/Case.js";
import User from "../models/User.js";
import cloudinary from "../config/cloudinary.js";

const ALLOWED_IMAGE_DATA_URI = /^data:image\/(jpeg|jpg|png|webp);base64,/;
const ALLOWED_CATEGORIES = ['Injured', 'Sick', 'Accident', 'Other'];
const MAX_DISTANCE_KM = 100;
const MAX_PAGE_LIMIT = 100;

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const isValidLngLat = (lng, lat) => (
    typeof lng === 'number' &&
    typeof lat === 'number' &&
    Number.isFinite(lng) &&
    Number.isFinite(lat) &&
    lng >= -180 && lng <= 180 &&
    lat >= -90 && lat <= 90
);

const parseLimit = (raw, defaultLimit = 50) => {
    const parsed = parseInt(String(raw ?? defaultLimit), 10);
    if (Number.isNaN(parsed) || parsed <= 0) return defaultLimit;
    return Math.min(parsed, MAX_PAGE_LIMIT);
};

const normalizeStatus = (status) => {
    const s = String(status || '').trim().toUpperCase();
    if (s === 'PENDING') return 'PENDING';
    if (s === 'IN PROGRESS' || s === 'IN_PROGRESS' || s === 'RESCUING' || s === 'ACCEPTED') return 'IN PROGRESS';
    if (s === 'RESOLVED' || s === 'SAVED') return 'RESOLVED';
    if (s === 'TRANSFERRED') return 'TRANSFERRED';
    return null;
};

// Get nearby cases (NGO only — optional geo filter)
export const getNearByCases = async (req, res) => {
    try {
        const { lat, lng, distance } = req.query; // distance in KM
        const limit = parseLimit(req.query.limit, 50);

        const hasGeo = lat !== undefined && lng !== undefined && distance !== undefined;
        if (!hasGeo) {
            const cases = await Case.find()
                .populate('reporterID', 'name phone')
                .sort({ createdAt: -1 })
                .limit(limit);
            return res.status(200).json({
                success: true,
                length: cases.length,
                data: cases
            });
        }

        const latitude = parseFloat(String(lat));
        const longitude = parseFloat(String(lng));
        const distanceKm = parseFloat(String(distance));

        if (
            !isValidLngLat(longitude, latitude) ||
            Number.isNaN(distanceKm) ||
            distanceKm <= 0 ||
            distanceKm > MAX_DISTANCE_KM
        ) {
            return res.status(400).json({
                success: false,
                message: `Invalid lat/lng/distance query params (distance must be between 0 and ${MAX_DISTANCE_KM} km)`
            });
        }

        const cases = await Case.find({
            location: {
                $near: {
                    $geometry: {
                        type: 'Point',
                        coordinates: [longitude, latitude],
                    },
                    $maxDistance: distanceKm * 1000
                }
            }
        })
            .populate('reporterID', 'name phone')
            .sort({ createdAt: -1 })
            .limit(limit);

        res.status(200).json({
            success: true,
            length: cases.length,
            data: cases
        });
    } catch (error) {
        console.error(`Error fetching nearby cases: ${error.message}`);
        res.status(500).json({
            success: false,
            message: 'Server Error'
        });
    }
};

// Create a new case
export const createCase = async (req, res) => {
    try {
        const clerkId = req.auth?.userId;
        if (!clerkId) {
            return res.status(401).json({ success: false, message: 'Unauthenticated' });
        }

        const user = await User.findOne({ clerkId });
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const { image, description, category, animalType, locationText } = req.body ?? {};
        let coordinates = req.body?.location;

        if (typeof image !== 'string' || typeof description !== 'string' || !description.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: image, description'
            });
        }

        // Only allow base64 image data URIs for safe types (no arbitrary external URLs or SVGs)
        if (!ALLOWED_IMAGE_DATA_URI.test(image)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid image format. Only JPEG, PNG, and WebP base64 images are allowed.'
            });
        }

        if (!Array.isArray(coordinates) || coordinates.length !== 2) {
            const lat = parseFloat(req.body?.latitude);
            const lng = parseFloat(req.body?.longitude);
            if (Number.isFinite(lat) && Number.isFinite(lng)) {
                coordinates = [lng, lat];
            }
        }

        if (!Array.isArray(coordinates) || coordinates.length !== 2 || !isValidLngLat(Number(coordinates[0]), Number(coordinates[1]))) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or missing location coordinates'
            });
        }

        const safeCategory = ALLOWED_CATEGORIES.includes(category) ? category : 'Other';

        // Upload validated image to Cloudinary
        let uploadedImageUrl;
        try {
            const uploadRes = await cloudinary.uploader.upload(image, {
                folder: 'pashu-raksha/cases',
                resource_type: 'image',
                allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
            });
            uploadedImageUrl = uploadRes.secure_url;
        } catch (err) {
            console.error('Cloudinary upload error:', err?.message || err);
            return res.status(500).json({
                success: false,
                message: 'Image upload failed'
            });
        }

        const newCase = await Case.create({
            reporterID: user._id,
            image: uploadedImageUrl,
            description: description.trim(),
            category: safeCategory,
            animalType: typeof animalType === 'string' ? animalType.trim() : '',
            locationText: typeof locationText === 'string' ? locationText.trim() : '',
            location: {
                type: 'Point',
                coordinates: [Number(coordinates[0]), Number(coordinates[1])]
            }
        });

        res.status(201).json({
            success: true,
            data: newCase
        });
    } catch (error) {
        console.error(`Error creating case: ${error.message}`);
        if (error?.name === 'ValidationError') {
            return res.status(400).json({ success: false, message: error.message });
        }
        res.status(500).json({
            success: false,
            message: 'Server Error'
        });
    }
};

// Get all cases for NGOs
export const getAllCases = async (req, res) => {
    try {
        const limit = parseLimit(req.query.limit, 50);
        const cases = await Case.find()
            .populate('reporterID', 'name phone')
            .sort({ createdAt: -1 })
            .limit(limit);
        res.status(200).json({
            success: true,
            length: cases.length,
            data: cases
        });
    } catch (error) {
        console.error(`Error fetching cases: ${error.message}`);
        res.status(500).json({
            success: false,
            message: 'Server Error'
        });
    }
};

// NGO Accepts a case (atomic to prevent race conditions)
export const acceptCase = async (req, res) => {
    try {
        const ngoUser = req.currentUser;
        if (!ngoUser) {
            return res.status(403).json({ success: false, message: 'Forbidden' });
        }

        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid case ID' });
        }

        const updatedCase = await Case.findOneAndUpdate(
            {
                _id: req.params.id,
                $or: [
                    { assignedNGO: null },
                    { assignedNGO: ngoUser._id }
                ]
            },
            {
                status: 'IN PROGRESS',
                assignedNGO: ngoUser._id,
                acceptedAt: new Date()
            },
            { returnDocument: 'after', runValidators: true }
        );

        if (!updatedCase) {
            const exists = await Case.exists({ _id: req.params.id });
            if (!exists) {
                return res.status(404).json({ success: false, message: 'Case not found' });
            }
            return res.status(409).json({ success: false, message: 'Case already assigned to another NGO' });
        }

        res.status(200).json({
            success: true,
            data: updatedCase
        });
    } catch (error) {
        console.error(`Error accepting case: ${error.message}`);
        res.status(500).json({
            success: false,
            message: 'Server Error'
        });
    }
};

// NGO Marks case as resolved
export const resolveCase = async (req, res) => {
    try {
        const ngoUser = req.currentUser;
        if (!ngoUser) {
            return res.status(403).json({ success: false, message: 'Forbidden' });
        }

        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid case ID' });
        }

        const updatedCase = await Case.findOneAndUpdate(
            { _id: req.params.id, assignedNGO: ngoUser._id },
            {
                status: 'RESOLVED',
                resolvedAt: new Date()
            },
            { returnDocument: 'after', runValidators: true }
        );

        if (!updatedCase) {
            const exists = await Case.exists({ _id: req.params.id });
            if (!exists) {
                return res.status(404).json({ success: false, message: 'Case not found' });
            }
            return res.status(403).json({ success: false, message: 'Forbidden' });
        }

        res.status(200).json({ success: true, data: updatedCase });
    } catch (error) {
        console.error(`Error resolving case: ${error.message}`);
        res.status(500).json({
            success: false,
            message: 'Server Error'
        });
    }
};

// Get cases assigned to a specific NGO (own cases ONLY)
export const getNgoCases = async (req, res) => {
    try {
        const { clerkId } = req.params;

        if (!req.auth?.userId || req.auth.userId !== clerkId) {
            return res.status(403).json({ success: false, message: 'Forbidden' });
        }

        const ngoUser = req.currentUser;
        if (!ngoUser) {
            return res.status(404).json({ success: false, message: 'NGO user not found' });
        }

        const scope = String(req.query.scope || 'ongoing').toLowerCase();
        const limit = parseLimit(req.query.limit, 100);
        const query = { assignedNGO: ngoUser._id };
        if (scope !== 'all') {
            query.status = { $in: ['PENDING', 'IN PROGRESS'] };
        }

        const cases = await Case.find(query)
            .populate('reporterID', 'name phone')
            .sort({ createdAt: -1 })
            .limit(limit);
        return res.status(200).json({ success: true, length: cases.length, data: cases });
    } catch (error) {
        console.error(`Error fetching NGO cases: ${error.message}`);
        return res.status(500).json({ success: false, message: 'Server Error' });
    }
};

// NGO updates case status (must be assigned to them; first update can self-assign)
export const updateCaseStatus = async (req, res) => {
    try {
        const ngoUser = req.currentUser;
        if (!ngoUser) {
            return res.status(403).json({ success: false, message: 'Forbidden' });
        }

        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid case ID' });
        }

        const nextStatus = normalizeStatus(req.body?.status);
        if (!nextStatus) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status. Allowed: PENDING, IN PROGRESS, RESOLVED, TRANSFERRED'
            });
        }

        const existing = await Case.findById(req.params.id);
        if (!existing) {
            return res.status(404).json({ success: false, message: 'Case not found' });
        }

        if (!existing.assignedNGO) {
            if (nextStatus !== 'IN PROGRESS') {
                return res.status(403).json({ success: false, message: 'Case is not assigned to you' });
            }
        } else if (String(existing.assignedNGO) !== String(ngoUser._id)) {
            return res.status(403).json({ success: false, message: 'Forbidden' });
        }

        const updatePayload = {
            status: nextStatus,
            assignedNGO: existing.assignedNGO || ngoUser._id,
        };
        if (nextStatus === 'IN PROGRESS' && !existing.acceptedAt) {
            updatePayload.acceptedAt = new Date();
        }
        if (nextStatus === 'RESOLVED') {
            updatePayload.resolvedAt = new Date();
        }

        const updatedCase = await Case.findByIdAndUpdate(
            req.params.id,
            updatePayload,
            { returnDocument: 'after', runValidators: true }
        );

        return res.status(200).json({ success: true, data: updatedCase });
    } catch (error) {
        console.error(`Error updating case status: ${error.message}`);
        return res.status(500).json({ success: false, message: 'Server Error' });
    }
};

// Public reported cases feed (NO reporter PII or exact GPS coordinates)
export const getPublicCases = async (req, res) => {
    try {
        const limit = Math.min(parseLimit(req.query.limit, 24), 50);
        const rawStatus = req.query.status ? normalizeStatus(req.query.status) : null;
        const filter = rawStatus ? { status: rawStatus } : {};

        const cases = await Case.find(filter)
            .select('image description animalType category status locationText createdAt acceptedAt resolvedAt updatedAt')
            .sort({ createdAt: -1 })
            .limit(limit);

        return res.status(200).json({
            success: true,
            length: cases.length,
            data: cases,
        });
    } catch (error) {
        console.error(`Error fetching public cases: ${error.message}`);
        return res.status(500).json({
            success: false,
            message: 'Server Error',
        });
    }
};

// Public aggregate stats (NO PII)
export const getPublicStats = async (req, res) => {
    try {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        const [totalRescued, savedThisMonth, activeCases, totalReports, partnerNgos] = await Promise.all([
            Case.countDocuments({ status: 'RESOLVED' }),
            Case.countDocuments({ status: 'RESOLVED', updatedAt: { $gte: startOfMonth, $lte: now } }),
            Case.countDocuments({ status: 'IN PROGRESS' }),
            Case.countDocuments(),
            User.countDocuments({ role: 'NGO' }),
        ]);

        return res.status(200).json({
            success: true,
            data: {
                totalRescued,
                savedThisMonth,
                activeCases,
                totalReports,
                partnerNgos,
            }
        });
    } catch (error) {
        console.error(`Error fetching public stats: ${error.message}`);
        return res.status(500).json({
            success: false,
            message: 'Server Error'
        });
    }
};

// Public success stories based on resolved cases (NO reporter PII)
export const getSuccessStories = async (req, res) => {
    try {
        const limit = parseLimit(req.query.limit, 10);

        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        const [stories, savedThisMonth] = await Promise.all([
            Case.find({ status: 'RESOLVED' })
                .select('image description animalType category status locationText createdAt resolvedAt updatedAt')
                .sort({ updatedAt: -1, createdAt: -1 })
                .limit(Math.min(limit, 50)),
            Case.countDocuments({
                status: 'RESOLVED',
                updatedAt: { $gte: startOfMonth, $lte: now }
            })
        ]);

        return res.status(200).json({
            success: true,
            data: {
                savedThisMonth,
                stories
            }
        });
    } catch (error) {
        console.error(`Error fetching success stories: ${error.message}`);
        return res.status(500).json({
            success: false,
            message: 'Server Error'
        });
    }
};

// Get cases reported by a specific Clerk user (own cases ONLY)
export const getUserCases = async (req, res) => {
    try {
        const { clerkId } = req.params;

        if (!req.auth?.userId || req.auth.userId !== clerkId) {
            return res.status(403).json({
                success: false,
                message: 'Forbidden'
            });
        }

        const user = await User.findOne({ clerkId });
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const limit = parseLimit(req.query.limit, 100);
        const cases = await Case.find({ reporterID: user._id })
            .populate('reporterID', 'name phone')
            .sort({ createdAt: -1 })
            .limit(limit);
        return res.status(200).json({
            success: true,
            length: cases.length,
            data: cases
        });
    } catch (error) {
        console.error(`Error fetching user cases: ${error.message}`);
        return res.status(500).json({
            success: false,
            message: 'Server Error'
        });
    }
};