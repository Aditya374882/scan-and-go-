// ============================================
// Analytics Controller - Customer Behavior & Insights
// ============================================
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const User = require('../models/User');
const Product = require('../models/Product');

// @desc    Get customer behavior analytics
// @route   GET /api/admin/analytics/behavior
exports.getCustomerBehavior = async (req, res) => {
    try {
        // 1. Top customers by spending
        const topCustomers = await Order.aggregate([
            { $match: { paymentStatus: 'completed' } },
            {
                $group: {
                    _id: '$user',
                    totalSpent: { $sum: '$total' },
                    orderCount: { $sum: 1 },
                    avgOrderValue: { $avg: '$total' }
                }
            },
            { $sort: { totalSpent: -1 } },
            { $limit: 10 },
            {
                $lookup: {
                    from: 'users',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'userInfo'
                }
            },
            { $unwind: '$userInfo' },
            {
                $project: {
                    name: '$userInfo.name',
                    email: '$userInfo.email',
                    totalSpent: { $round: ['$totalSpent', 2] },
                    orderCount: 1,
                    avgOrderValue: { $round: ['$avgOrderValue', 2] }
                }
            }
        ]);

        // 2. Shopping hours heatmap (hour of day distribution)
        const hourlyData = await Order.aggregate([
            { $match: { paymentStatus: 'completed' } },
            {
                $group: {
                    _id: { $hour: '$createdAt' },
                    count: { $sum: 1 },
                    revenue: { $sum: '$total' }
                }
            },
            { $sort: { _id: 1 } }
        ]);

        // Fill all 24 hours
        const shoppingHours = [];
        for (let h = 0; h < 24; h++) {
            const found = hourlyData.find(d => d._id === h);
            shoppingHours.push({
                hour: h,
                label: `${h.toString().padStart(2, '0')}:00`,
                orders: found ? found.count : 0,
                revenue: found ? Math.round(found.revenue * 100) / 100 : 0
            });
        }

        // 3. Category preferences (what categories sell most)
        const categoryPreferences = await Order.aggregate([
            { $match: { paymentStatus: 'completed' } },
            { $unwind: '$items' },
            {
                $lookup: {
                    from: 'products',
                    localField: 'items.product',
                    foreignField: '_id',
                    as: 'productInfo'
                }
            },
            { $unwind: { path: '$productInfo', preserveNullAndEmptyArrays: true } },
            {
                $group: {
                    _id: '$productInfo.category',
                    totalQuantity: { $sum: '$items.quantity' },
                    totalRevenue: { $sum: '$items.total' },
                    uniqueCustomers: { $addToSet: '$user' }
                }
            },
            {
                $project: {
                    category: '$_id',
                    totalQuantity: 1,
                    totalRevenue: { $round: ['$totalRevenue', 2] },
                    customerCount: { $size: '$uniqueCustomers' }
                }
            },
            { $sort: { totalRevenue: -1 } }
        ]);

        // 4. Repeat customer rate
        const customerOrderCounts = await Order.aggregate([
            { $match: { paymentStatus: 'completed' } },
            { $group: { _id: '$user', count: { $sum: 1 } } }
        ]);
        const totalCustomers = customerOrderCounts.length;
        const repeatCustomers = customerOrderCounts.filter(c => c.count > 1).length;
        const repeatRate = totalCustomers > 0 ? Math.round((repeatCustomers / totalCustomers) * 100) : 0;

        // 5. Weekly trend (last 4 weeks)
        const weeklyTrend = [];
        for (let w = 3; w >= 0; w--) {
            const weekStart = new Date();
            weekStart.setDate(weekStart.getDate() - (w * 7 + 7));
            weekStart.setHours(0, 0, 0, 0);
            const weekEnd = new Date();
            weekEnd.setDate(weekEnd.getDate() - (w * 7));
            weekEnd.setHours(23, 59, 59, 999);

            const weekData = await Order.aggregate([
                { $match: { paymentStatus: 'completed', createdAt: { $gte: weekStart, $lte: weekEnd } } },
                { $group: { _id: null, revenue: { $sum: '$total' }, orders: { $sum: 1 } } }
            ]);

            weeklyTrend.push({
                week: `Week ${4 - w}`,
                startDate: weekStart.toISOString().split('T')[0],
                revenue: weekData.length > 0 ? Math.round(weekData[0].revenue * 100) / 100 : 0,
                orders: weekData.length > 0 ? weekData[0].orders : 0
            });
        }

        res.status(200).json({
            success: true,
            analytics: {
                topCustomers,
                shoppingHours,
                categoryPreferences,
                repeatRate,
                totalCustomers,
                repeatCustomers,
                weeklyTrend
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// @desc    Get user shopping insights (for profile page)
// @route   GET /api/analytics/my-insights
exports.getUserInsights = async (req, res) => {
    try {
        const userId = req.user.id;

        // User's orders
        const orders = await Order.find({ user: userId, paymentStatus: 'completed' });

        const totalSpent = orders.reduce((sum, o) => sum + o.total, 0);
        const orderCount = orders.length;
        const avgOrderValue = orderCount > 0 ? totalSpent / orderCount : 0;

        // Category breakdown
        const categoryMap = {};
        for (const order of orders) {
            for (const item of order.items) {
                const cat = item.category || 'Other';
                if (!categoryMap[cat]) categoryMap[cat] = { count: 0, spent: 0 };
                categoryMap[cat].count += item.quantity;
                categoryMap[cat].spent += item.total || 0;
            }
        }

        // Favorite category
        const categories = Object.entries(categoryMap).sort((a, b) => b[1].spent - a[1].spent);
        const favoriteCategory = categories.length > 0 ? categories[0][0] : 'N/A';

        // Monthly spending (last 6 months)
        const monthlySpending = [];
        for (let m = 5; m >= 0; m--) {
            const monthStart = new Date();
            monthStart.setMonth(monthStart.getMonth() - m);
            monthStart.setDate(1);
            monthStart.setHours(0, 0, 0, 0);
            const monthEnd = new Date(monthStart);
            monthEnd.setMonth(monthEnd.getMonth() + 1);

            const monthOrders = orders.filter(o => {
                const d = new Date(o.createdAt);
                return d >= monthStart && d < monthEnd;
            });

            monthlySpending.push({
                month: monthStart.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
                spent: Math.round(monthOrders.reduce((s, o) => s + o.total, 0) * 100) / 100,
                orders: monthOrders.length
            });
        }

        // Total items purchased
        const totalItems = orders.reduce((sum, o) => sum + (o.items?.length || 0), 0);

        // Total savings
        const totalSavings = orders.reduce((sum, o) => sum + (o.discount || 0), 0);

        res.status(200).json({
            success: true,
            insights: {
                totalSpent: Math.round(totalSpent * 100) / 100,
                orderCount,
                avgOrderValue: Math.round(avgOrderValue * 100) / 100,
                totalItems,
                totalSavings: Math.round(totalSavings * 100) / 100,
                favoriteCategory,
                categoryBreakdown: categories.map(([cat, data]) => ({
                    category: cat,
                    count: data.count,
                    spent: Math.round(data.spent * 100) / 100
                })),
                monthlySpending
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};
