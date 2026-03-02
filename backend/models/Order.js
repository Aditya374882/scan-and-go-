// ============================================
// Order Model - Completed orders
// ============================================
const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product'
    },
    productName: String,
    productBarcode: String,
    quantity: Number,
    price: Number,
    total: Number
});

const orderSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    orderNumber: {
        type: String,
        unique: true,
        required: true
    },
    items: [orderItemSchema],
    subtotal: {
        type: Number,
        required: true
    },
    tax: {
        type: Number,
        required: true
    },
    discount: {
        type: Number,
        default: 0
    },
    couponCode: {
        type: String,
        default: null
    },
    total: {
        type: Number,
        required: true
    },
    paymentStatus: {
        type: String,
        enum: ['pending', 'completed', 'failed', 'refunded'],
        default: 'pending'
    },
    paymentMethod: {
        type: String,
        enum: ['card', 'upi', 'wallet', 'cash'],
        default: 'card'
    },
    transactionId: {
        type: String,
        default: null
    },
    invoiceNumber: {
        type: String,
        default: null
    },
    invoicePath: {
        type: String,
        default: null
    },
    status: {
        type: String,
        enum: ['processing', 'completed', 'cancelled'],
        default: 'processing'
    },
    deliveryMode: {
        type: String,
        enum: ['pickup', 'delivery'],
        default: 'pickup'
    },
    deliveryAddress: {
        name: { type: String, default: null },
        phone: { type: String, default: null },
        street: { type: String, default: null },
        city: { type: String, default: null },
        state: { type: String, default: null },
        zip: { type: String, default: null }
    },
    deliveryStatus: {
        type: String,
        enum: ['pending', 'confirmed', 'shipped', 'out_for_delivery', 'delivered'],
        default: 'pending'
    },
    deliveryCharges: {
        type: Number,
        default: 0
    },
    estimatedDelivery: {
        type: Date,
        default: null
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Order', orderSchema);
