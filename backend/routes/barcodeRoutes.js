// ============================================
// Barcode Routes
// ============================================
const express = require('express');
const router = express.Router();
const { lookupBarcode, smartSearch, generateBarcode, getProductsList } = require('../controllers/barcodeController');

router.get('/lookup/:code', lookupBarcode);
router.post('/smart-search', smartSearch);
router.get('/generate/:productId', generateBarcode);
router.get('/products-list', getProductsList);

module.exports = router;
