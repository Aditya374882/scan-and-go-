// Wishlist Routes
const router = require('express').Router();
const { getWishlist, toggleWishlist, checkWishlist } = require('../controllers/wishlistController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', getWishlist);
router.post('/toggle', toggleWishlist);
router.get('/check/:productId', checkWishlist);

module.exports = router;
