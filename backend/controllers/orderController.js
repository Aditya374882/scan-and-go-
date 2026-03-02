// ============================================
// Order Controller - Checkout & Order Management
// ============================================
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Payment = require('../models/Payment');
const Coupon = require('../models/Coupon');
const { v4: uuidv4 } = require('uuid');

// @desc    Create order from cart (Checkout)
// @route   POST /api/orders/checkout
exports.checkout = async (req, res) => {
    try {
        const { paymentMethod = 'card', deliveryMode = 'pickup', deliveryAddress = null } = req.body;

        // Get user's cart
        const cart = await Cart.findOne({ user: req.user.id }).populate('items.product');

        if (!cart || cart.items.length === 0) {
            return res.status(400).json({ success: false, error: 'Cart is empty' });
        }

        // Validate delivery address for home delivery
        if (deliveryMode === 'delivery') {
            if (!deliveryAddress || !deliveryAddress.street || !deliveryAddress.city) {
                return res.status(400).json({ success: false, error: 'Delivery address is required for home delivery' });
            }
        }

        // Validate stock and build order items
        const orderItems = [];
        for (const item of cart.items) {
            const product = await Product.findById(item.product._id);
            if (!product || product.stock < item.quantity) {
                return res.status(400).json({
                    success: false,
                    error: `Insufficient stock for ${item.product.name}`
                });
            }
            orderItems.push({
                product: product._id,
                productName: product.name,
                productBarcode: product.barcode,
                quantity: item.quantity,
                price: item.price,
                total: item.price * item.quantity
            });
        }

        // Calculate totals
        const subtotal = orderItems.reduce((sum, item) => sum + item.total, 0);
        const tax = Math.round(subtotal * 0.18 * 100) / 100;
        const discount = cart.couponDiscount || 0;

        // Delivery charges: ₹40 flat, free above ₹500
        let deliveryCharges = 0;
        if (deliveryMode === 'delivery') {
            deliveryCharges = subtotal >= 500 ? 0 : 40;
        }

        const total = Math.round((subtotal + tax - discount + deliveryCharges) * 100) / 100;

        // Generate order number
        const orderNumber = 'SNG-' + Date.now().toString(36).toUpperCase() + '-' +
            Math.random().toString(36).substr(2, 4).toUpperCase();

        // Estimated delivery: 2 days from now for delivery orders
        let estimatedDelivery = null;
        if (deliveryMode === 'delivery') {
            estimatedDelivery = new Date();
            estimatedDelivery.setDate(estimatedDelivery.getDate() + 2);
        }

        // Create order
        const order = await Order.create({
            user: req.user.id,
            orderNumber,
            items: orderItems,
            subtotal,
            tax,
            discount,
            couponCode: cart.couponCode,
            total,
            paymentMethod,
            paymentStatus: 'pending',
            status: 'processing',
            deliveryMode,
            deliveryAddress: deliveryMode === 'delivery' ? deliveryAddress : undefined,
            deliveryStatus: deliveryMode === 'delivery' ? 'pending' : undefined,
            deliveryCharges,
            estimatedDelivery
        });

        // Update coupon usage if applied
        if (cart.couponCode) {
            await Coupon.findOneAndUpdate(
                { code: cart.couponCode },
                { $inc: { usedCount: 1 } }
            );
        }

        // Reduce stock for each product
        for (const item of orderItems) {
            await Product.findByIdAndUpdate(item.product, {
                $inc: { stock: -item.quantity, salesCount: item.quantity }
            });
        }

        // Clear the cart
        cart.items = [];
        cart.couponCode = null;
        cart.couponDiscount = 0;
        await cart.save();

        res.status(201).json({ success: true, order });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// @desc    Get user's orders
// @route   GET /api/orders
exports.getMyOrders = async (req, res) => {
    try {
        const orders = await Order.find({ user: req.user.id })
            .sort({ createdAt: -1 })
            .populate('items.product');

        res.status(200).json({ success: true, count: orders.length, orders });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// @desc    Get single order
// @route   GET /api/orders/:id
exports.getOrder = async (req, res) => {
    try {
        const order = await Order.find({ _id: req.params.id, user: req.user.id })
            .populate('items.product');

        if (!order || order.length === 0) {
            return res.status(404).json({ success: false, error: 'Order not found' });
        }

        res.status(200).json({ success: true, order: order[0] });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};
