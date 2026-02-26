// ============================================
// LoginHistory Model - Track user login activity
// ============================================
const mongoose = require('mongoose');

const loginHistorySchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    ipAddress: {
        type: String,
        default: 'unknown'
    },
    userAgent: {
        type: String,
        default: ''
    },
    status: {
        type: String,
        enum: ['success', 'failed'],
        default: 'success'
    },
    loginAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('LoginHistory', loginHistorySchema);
