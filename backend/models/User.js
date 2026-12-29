// User Database Model

import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
    clerkId: {
        type: String,
        required: true,
        unique: true
    },
    name: {
        type: String,
        required: true,
        maxlength: 120
    },
    email: {
        type: String, 
        unique: true,
        required: true,
        match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/]
    },
    role: {
        type: String, 
        enum: ['citizen', 'NGO'],
        default: 'citizen'
    },
    location: {
        type: {type: String, default: 'Point'},
        coordinates: {type: [Number], default: [0, 0], index: '2dsphere'}
    },
    phone: {
        type: String,
        required: true,
        minlength: 10,
        maxlength: 10,
        match: [/^\d{10}$/, 'Phone must be 10 digits']
    },
    ngoDetails: {
        isVerified: {type: Boolean, default: false},
        specialization: [String],
        availableUnits: {type: Number, default: 0, min: 0},
        address: {type: String, maxlength: 500},
        createdAt: {type: Date, default: Date.now},
        suitableFor: {type: [String], default: []},
        beds: {type: Number, default: 0, min: 0},
        animalCapacity: {type: Number, default: 0, min: 0},
        totalVolunteers: {type: Number, default: 0, min: 0},
        ambulances: {type: Number, default: 0, min: 0},
        medicalFacilities: {type: String, default: '', maxlength: 1000}
    }
});

userSchema.index({location: "2dsphere"});

// module.exports = mongoose.model('User', userSchema);
export default mongoose.model('User', userSchema);