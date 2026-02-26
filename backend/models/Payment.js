// ============================================
// Payment Model - Payment transaction logs
// ============================================
const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    order: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order',
        required: true
    },
    transactionId: {
        type: String,
        unique: true,
        required: true
    },
    amount: {
        type: Number,
        required: true
    },
    method: {
        type: String,
        enum: ['card', 'upi', 'wallet', 'cash'],
        required: true
    },
    cardLast4: {
        type: String,
        default: null
    },
    status: {
        type: String,
        enum: ['success', 'failed', 'pending', 'refunded'],
        default: 'pending'
    },
    fraudScore: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
    },
    isFlagged: {
        type: Boolean,
        default: false
    },
    failureReason: {
        type: String,
        default: null
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Payment', paymentSchema);
