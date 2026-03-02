// ============================================
// Review Controller - Product Reviews & Ratings
// ============================================
const Review = require('../models/Review');
const Product = require('../models/Product');

// @desc    Get reviews for a product
// @route   GET /api/reviews/:productId
exports.getProductReviews = async (req, res) => {
    try {
        const reviews = await Review.find({ product: req.params.productId })
            .populate('user', 'name avatar')
            .sort({ createdAt: -1 });

        // Calculate average rating
        const totalRatings = reviews.length;
        const avgRating = totalRatings > 0
            ? (reviews.reduce((sum, r) => sum + r.rating, 0) / totalRatings).toFixed(1)
            : 0;

        // Rating distribution
        const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
        reviews.forEach(r => distribution[r.rating]++);

        res.json({
            success: true,
            reviews,
            stats: {
                totalRatings,
                avgRating: parseFloat(avgRating),
                distribution
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// @desc    Add/update review for a product
// @route   POST /api/reviews/:productId
exports.addReview = async (req, res) => {
    try {
        const { rating, title, comment } = req.body;

        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({ success: false, error: 'Rating must be between 1 and 5' });
        }

        // Check if product exists
        const product = await Product.findById(req.params.productId);
        if (!product) {
            return res.status(404).json({ success: false, error: 'Product not found' });
        }

        // Upsert review (create or update)
        const review = await Review.findOneAndUpdate(
            { product: req.params.productId, user: req.user.id },
            { rating, title, comment },
            { upsert: true, new: true, runValidators: true }
        );

        res.status(201).json({
            success: true,
            message: 'Review submitted successfully! ⭐',
            review
        });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(400).json({ success: false, error: 'You already reviewed this product' });
        }
        res.status(500).json({ success: false, error: err.message });
    }
};

// @desc    Delete a review
// @route   DELETE /api/reviews/:reviewId
exports.deleteReview = async (req, res) => {
    try {
        const review = await Review.findOne({ _id: req.params.reviewId, user: req.user.id });
        if (!review) {
            return res.status(404).json({ success: false, error: 'Review not found' });
        }

        await review.deleteOne();
        res.json({ success: true, message: 'Review deleted' });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};
