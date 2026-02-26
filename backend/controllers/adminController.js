// ============================================
// Admin Controller - Dashboard, Analytics, Management
// ============================================
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const AdminLog = require('../models/AdminLog');
const LoginHistory = require('../models/LoginHistory');
const Coupon = require('../models/Coupon');

// @desc    Get dashboard analytics
// @route   GET /api/admin/dashboard
exports.getDashboard = async (req, res) => {
    try {
        const totalUsers = await User.countDocuments({ role: 'customer' });
        const totalProducts = await Product.countDocuments({ isActive: true });
        const totalOrders = await Order.countDocuments();
        const completedOrders = await Order.countDocuments({ paymentStatus: 'completed' });

        // Total revenue
        const revenueResult = await Order.aggregate([
            { $match: { paymentStatus: 'completed' } },
            { $group: { _id: null, total: { $sum: '$total' } } }
        ]);
        const totalRevenue = revenueResult.length > 0 ? revenueResult[0].total : 0;

        // Today's revenue
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const dailyRevenueResult = await Order.aggregate([
            { $match: { paymentStatus: 'completed', createdAt: { $gte: today } } },
            { $group: { _id: null, total: { $sum: '$total' } } }
        ]);
        const dailyRevenue = dailyRevenueResult.length > 0 ? dailyRevenueResult[0].total : 0;

        // Revenue last 7 days (for chart)
        const last7Days = [];
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            date.setHours(0, 0, 0, 0);
            const nextDay = new Date(date);
            nextDay.setDate(nextDay.getDate() + 1);

            const dayRevenue = await Order.aggregate([
                { $match: { paymentStatus: 'completed', createdAt: { $gte: date, $lt: nextDay } } },
                { $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } }
            ]);

            last7Days.push({
                date: date.toISOString().split('T')[0],
                label: date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' }),
                revenue: dayRevenue.length > 0 ? dayRevenue[0].total : 0,
                orders: dayRevenue.length > 0 ? dayRevenue[0].count : 0
            });
        }

        // Top selling products
        const topProducts = await Product.find({ isActive: true })
            .sort({ salesCount: -1 })
            .limit(5)
            .select('name barcode salesCount price category');

        // Category distribution
        const categoryData = await Product.aggregate([
            { $match: { isActive: true } },
            { $group: { _id: '$category', count: { $sum: 1 }, totalSales: { $sum: '$salesCount' } } },
            { $sort: { totalSales: -1 } }
        ]);

        // Recent orders
        const recentOrders = await Order.find()
            .sort({ createdAt: -1 })
            .limit(10)
            .populate('user', 'name email');

        // Low stock products
        const lowStock = await Product.find({ isActive: true, stock: { $lt: 10 } })
            .sort({ stock: 1 })
            .limit(10)
            .select('name barcode stock category');

        // Payment method distribution
        const paymentMethods = await Payment.aggregate([
            { $match: { status: 'success' } },
            { $group: { _id: '$method', count: { $sum: 1 }, total: { $sum: '$amount' } } }
        ]);

        // Flagged transactions
        const flaggedCount = await Payment.countDocuments({ isFlagged: true });

        res.status(200).json({
            success: true,
            dashboard: {
                totalUsers,
                totalProducts,
                totalOrders,
                completedOrders,
                totalRevenue: Math.round(totalRevenue * 100) / 100,
                dailyRevenue: Math.round(dailyRevenue * 100) / 100,
                last7Days,
                topProducts,
                categoryData,
                recentOrders,
                lowStock,
                paymentMethods,
                flaggedCount
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// @desc    Get all users
// @route   GET /api/admin/users
exports.getAllUsers = async (req, res) => {
    try {
        const { page = 1, limit = 20, role } = req.query;
        let query = {};
        if (role) query.role = role;

        const total = await User.countDocuments(query);
        const users = await User.find(query)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(Number(limit));

        res.status(200).json({ success: true, total, users });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// @desc    Get all orders
// @route   GET /api/admin/orders
exports.getAllOrders = async (req, res) => {
    try {
        const { page = 1, limit = 20, status } = req.query;
        let query = {};
        if (status) query.paymentStatus = status;

        const total = await Order.countDocuments(query);
        const orders = await Order.find(query)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(Number(limit))
            .populate('user', 'name email');

        res.status(200).json({ success: true, total, orders });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// @desc    Get all payments
// @route   GET /api/admin/payments
exports.getAllPayments = async (req, res) => {
    try {
        const { page = 1, limit = 20, status } = req.query;
        let query = {};
        if (status) query.status = status;

        const total = await Payment.countDocuments(query);
        const payments = await Payment.find(query)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(Number(limit))
            .populate('user', 'name email')
            .populate('order', 'orderNumber');

        res.status(200).json({ success: true, total, payments });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// @desc    Export data as CSV
// @route   GET /api/admin/export/:type
exports.exportData = async (req, res) => {
    try {
        const { type } = req.params;
        let data = [];
        let fields = [];

        switch (type) {
            case 'users':
                data = await User.find().lean();
                fields = ['name', 'email', 'phone', 'role', 'isActive', 'createdAt'];
                break;
            case 'orders':
                data = await Order.find().populate('user', 'name email').lean();
                fields = ['orderNumber', 'user.name', 'user.email', 'subtotal', 'tax', 'discount', 'total', 'paymentStatus', 'paymentMethod', 'createdAt'];
                break;
            case 'products':
                data = await Product.find().lean();
                fields = ['name', 'barcode', 'brand', 'category', 'price', 'mrp', 'stock', 'salesCount'];
                break;
            case 'payments':
                data = await Payment.find().populate('user', 'name email').lean();
                fields = ['transactionId', 'user.name', 'amount', 'method', 'status', 'fraudScore', 'isFlagged', 'createdAt'];
                break;
            default:
                return res.status(400).json({ success: false, error: 'Invalid export type' });
        }

        // Convert to CSV
        const csvHeader = fields.join(',');
        const csvRows = data.map(row => {
            return fields.map(field => {
                const parts = field.split('.');
                let value = row;
                for (const part of parts) {
                    value = value ? value[part] : '';
                }
                // Escape commas and quotes in CSV values
                if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
                    value = `"${value.replace(/"/g, '""')}"`;
                }
                return value || '';
            }).join(',');
        });

        const csv = [csvHeader, ...csvRows].join('\n');

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename=${type}_export_${Date.now()}.csv`);
        res.send(csv);
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// @desc    Manage coupons (CRUD)
// @route   GET /api/admin/coupons
exports.getCoupons = async (req, res) => {
    try {
        const coupons = await Coupon.find().sort({ createdAt: -1 });
        res.status(200).json({ success: true, coupons });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// @route   POST /api/admin/coupons
exports.createCoupon = async (req, res) => {
    try {
        const coupon = await Coupon.create(req.body);
        res.status(201).json({ success: true, coupon });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// @route   DELETE /api/admin/coupons/:id
exports.deleteCoupon = async (req, res) => {
    try {
        await Coupon.findByIdAndDelete(req.params.id);
        res.status(200).json({ success: true, message: 'Coupon deleted' });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// @desc    Sales prediction data (simple moving average)
// @route   GET /api/admin/predictions
exports.getSalesPrediction = async (req, res) => {
    try {
        // Get last 30 days of sales data
        const salesData = [];
        for (let i = 29; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            date.setHours(0, 0, 0, 0);
            const nextDay = new Date(date);
            nextDay.setDate(nextDay.getDate() + 1);

            const dayData = await Order.aggregate([
                { $match: { paymentStatus: 'completed', createdAt: { $gte: date, $lt: nextDay } } },
                { $group: { _id: null, totalSales: { $sum: '$total' }, orderCount: { $sum: 1 } } }
            ]);

            salesData.push({
                date: date.toISOString().split('T')[0],
                sales: dayData.length > 0 ? dayData[0].totalSales : 0,
                orders: dayData.length > 0 ? dayData[0].orderCount : 0
            });
        }

        // Simple Moving Average prediction for next 7 days
        const predictions = [];
        const windowSize = 7;
        for (let i = 0; i < 7; i++) {
            const recentSales = salesData.slice(-windowSize).map(d => d.sales);
            const avgSales = recentSales.reduce((a, b) => a + b, 0) / windowSize;
            const trend = (recentSales[recentSales.length - 1] - recentSales[0]) / windowSize;
            const predicted = Math.max(0, avgSales + trend * (i + 1) + (Math.random() * avgSales * 0.1));

            const futureDate = new Date();
            futureDate.setDate(futureDate.getDate() + i + 1);
            predictions.push({
                date: futureDate.toISOString().split('T')[0],
                predictedSales: Math.round(predicted * 100) / 100,
                confidence: Math.max(50, 95 - (i * 5))
            });
        }

        res.status(200).json({ success: true, salesData, predictions });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};
