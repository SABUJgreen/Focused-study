const mongoose = require('mongoose');
const { Schema } = mongoose;

const RoomSchema = new Schema({
    roomId: {
        type: String,
        required: true,
        unique: true,
    },
    participants: {
        type: [String],
        default: [],
    },
    timerRunning: {
        type: Boolean,
        default: false,
    },
    timerDuration: {
        type: Number,
        default: 25 * 60, // Default 25 minutes
    },
    timerStartTimestamp: {
        type: Date,
        default: null,
    },
    timerPausedTimestamp: {
        type: Date,
        default: null,
    },
    createdAt: {
        type: Date,
        default: Date.now,
        expires: 86400, // Automatically delete rooms after 24 hours
    },
});

const Room = mongoose.models.Room || mongoose.model('Room', RoomSchema);

module.exports = { Room };
