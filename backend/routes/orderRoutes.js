// Order Routes
const router = require('express').Router();
const { checkout, getMyOrders, getOrder } = require('../controllers/orderController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.post('/checkout', checkout);
router.get('/', getMyOrders);
router.get('/:id', getOrder);

module.exports = router;
