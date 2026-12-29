import User from "../models/User.js";
import Case from "../models/Case.js";
import Notification from "../models/Notification.js";

const isValidCoordinates = (coords) => {
    if (!Array.isArray(coords) || coords.length !== 2) return false;
    const [lng, lat] = coords;
    return (
        typeof lng === 'number' &&
        typeof lat === 'number' &&
        Number.isFinite(lng) &&
        Number.isFinite(lat) &&
        lng >= -180 && lng <= 180 &&
        lat >= -90 && lat <= 90
    );
};

// 1. Sync User/NGO (Create or Update own profile ONLY)
export const syncUser = async (req, res) => {
    try {
        // Always derive identity from the verified Clerk token — never trust req.body.clerkId
        const clerkId = req.auth?.userId;
        if (!clerkId) {
            return res.status(401).json({ success: false, message: 'Unauthenticated' });
        }

        const { email, name, role, phone, location, ngoDetails } = req.body ?? {};

        if (typeof email !== 'string' || typeof name !== 'string' || typeof phone !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Invalid required fields: email, name, phone must be strings'
            });
        }

        const normalizedPhone = phone.trim();
        if (!/^\d{10}$/.test(normalizedPhone)) {
            return res.status(400).json({
                success: false,
                message: 'Phone number must be exactly 10 digits'
            });
        }

        const allowedRoles = ['citizen', 'NGO'];
        const requestedRole = allowedRoles.includes(role) ? role : 'citizen';

        const existingUser = await User.findOne({ clerkId });

        const updateFields = {
            email: email.trim().toLowerCase(),
            name: name.trim(),
            phone: normalizedPhone,
        };

        // Prevent existing users from escalating/changing their own role via /sync
        if (!existingUser) {
            updateFields.role = requestedRole;
        }

        // Location is optional; validate if provided
        if (location !== undefined) {
            if (!location || location.type !== 'Point' || !isValidCoordinates(location.coordinates)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid GeoJSON location coordinates'
                });
            }
            updateFields.location = {
                type: 'Point',
                coordinates: location.coordinates,
            };
        }

        // Whitelist allowed ngoDetails fields — NEVER allow client to set isVerified
        if (ngoDetails !== undefined && typeof ngoDetails === 'object' && ngoDetails !== null) {
            const effectiveRole = existingUser ? existingUser.role : requestedRole;
            if (effectiveRole === 'NGO') {
                if (typeof ngoDetails.address === 'string') {
                    updateFields['ngoDetails.address'] = ngoDetails.address.trim();
                }
                if (typeof ngoDetails.medicalFacilities === 'string') {
                    updateFields['ngoDetails.medicalFacilities'] = ngoDetails.medicalFacilities.trim();
                }
                if (Array.isArray(ngoDetails.suitableFor)) {
                    updateFields['ngoDetails.suitableFor'] = ngoDetails.suitableFor
                        .filter((v) => typeof v === 'string')
                        .slice(0, 20);
                }
                if (Array.isArray(ngoDetails.specialization)) {
                    updateFields['ngoDetails.specialization'] = ngoDetails.specialization
                        .filter((v) => typeof v === 'string')
                        .slice(0, 20);
                }
                // Always ensure newly created NGOs start unverified
                if (!existingUser) {
                    updateFields['ngoDetails.isVerified'] = false;
                }
            }
        }

        const user = await User.findOneAndUpdate(
            { clerkId },
            { $set: updateFields },
            { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true }
        );

        res.status(200).json({
            success: true,
            data: user
        });
    } catch (error) {
        console.error(`Error syncing user: ${error.message}`);

        if (error?.name === 'ValidationError') {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        if (error?.code === 11000) {
            return res.status(409).json({
                success: false,
                message: 'Email already exists'
            });
        }

        res.status(500).json({
            success: false,
            message: 'Server Error'
        });
    }
};

// 2. Get User Profile by ClerkId (own profile ONLY)
export const getUserProfile = async (req, res) => {
    try {
        const { clerkId } = req.params;

        // Ownership check — fail closed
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
                message: 'User not found in PashuRakshaDB'
            });
        }

        // --- Calculate Real-time Stats ---
        let stats = {
            solved: 0,
            active: 0,
            filed: 0,
            transferred: 0,
            saved: 0
        };

        if (user.role === 'NGO') {
            stats.solved = await Case.countDocuments({ assignedNGO: user._id, status: 'RESOLVED' });
            stats.active = await Case.countDocuments({ assignedNGO: user._id, status: 'IN PROGRESS' });
            stats.transferred = await Notification.countDocuments({ sender: user._id, type: 'TRANSFER_REQUEST', status: 'ACCEPTED' });
            stats.totalImpact = stats.solved;
        } else {
            stats.filed = await Case.countDocuments({ reporterID: user._id });
            stats.solved = await Case.countDocuments({ reporterID: user._id, status: 'RESOLVED' });
            stats.active = await Case.countDocuments({ reporterID: user._id, status: 'IN PROGRESS' });
            stats.saved = stats.solved;
        }

        res.status(200).json({
            success: true,
            data: {
                ...user.toObject(),
                stats
            }
        });
    } catch (error) {
        console.error(`Error fetching profile: ${error.message}`);
        res.status(500).json({
            success: false,
            message: 'Server Error'
        });
    }
};