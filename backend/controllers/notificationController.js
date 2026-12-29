import mongoose from 'mongoose';
import Notification from '../models/Notification.js';
import Case from '../models/Case.js';
import User from '../models/User.js';

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);
const ALLOWED_RESPONSE_STATUSES = ['ACCEPTED', 'DECLINED'];

// Send a transfer request (NGO only)
export const createTransferRequest = async (req, res) => {
    try {
        const sender = req.currentUser;
        if (!sender) {
            return res.status(403).json({ success: false, message: 'Forbidden' });
        }

        const { receiverId, caseId, message } = req.body ?? {};
        if (!isValidObjectId(receiverId) || !isValidObjectId(caseId)) {
            return res.status(400).json({ success: false, message: 'Invalid receiverId or caseId' });
        }

        if (String(receiverId) === String(sender._id)) {
            return res.status(400).json({ success: false, message: 'Cannot transfer a case to yourself' });
        }

        const receiver = await User.findOne({ _id: receiverId, role: 'NGO' });
        if (!receiver) {
            return res.status(404).json({ success: false, message: 'Target NGO not found' });
        }

        // Check if case is really assigned to the sender
        const existingCase = await Case.findById(caseId);
        if (!existingCase) {
            return res.status(404).json({ success: false, message: 'Case not found' });
        }
        if (!existingCase.assignedNGO || !existingCase.assignedNGO.equals(sender._id)) {
            return res.status(403).json({ success: false, message: 'You do not own this case.' });
        }

        const notification = await Notification.create({
            sender: sender._id,
            receiver: receiver._id,
            caseId: existingCase._id,
            type: 'TRANSFER_REQUEST',
            status: 'PENDING',
            message: typeof message === 'string' ? message.trim() : ''
        });

        res.status(201).json({ success: true, data: notification });
    } catch (error) {
        console.error(`createTransferRequest error: ${error.message}`);
        res.status(500).json({ success: false, message: 'Error establishing transfer' });
    }
};

// Get notifications for logged-in NGO
export const getNotifications = async (req, res) => {
    try {
        const user = req.currentUser;
        if (!user) return res.status(404).json({ success: false, message: 'User not found' });

        const notifications = await Notification.find({ receiver: user._id })
            .populate('sender', 'name phone location')
            .populate('caseId', 'description animalType image locationText')
            .sort({ createdAt: -1 })
            .limit(100);

        res.status(200).json({ success: true, data: notifications });
    } catch (error) {
        console.error(`getNotifications error: ${error.message}`);
        res.status(500).json({ success: false, message: 'Error fetching notifications' });
    }
};

// Respond to transfer request (atomic transition from PENDING only)
export const respondTransfer = async (req, res) => {
    try {
        const user = req.currentUser;
        if (!user) return res.status(404).json({ success: false, message: 'User not found' });

        const { id } = req.params;
        if (!isValidObjectId(id)) {
            return res.status(400).json({ success: false, message: 'Invalid notification ID' });
        }

        const { status, message } = req.body ?? {};
        if (!ALLOWED_RESPONSE_STATUSES.includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status. Allowed: ACCEPTED, DECLINED'
            });
        }

        const updateDoc = { status };
        if (typeof message === 'string' && message.trim()) {
            updateDoc.message = message.trim();
        }

        const notification = await Notification.findOneAndUpdate(
            { _id: id, receiver: user._id, status: 'PENDING' },
            { $set: updateDoc },
            { returnDocument: 'after', runValidators: true }
        );

        if (!notification) {
            const existing = await Notification.findById(id);
            if (!existing) return res.status(404).json({ success: false, message: 'Not found' });
            if (!existing.receiver.equals(user._id)) {
                return res.status(403).json({ success: false, message: 'Unauthorized' });
            }
            return res.status(409).json({ success: false, message: 'Transfer request has already been processed' });
        }

        if (status === 'ACCEPTED') {
            const reassigned = await Case.findOneAndUpdate(
                { _id: notification.caseId, assignedNGO: notification.sender },
                {
                    assignedNGO: notification.receiver,
                    status: 'IN PROGRESS',
                    acceptedAt: new Date()
                },
                { returnDocument: 'after', runValidators: true }
            );
            if (!reassigned) {
                return res.status(409).json({
                    success: false,
                    message: 'Case is no longer assigned to the requesting NGO'
                });
            }
        }

        res.status(200).json({ success: true, data: notification });
    } catch (error) {
        console.error(`respondTransfer error: ${error.message}`);
        res.status(500).json({ success: false, message: 'Error responding' });
    }
};
