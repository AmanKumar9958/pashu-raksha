import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 80,
    },
    role: {
        type: String,
        enum: ['Citizen', 'Volunteer', 'NGO', 'Other'],
        default: 'Citizen',
    },
    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5,
    },
    comment: {
        type: String,
        required: true,
        trim: true,
        maxlength: 1000,
    },
    source: {
        type: String,
        enum: ['in_app', 'website', 'google_play'],
        default: 'in_app',
    },
    isApproved: {
        type: Boolean,
        default: true,
    },
}, { timestamps: true });

reviewSchema.index({ isApproved: 1, createdAt: -1 });

export default mongoose.model('Review', reviewSchema);
