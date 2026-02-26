// Recommendation Routes
const router = require('express').Router();
const { getRecommendations, getBoughtTogether } = require('../controllers/recommendController');
const { protect } = require('../middleware/auth');

router.get('/', protect, getRecommendations);
router.get('/together/:productId', getBoughtTogether);

module.exports = router;
