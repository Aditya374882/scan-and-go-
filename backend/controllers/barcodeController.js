// ============================================
// Barcode Controller - Scan & Lookup Products + AI Features
// ============================================
const Product = require('../models/Product');
const Order = require('../models/Order');
const https = require('https');
const http = require('http');

// @desc    Lookup product by barcode (with related products)
// @route   GET /api/barcode/lookup/:code
exports.lookupBarcode = async (req, res) => {
    try {
        const { code } = req.params;

        // Step 1: Check internal database first
        const internalProduct = await Product.findOne({ barcode: code, isActive: true });

        if (internalProduct) {
            // Fetch "Frequently Bought Together" products
            const relatedProducts = await getFrequentlyBoughtTogether(internalProduct._id.toString());

            // AI Price Insight
            const priceInsight = generatePriceInsight(internalProduct);

            return res.status(200).json({
                success: true,
                source: 'internal',
                product: internalProduct,
                relatedProducts,
                priceInsight,
                aiTags: generateAiTags(internalProduct)
            });
        }

        // Step 2: Try external API (Open Food Facts - free, no API key needed)
        try {
            const apiUrl = `${process.env.BARCODE_API_URL || 'https://world.openfoodfacts.org/api/v0/product'}/${code}.json`;

            const externalData = await fetchExternalProduct(apiUrl);

            if (externalData && externalData.status === 1 && externalData.product) {
                const p = externalData.product;
                const productData = {
                    name: p.product_name || p.product_name_en || 'Unknown Product',
                    barcode: code,
                    brand: p.brands || 'Unknown Brand',
                    category: mapCategory(p.categories_tags),
                    price: generatePrice(),
                    mrp: 0,
                    description: p.generic_name || '',
                    image: p.image_url || '/assets/images/default-product.png',
                    weight: p.quantity || '',
                    source: 'external_api'
                };
                productData.mrp = Math.round(productData.price * 1.2);

                // Save to internal database for future lookups
                const savedProduct = await Product.create({
                    ...productData,
                    stock: 50,
                    discount: 0
                });

                return res.status(200).json({
                    success: true,
                    source: 'external_api',
                    product: savedProduct,
                    relatedProducts: [],
                    priceInsight: generatePriceInsight(savedProduct),
                    aiTags: generateAiTags(savedProduct)
                });
            }
        } catch (apiErr) {
            console.log('External API failed, product not found:', apiErr.message);
        }

        // Step 3: Product not found anywhere
        return res.status(404).json({
            success: false,
            error: 'Product not found. Try adding it manually.',
            barcode: code
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// @desc    AI Smart Search - find products by name/brand/category
// @route   POST /api/barcode/smart-search
exports.smartSearch = async (req, res) => {
    try {
        const { query } = req.body;

        if (!query || query.trim().length < 2) {
            return res.status(400).json({ success: false, error: 'Search query too short' });
        }

        const searchTerm = query.trim();

        // Multi-strategy search for better results
        let products = [];

        // Strategy 1: Text index search
        try {
            products = await Product.find(
                { $text: { $search: searchTerm }, isActive: true },
                { score: { $meta: 'textScore' } }
            ).sort({ score: { $meta: 'textScore' } }).limit(10);
        } catch (e) { /* fallback below */ }

        // Strategy 2: Regex fallback if text search returns nothing
        if (products.length === 0) {
            const regex = new RegExp(searchTerm.split(' ').join('|'), 'i');
            products = await Product.find({
                isActive: true,
                $or: [
                    { name: regex },
                    { brand: regex },
                    { category: regex },
                    { tags: regex },
                    { barcode: regex }
                ]
            }).sort({ salesCount: -1 }).limit(10);
        }

        // AI: Calculate relevance score for each product
        const enriched = products.map(p => {
            const product = p.toObject();
            product.relevanceScore = calculateRelevance(searchTerm, product);
            product.aiTags = generateAiTags(product);
            return product;
        });

        // Sort by relevance
        enriched.sort((a, b) => b.relevanceScore - a.relevanceScore);

        res.status(200).json({
            success: true,
            count: enriched.length,
            products: enriched,
            searchTip: enriched.length === 0
                ? 'Try searching with different keywords or scan the barcode directly'
                : `Found ${enriched.length} products matching "${searchTerm}"`
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// @desc    Generate barcode data for a product
// @route   GET /api/barcode/generate/:productId
exports.generateBarcode = async (req, res) => {
    try {
        const product = await Product.findById(req.params.productId);

        if (!product) {
            return res.status(404).json({ success: false, error: 'Product not found' });
        }

        // Return barcode data that the frontend JsBarcode library will render
        res.status(200).json({
            success: true,
            barcode: {
                code: product.barcode,
                format: product.barcode.length === 13 ? 'EAN13' : 'CODE128',
                product: {
                    name: product.name,
                    brand: product.brand,
                    price: product.price,
                    mrp: product.mrp,
                    weight: product.weight,
                    category: product.category
                }
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// @desc    Get all products for barcode generation
// @route   GET /api/barcode/products-list
exports.getProductsList = async (req, res) => {
    try {
        const products = await Product.find({ isActive: true })
            .select('name barcode brand price category weight')
            .sort({ name: 1 });

        res.status(200).json({ success: true, products });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

// ========== HELPER FUNCTIONS ==========

// AI: Frequently Bought Together
async function getFrequentlyBoughtTogether(productId) {
    try {
        const ordersWithProduct = await Order.find({
            'items.product': productId,
            paymentStatus: 'completed'
        }).limit(50);

        const coProducts = {};
        for (const order of ordersWithProduct) {
            for (const item of order.items) {
                const id = item.product?.toString();
                if (id && id !== productId) {
                    coProducts[id] = (coProducts[id] || 0) + 1;
                }
            }
        }

        const topIds = Object.entries(coProducts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 4)
            .map(entry => entry[0]);

        if (topIds.length > 0) {
            return await Product.find({ _id: { $in: topIds }, isActive: true });
        }

        // Fallback: return products from same category
        const product = await Product.findById(productId);
        if (product) {
            return await Product.find({
                _id: { $ne: productId },
                category: product.category,
                isActive: true,
                stock: { $gt: 0 }
            }).sort({ salesCount: -1 }).limit(4);
        }

        return [];
    } catch (err) {
        return [];
    }
}

// AI: Generate price insight
function generatePriceInsight(product) {
    const discount = product.discount || (product.mrp > product.price ? Math.round((1 - product.price / product.mrp) * 100) : 0);
    const savings = product.mrp - product.price;

    if (discount >= 20) {
        return { type: 'great_deal', message: `🔥 Great Deal! You save ₹${savings} (${discount}% off)`, color: '#10b981' };
    } else if (discount >= 10) {
        return { type: 'good_price', message: `✨ Good Price! ₹${savings} savings`, color: '#6366f1' };
    } else if (product.salesCount > 100) {
        return { type: 'popular', message: `🏆 Bestseller — ${product.salesCount}+ sold`, color: '#f59e0b' };
    } else {
        return { type: 'fair', message: '✅ Fair Market Price', color: '#64748b' };
    }
}

// AI: Generate AI Tags
function generateAiTags(product) {
    const tags = [];
    if (product.salesCount > 150) tags.push('🔥 Bestseller');
    if (product.salesCount > 50) tags.push('⭐ Popular');
    if (product.discount >= 15) tags.push('💰 Great Savings');
    if (product.stock <= 10) tags.push('⚠️ Low Stock');
    if (product.stock > 100) tags.push('✅ Well Stocked');
    if (['Groceries', 'Dairy', 'Fruits & Vegetables'].includes(product.category)) tags.push('🥬 Essential');
    if (['Electronics'].includes(product.category)) tags.push('⚡ Electronics');
    return tags.slice(0, 3); // Max 3 tags
}

// AI: Calculate search relevance score
function calculateRelevance(query, product) {
    const q = query.toLowerCase();
    let score = 0;

    if (product.name.toLowerCase().includes(q)) score += 50;
    if (product.brand.toLowerCase().includes(q)) score += 30;
    if (product.category.toLowerCase().includes(q)) score += 20;
    if (product.barcode === q) score += 100;

    // Boost popular products
    score += Math.min(product.salesCount / 10, 20);

    // Boost discounted items
    score += (product.discount || 0) / 5;

    return Math.round(score);
}

// Helper: Fetch from external API
function fetchExternalProduct(url) {
    return new Promise((resolve, reject) => {
        const client = url.startsWith('https') ? https : http;
        const request = client.get(url, { timeout: 5000 }, (response) => {
            let data = '';
            response.on('data', chunk => { data += chunk; });
            response.on('end', () => {
                try {
                    resolve(JSON.parse(data));
                } catch (e) {
                    reject(new Error('Invalid API response'));
                }
            });
        });
        request.on('error', reject);
        request.on('timeout', () => {
            request.destroy();
            reject(new Error('API request timed out'));
        });
    });
}

// Helper: Map external categories to internal ones
function mapCategory(tags) {
    if (!tags || tags.length === 0) return 'Other';
    const tagStr = tags.join(' ').toLowerCase();
    if (tagStr.includes('beverage') || tagStr.includes('drink')) return 'Beverages';
    if (tagStr.includes('dairy') || tagStr.includes('milk')) return 'Dairy';
    if (tagStr.includes('snack')) return 'Snacks';
    if (tagStr.includes('personal') || tagStr.includes('care')) return 'Personal Care';
    if (tagStr.includes('frozen')) return 'Frozen';
    if (tagStr.includes('bakery') || tagStr.includes('bread')) return 'Bakery';
    if (tagStr.includes('fruit') || tagStr.includes('vegetable')) return 'Fruits & Vegetables';
    return 'Groceries';
}

// Helper: Generate a reasonable price for external products
function generatePrice() {
    const prices = [29, 49, 59, 79, 99, 129, 149, 199, 249, 299, 399, 499];
    return prices[Math.floor(Math.random() * prices.length)];
}
