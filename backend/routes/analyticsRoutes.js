// ============================================
// Analytics Routes
// ============================================
const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/auth');
const {
    getCustomerBehavior,
    getUserInsights
} = require('../controllers/analyticsController');

// Admin: Customer behavior analytics
router.get('/behavior', protect, adminOnly, getCustomerBehavior);

// User: Personal shopping insights
router.get('/my-insights', protect, getUserInsights);

module.exports = router;
