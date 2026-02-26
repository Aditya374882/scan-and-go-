// Admin Routes
const router = require('express').Router();
const { getDashboard, getAllUsers, getAllOrders, getAllPayments, exportData, getCoupons, createCoupon, deleteCoupon, getSalesPrediction } = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/auth');

router.use(protect, adminOnly); // All admin routes require admin role
router.get('/dashboard', getDashboard);
router.get('/users', getAllUsers);
router.get('/orders', getAllOrders);
router.get('/payments', getAllPayments);
router.get('/export/:type', exportData);
router.get('/coupons', getCoupons);
router.post('/coupons', createCoupon);
router.delete('/coupons/:id', deleteCoupon);
router.get('/predictions', getSalesPrediction);

module.exports = router;
