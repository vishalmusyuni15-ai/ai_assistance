const mongoose = require('mongoose');

const faceHistorySchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    name: {
        type: String,
        trim: true,
        default: 'User'
    },
    age: {
        type: Number,
        default: 0
    },
    gender: {
        type: String,
        trim: true,
        default: 'Unknown'
    },
    emotion: {
        type: String,
        trim: true,
        default: 'Neutral'
    },
    confidence: {
        type: Number,
        default: 0
    },
    smile: {
        type: String,
        trim: true,
        default: 'Unknown'
    },
    eyeContact: {
        type: String,
        trim: true,
        default: 'Unknown'
    },
    direction: {
        type: String,
        trim: true,
        default: 'Front'
    },
    rawData: {
        type: Object,
        default: {}
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('FaceHistory', faceHistorySchema);
