// ============================================
// Recommendation Controller - AI Product Recommendations
// ============================================
const Product = require('../models/Product');
const Order = require('../models/Order');

// @desc    Get personalized product recommendations
// @route   GET /api/recommend
exports.getRecommendations = async (req, res) => {
    try {
        let recommendations = [];

        if (req.user) {
            // Step 1: Get user's purchase history
            const userOrders = await Order.find({
                user: req.user.id,
                paymentStatus: 'completed'
            });

            // Extract purchased product IDs and categories
            const purchasedIds = new Set();
            const categoryCount = {};
            const brandCount = {};

            for (const order of userOrders) {
                for (const item of order.items) {
                    purchasedIds.add(item.product?.toString());
                }
            }

            // Get full product details of purchased items
            const purchasedProducts = await Product.find({
                _id: { $in: Array.from(purchasedIds) }
            });

            for (const p of purchasedProducts) {
                categoryCount[p.category] = (categoryCount[p.category] || 0) + 1;
                brandCount[p.brand] = (brandCount[p.brand] || 0) + 1;
            }

            // Step 2: Collaborative filtering - find similar products
            // Recommend products from most purchased categories that user hasn't bought
            const sortedCategories = Object.entries(categoryCount)
                .sort((a, b) => b[1] - a[1])
                .map(entry => entry[0]);

            if (sortedCategories.length > 0) {
                recommendations = await Product.find({
                    _id: { $nin: Array.from(purchasedIds) },
                    category: { $in: sortedCategories.slice(0, 3) },
                    isActive: true,
                    stock: { $gt: 0 }
                })
                    .sort({ salesCount: -1 })
                    .limit(8);
            }

            // Step 3: If not enough, add popular products
            if (recommendations.length < 8) {
                const moreProducts = await Product.find({
                    _id: { $nin: [...Array.from(purchasedIds), ...recommendations.map(r => r._id)] },
                    isActive: true,
                    stock: { $gt: 0 }
                })
                    .sort({ salesCount: -1 })
                    .limit(8 - recommendations.length);

                recommendations = [...recommendations, ...moreProducts];
            }
        } else {
            // For non-logged users: return popular products
            recommendations = await Product.find({ isActive: true, stock: { $gt: 0 } })
                .sort({ salesCount: -1 })
                .limit(8);
        }

        // Add recommendation reasons
        const enriched = recommendations.map(product => ({
            ...product.toObject(),
            recommendationReason: getRecommendationReason(product)
        }));

        res.status(200).json({
            success: true,
            count: enriched.length,
            recommendations: enriched
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// @desc    Get frequently bought together
// @route   GET /api/recommend/together/:productId
exports.getBoughtTogether = async (req, res) => {
    try {
        const { productId } = req.params;

        // Find orders containing this product
        const ordersWithProduct = await Order.find({
            'items.product': productId,
            paymentStatus: 'completed'
        }).limit(50);

        // Count co-occurring products
        const coProducts = {};
        for (const order of ordersWithProduct) {
            for (const item of order.items) {
                const id = item.product?.toString();
                if (id && id !== productId) {
                    coProducts[id] = (coProducts[id] || 0) + 1;
                }
            }
        }

        // Sort by frequency and get top 4
        const topIds = Object.entries(coProducts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 4)
            .map(entry => entry[0]);

        const products = await Product.find({
            _id: { $in: topIds },
            isActive: true
        });

        res.status(200).json({ success: true, products });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// Helper: Generate recommendation reason
function getRecommendationReason(product) {
    if (product.salesCount > 50) return '🔥 Bestseller';
    if (product.discount > 20) return '💰 Great Deal';
    if (product.salesCount > 20) return '⭐ Popular Choice';
    const reasons = ['🆕 Trending Now', '👍 Customers Love This', '✨ Recommended For You'];
    return reasons[Math.floor(Math.random() * reasons.length)];
}
