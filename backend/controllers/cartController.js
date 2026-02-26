// ============================================
// Cart Controller - Add, Remove, Update, Apply Coupon
// ============================================
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');

// @desc    Get user's cart
// @route   GET /api/cart
exports.getCart = async (req, res) => {
    try {
        let cart = await Cart.findOne({ user: req.user.id }).populate('items.product');

        if (!cart) {
            cart = await Cart.create({ user: req.user.id, items: [] });
        }

        res.status(200).json({ success: true, cart });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// @desc    Add item to cart
// @route   POST /api/cart/add
exports.addToCart = async (req, res) => {
    try {
        const { productId, quantity = 1 } = req.body;

        const product = await Product.findById(productId);
        if (!product) {
            return res.status(404).json({ success: false, error: 'Product not found' });
        }

        if (product.stock < quantity) {
            return res.status(400).json({ success: false, error: 'Insufficient stock' });
        }

        let cart = await Cart.findOne({ user: req.user.id });
        if (!cart) {
            cart = new Cart({ user: req.user.id, items: [] });
        }

        // Check if product already in cart
        const existingItem = cart.items.find(
            item => item.product.toString() === productId
        );

        if (existingItem) {
            existingItem.quantity += Number(quantity);
            existingItem.price = product.price;
        } else {
            cart.items.push({
                product: productId,
                quantity: Number(quantity),
                price: product.price
            });
        }

        cart.updatedAt = Date.now();
        await cart.save();

        // Populate product details before returning
        cart = await Cart.findOne({ user: req.user.id }).populate('items.product');

        res.status(200).json({ success: true, cart });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// @desc    Update item quantity
// @route   PUT /api/cart/update
exports.updateCartItem = async (req, res) => {
    try {
        const { productId, quantity } = req.body;

        let cart = await Cart.findOne({ user: req.user.id });
        if (!cart) {
            return res.status(404).json({ success: false, error: 'Cart not found' });
        }

        const item = cart.items.find(
            item => item.product.toString() === productId
        );

        if (!item) {
            return res.status(404).json({ success: false, error: 'Item not in cart' });
        }

        if (quantity <= 0) {
            cart.items = cart.items.filter(
                item => item.product.toString() !== productId
            );
        } else {
            // Check stock
            const product = await Product.findById(productId);
            if (product.stock < quantity) {
                return res.status(400).json({ success: false, error: 'Insufficient stock' });
            }
            item.quantity = quantity;
        }

        cart.updatedAt = Date.now();
        await cart.save();

        cart = await Cart.findOne({ user: req.user.id }).populate('items.product');
        res.status(200).json({ success: true, cart });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// @desc    Remove item from cart
// @route   DELETE /api/cart/remove/:productId
exports.removeFromCart = async (req, res) => {
    try {
        let cart = await Cart.findOne({ user: req.user.id });
        if (!cart) {
            return res.status(404).json({ success: false, error: 'Cart not found' });
        }

        cart.items = cart.items.filter(
            item => item.product.toString() !== req.params.productId
        );

        cart.updatedAt = Date.now();
        await cart.save();

        cart = await Cart.findOne({ user: req.user.id }).populate('items.product');
        res.status(200).json({ success: true, cart });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// @desc    Clear entire cart
// @route   DELETE /api/cart/clear
exports.clearCart = async (req, res) => {
    try {
        let cart = await Cart.findOne({ user: req.user.id });
        if (cart) {
            cart.items = [];
            cart.couponCode = null;
            cart.couponDiscount = 0;
            await cart.save();
        }

        res.status(200).json({ success: true, message: 'Cart cleared' });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// @desc    Apply coupon code
// @route   POST /api/cart/apply-coupon
exports.applyCoupon = async (req, res) => {
    try {
        const { code } = req.body;

        const coupon = await Coupon.findOne({
            code: code.toUpperCase(),
            isActive: true,
            expiresAt: { $gt: new Date() }
        });

        if (!coupon) {
            return res.status(400).json({ success: false, error: 'Invalid or expired coupon' });
        }

        if (coupon.usedCount >= coupon.usageLimit) {
            return res.status(400).json({ success: false, error: 'Coupon usage limit reached' });
        }

        let cart = await Cart.findOne({ user: req.user.id }).populate('items.product');
        if (!cart || cart.items.length === 0) {
            return res.status(400).json({ success: false, error: 'Cart is empty' });
        }

        const subtotal = cart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

        if (subtotal < coupon.minOrderAmount) {
            return res.status(400).json({
                success: false,
                error: `Minimum order amount is ₹${coupon.minOrderAmount}`
            });
        }

        let discount;
        if (coupon.discountType === 'percentage') {
            discount = Math.min((subtotal * coupon.discountValue) / 100, coupon.maxDiscount);
        } else {
            discount = coupon.discountValue;
        }

        cart.couponCode = coupon.code;
        cart.couponDiscount = Math.round(discount * 100) / 100;
        await cart.save();

        cart = await Cart.findOne({ user: req.user.id }).populate('items.product');
        res.status(200).json({
            success: true,
            message: `Coupon applied! You save ₹${discount.toFixed(2)}`,
            cart
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};
