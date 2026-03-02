// ============================================
// Wishlist Controller
// ============================================
const Wishlist = require('../models/Wishlist');

// @desc    Get user's wishlist
// @route   GET /api/wishlist
exports.getWishlist = async (req, res) => {
    try {
        let wishlist = await Wishlist.findOne({ user: req.user.id })
            .populate('products.product');

        if (!wishlist) {
            wishlist = await Wishlist.create({ user: req.user.id, products: [] });
        }

        // Filter out null products (deleted products)
        const validProducts = wishlist.products.filter(p => p.product);

        res.json({ success: true, wishlist: validProducts });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// @desc    Toggle product in wishlist (add/remove)
// @route   POST /api/wishlist/toggle
exports.toggleWishlist = async (req, res) => {
    try {
        const { productId } = req.body;
        let wishlist = await Wishlist.findOne({ user: req.user.id });

        if (!wishlist) {
            wishlist = await Wishlist.create({ user: req.user.id, products: [] });
        }

        const existingIndex = wishlist.products.findIndex(
            p => p.product.toString() === productId
        );

        let action;
        if (existingIndex > -1) {
            wishlist.products.splice(existingIndex, 1);
            action = 'removed';
        } else {
            wishlist.products.push({ product: productId });
            action = 'added';
        }

        await wishlist.save();

        res.json({
            success: true,
            action,
            message: action === 'added' ? 'Added to wishlist ❤️' : 'Removed from wishlist',
            count: wishlist.products.length
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// @desc    Check if product is in wishlist
// @route   GET /api/wishlist/check/:productId
exports.checkWishlist = async (req, res) => {
    try {
        const wishlist = await Wishlist.findOne({ user: req.user.id });
        const isInWishlist = wishlist
            ? wishlist.products.some(p => p.product.toString() === req.params.productId)
            : false;

        res.json({ success: true, isInWishlist });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};
