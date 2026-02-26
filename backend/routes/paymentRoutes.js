// Payment Routes
const router = require('express').Router();
const { processPayment, getPaymentHistory } = require('../controllers/paymentController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.post('/process', processPayment);
router.get('/history', getPaymentHistory);

module.exports = router;
