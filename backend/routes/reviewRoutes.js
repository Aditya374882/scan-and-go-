// Review Routes
const router = require('express').Router();
const { getProductReviews, addReview, deleteReview } = require('../controllers/reviewController');
const { protect } = require('../middleware/auth');

router.get('/:productId', getProductReviews);
router.post('/:productId', protect, addReview);
router.delete('/:reviewId', protect, deleteReview);

module.exports = router;
