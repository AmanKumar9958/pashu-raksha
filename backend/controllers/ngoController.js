import User from '../models/User.js';
import Case from '../models/Case.js';
import Notification from '../models/Notification.js';

const MAX_DISTANCE_KM = 100;
const MAX_LIMIT = 100;

const parseLimit = (raw, defaultLimit = 50) => {
    const parsed = parseInt(String(raw ?? defaultLimit), 10);
    if (Number.isNaN(parsed) || parsed <= 0) return defaultLimit;
    return Math.min(parsed, MAX_LIMIT);
};

const parseNonNegativeInt = (val, max = 100000) => {
    const num = Number(val);
    if (!Number.isFinite(num) || num < 0 || num > max) return null;
    return Math.floor(num);
};

// Get all NGOs within specified radius (sanitized projection — no email/phone/clerkId)
export const getNearByNGOs = async (req, res) => {
    try {
        const { lat, lng, distance } = req.query; // distance in KM
        const limit = parseLimit(req.query.limit, 50);

        const safeSelect = 'name location ngoDetails.address ngoDetails.isVerified ngoDetails.suitableFor ngoDetails.specialization';

        const hasGeo = lat !== undefined && lng !== undefined && distance !== undefined;
        if (!hasGeo) {
            const ngos = await User.find({ role: 'NGO' })
                .select(safeSelect)
                .limit(limit);
            return res.status(200).json({
                success: true,
                length: ngos.length,
                data: ngos
            });
        }

        const latitude = parseFloat(String(lat));
        const longitude = parseFloat(String(lng));
        const distanceKm = parseFloat(String(distance));

        if (
            !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
            !Number.isFinite(longitude) || longitude < -180 || longitude > 180 ||
            !Number.isFinite(distanceKm) || distanceKm <= 0 || distanceKm > MAX_DISTANCE_KM
        ) {
            return res.status(400).json({
                success: false,
                message: `Invalid lat/lng/distance query params (distance must be between 0 and ${MAX_DISTANCE_KM} km)`
            });
        }

        const ngos = await User.find({
            role: 'NGO',
            location: {
                $near: {
                    $geometry: {
                        type: 'Point',
                        coordinates: [longitude, latitude],
                    },
                    $maxDistance: distanceKm * 1000 // convert KM to meters
                }
            }
        })
            .select(safeSelect)
            .limit(limit);

        res.status(200).json({
            success: true,
            length: ngos.length,
            data: ngos
        });
    } catch (error) {
        console.error(`Error fetching nearby NGOs: ${error.message}`);
        res.status(500).json({
            success: false,
            message: 'Server Error'
        });
    }
};

// Get all NGOs with their statistics for transfer list (authenticated NGOs only)
export const getAllNGOsWithStats = async (req, res) => {
    try {
        const limit = parseLimit(req.query.limit, 100);
        const ngos = await User.find({ role: 'NGO' })
            .select('name location clerkId ngoDetails.address ngoDetails.isVerified ngoDetails.suitableFor')
            .limit(limit);

        const ngoStats = await Promise.all(ngos.map(async (ngo) => {
            const [solved, active, transferred] = await Promise.all([
                Case.countDocuments({ assignedNGO: ngo._id, status: 'RESOLVED' }),
                Case.countDocuments({ assignedNGO: ngo._id, status: 'IN PROGRESS' }),
                Notification.countDocuments({ sender: ngo._id, type: 'TRANSFER_REQUEST', status: 'ACCEPTED' }),
            ]);

            return {
                ...ngo.toObject(),
                stats: {
                    solved,
                    active,
                    transferred
                }
            };
        }));

        res.status(200).json({
            success: true,
            data: ngoStats
        });
    } catch (error) {
        console.error(`Error fetching NGO stats: ${error.message}`);
        res.status(500).json({ success: false, message: 'Server Error' });
    }
};

// Update NGO facility details
export const updateNgoDetails = async (req, res) => {
    try {
        const clerkId = req.auth.userId;
        const { name, suitableFor, beds, animalCapacity, totalVolunteers, ambulances, medicalFacilities } = req.body ?? {};

        const updateFields = {};
        if (name !== undefined) {
            if (typeof name !== 'string' || !name.trim()) {
                return res.status(400).json({ success: false, message: 'Invalid name' });
            }
            updateFields['name'] = name.trim();
        }
        if (suitableFor !== undefined) {
            if (!Array.isArray(suitableFor)) {
                return res.status(400).json({ success: false, message: 'suitableFor must be an array' });
            }
            updateFields['ngoDetails.suitableFor'] = suitableFor
                .filter((v) => typeof v === 'string')
                .map((v) => v.trim())
                .filter(Boolean)
                .slice(0, 20);
        }
        if (beds !== undefined) {
            const parsed = parseNonNegativeInt(beds);
            if (parsed === null) return res.status(400).json({ success: false, message: 'Invalid beds value' });
            updateFields['ngoDetails.beds'] = parsed;
        }
        if (animalCapacity !== undefined) {
            const parsed = parseNonNegativeInt(animalCapacity);
            if (parsed === null) return res.status(400).json({ success: false, message: 'Invalid animalCapacity value' });
            updateFields['ngoDetails.animalCapacity'] = parsed;
        }
        if (totalVolunteers !== undefined) {
            const parsed = parseNonNegativeInt(totalVolunteers);
            if (parsed === null) return res.status(400).json({ success: false, message: 'Invalid totalVolunteers value' });
            updateFields['ngoDetails.totalVolunteers'] = parsed;
        }
        if (ambulances !== undefined) {
            const parsed = parseNonNegativeInt(ambulances);
            if (parsed === null) return res.status(400).json({ success: false, message: 'Invalid ambulances value' });
            updateFields['ngoDetails.ambulances'] = parsed;
        }
        if (medicalFacilities !== undefined) {
            if (typeof medicalFacilities !== 'string') {
                return res.status(400).json({ success: false, message: 'Invalid medicalFacilities value' });
            }
            updateFields['ngoDetails.medicalFacilities'] = medicalFacilities.trim();
        }

        const user = await User.findOneAndUpdate(
            { clerkId, role: 'NGO' },
            { $set: updateFields },
            { returnDocument: 'after', runValidators: true }
        );

        if (!user) {
            return res.status(404).json({ success: false, message: 'NGO not found' });
        }

        res.status(200).json({ success: true, data: user });
    } catch (error) {
        console.error(`Error updating NGO details: ${error.message}`);
        if (error?.name === 'ValidationError') {
            return res.status(400).json({ success: false, message: error.message });
        }
        res.status(500).json({ success: false, message: 'Server Error' });
    }
};