// ============================================
// Cart Model - User's shopping cart
// ============================================
const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema({
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true
    },
    quantity: {
        type: Number,
        required: true,
        min: 1,
        default: 1
    },
    price: {
        type: Number,
        required: true
    },
    addedAt: {
        type: Date,
        default: Date.now
    }
});

const cartSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },
    items: [cartItemSchema],
    couponCode: {
        type: String,
        default: null
    },
    couponDiscount: {
        type: Number,
        default: 0
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// Virtual: subtotal
cartSchema.virtual('subtotal').get(function () {
    return this.items.reduce((total, item) => total + (item.price * item.quantity), 0);
});

// Virtual: tax (GST 18%)
cartSchema.virtual('tax').get(function () {
    return Math.round(this.subtotal * 0.18 * 100) / 100;
});

// Virtual: grand total
cartSchema.virtual('total').get(function () {
    const sub = this.subtotal;
    const tax = Math.round(sub * 0.18 * 100) / 100;
    const discount = this.couponDiscount || 0;
    return Math.round((sub + tax - discount) * 100) / 100;
});

cartSchema.set('toJSON', { virtuals: true });
cartSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Cart', cartSchema);
