// ============================================
// Product Model - Store product catalog
// ============================================
const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Product name is required'],
        trim: true
    },
    barcode: {
        type: String,
        required: [true, 'Barcode is required'],
        unique: true,
        index: true
    },
    brand: {
        type: String,
        default: 'Generic'
    },
    category: {
        type: String,
        required: [true, 'Category is required'],
        enum: ['Groceries', 'Beverages', 'Dairy', 'Snacks', 'Personal Care',
            'Household', 'Frozen', 'Bakery', 'Fruits & Vegetables', 'Electronics', 'Other']
    },
    price: {
        type: Number,
        required: [true, 'Price is required'],
        min: 0
    },
    mrp: {
        type: Number,
        required: true,
        min: 0
    },
    discount: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
    },
    stock: {
        type: Number,
        required: true,
        default: 0,
        min: 0
    },
    description: {
        type: String,
        default: ''
    },
    image: {
        type: String,
        default: '/assets/images/default-product.png'
    },
    weight: {
        type: String,
        default: ''
    },
    unit: {
        type: String,
        default: 'piece'
    },
    isActive: {
        type: Boolean,
        default: true
    },
    salesCount: {
        type: Number,
        default: 0
    },
    tags: [{
        type: String
    }],
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// Update timestamp on save
productSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

// Text index for smart search
productSchema.index({ name: 'text', brand: 'text', category: 'text', tags: 'text' });

module.exports = mongoose.model('Product', productSchema);
