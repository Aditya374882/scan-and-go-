// ============================================
// Scanner Module - Real Barcode Scanning + AI Features
// ============================================

let currentScannedProduct = null;
let html5QrCode = null;
let scanHistory = [];
let scanAudioCtx = null;

// ---- Switch Scan Tabs ----
function switchScanTab(tab) {
    document.querySelectorAll('.scan-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.scan-tab-content').forEach(c => c.classList.remove('active'));

    if (tab === 'camera') {
        document.querySelector('.scan-tab:nth-child(1)').classList.add('active');
        document.getElementById('cameraScanTab').classList.add('active');
    } else if (tab === 'search') {
        document.querySelector('.scan-tab:nth-child(3)').classList.add('active');
        document.getElementById('smartSearchTab').classList.add('active');
    } else {
        document.querySelector('.scan-tab:nth-child(2)').classList.add('active');
        document.getElementById('manualScanTab').classList.add('active');
    }
}

// ---- Start Real Camera Scanner (html5-qrcode) ----
async function startScanner() {
    const btn = document.getElementById('startScanBtn');

    try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            showToast('Camera not supported. Use manual entry.', 'error');
            switchScanTab('manual');
            return;
        }

        // If scanner already running, stop it
        if (html5QrCode && html5QrCode.isScanning) {
            await stopScanner();
            return;
        }

        btn.innerHTML = '<span class="spinner"></span> Starting camera...';
        btn.disabled = true;

        html5QrCode = new Html5Qrcode("qrScannerRegion");

        const config = {
            fps: 10,
            qrbox: { width: 250, height: 150 },
            aspectRatio: 1.777,
            formatsToSupport: [
                Html5QrcodeSupportedFormats.EAN_13,
                Html5QrcodeSupportedFormats.EAN_8,
                Html5QrcodeSupportedFormats.UPC_A,
                Html5QrcodeSupportedFormats.UPC_E,
                Html5QrcodeSupportedFormats.CODE_128,
                Html5QrcodeSupportedFormats.CODE_39,
                Html5QrcodeSupportedFormats.QR_CODE
            ]
        };

        await html5QrCode.start(
            { facingMode: "environment" },
            config,
            onScanSuccess,
            onScanFailure
        );

        btn.innerHTML = '<span class="material-symbols-outlined">stop</span> Stop Camera';
        btn.disabled = false;
        showToast('📸 Camera active! Point at a barcode to scan', 'info');

    } catch (err) {
        console.error('Camera error:', err);
        showToast('Camera access denied. Please use manual entry.', 'error');
        switchScanTab('manual');
        btn.innerHTML = '<span class="material-symbols-outlined">photo_camera</span> Start Camera';
        btn.disabled = false;
    }
}

// ---- On Barcode Detected ----
async function onScanSuccess(decodedText, decodedResult) {
    // Play beep sound
    playBeep();

    // Stop scanning after successful read
    await stopScanner();

    // Set manual barcode field too
    document.getElementById('manualBarcode').value = decodedText;

    showToast(`✅ Barcode detected: ${decodedText}`, 'success');

    // Vibrate device if supported
    if (navigator.vibrate) navigator.vibrate(200);

    // Lookup the product
    await lookupBarcode(decodedText);
}

function onScanFailure(error) {
    // Silently ignore — no barcode in frame yet
}

// ---- Stop Camera ----
async function stopScanner() {
    try {
        if (html5QrCode && html5QrCode.isScanning) {
            await html5QrCode.stop();
        }
    } catch (e) { /* ignore */ }

    const btn = document.getElementById('startScanBtn');
    btn.innerHTML = '<span class="material-symbols-outlined">photo_camera</span> Start Camera';
    btn.disabled = false;
}

// ---- Play Beep Sound on Scan ----
function playBeep() {
    try {
        if (!scanAudioCtx) scanAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = scanAudioCtx.createOscillator();
        const gainNode = scanAudioCtx.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(scanAudioCtx.destination);
        oscillator.frequency.value = 1200;
        oscillator.type = 'sine';
        gainNode.gain.value = 0.3;
        oscillator.start();
        setTimeout(() => {
            oscillator.frequency.value = 1600;
        }, 100);
        setTimeout(() => oscillator.stop(), 200);
    } catch (e) { /* silent */ }
}

// ---- Voice Feedback ----
function speakProduct(product) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    const msg = new SpeechSynthesisUtterance();
    msg.text = `${product.name}, by ${product.brand}, priced at ${product.price} rupees`;
    msg.lang = 'en-IN';
    msg.rate = 1.0;
    msg.pitch = 1.0;
    window.speechSynthesis.speak(msg);
}

// ---- Manual Barcode Lookup ----
async function lookupBarcode(barcodeOverride) {
    const barcode = barcodeOverride || document.getElementById('manualBarcode').value.trim();

    if (!barcode) {
        showToast('Please enter a barcode number', 'error');
        return;
    }

    const productDiv = document.getElementById('scannedProduct');
    productDiv.style.display = 'none';
    document.getElementById('relatedProductsSection').style.display = 'none';
    document.getElementById('aiInsightsSection').style.display = 'none';

    try {
        showToast('🔍 Looking up product...', 'info');
        const data = await api(`/barcode/lookup/${barcode}`);

        if (data.success && data.product) {
            currentScannedProduct = data.product;
            displayScannedProduct(data.product, data.source);

            // Add to scan history
            addToScanHistory(data.product);

            // Show AI insights
            if (data.priceInsight) {
                showAiInsights(data.priceInsight, data.aiTags || []);
            }

            // Show related products
            if (data.relatedProducts && data.relatedProducts.length > 0) {
                showRelatedProducts(data.relatedProducts);
            }

            // Voice feedback
            speakProduct(data.product);
        }
    } catch (err) {
        showToast(err.message || 'Product not found', 'error');
    }
}

// ---- AI Smart Search ----
async function smartSearch() {
    const query = document.getElementById('smartSearchInput').value.trim();

    if (!query || query.length < 2) {
        showToast('Enter at least 2 characters to search', 'error');
        return;
    }

    const resultsDiv = document.getElementById('smartSearchResults');
    resultsDiv.innerHTML = '<div class="search-loading"><span class="spinner"></span> AI is searching...</div>';

    try {
        const data = await api('/barcode/smart-search', {
            method: 'POST',
            body: JSON.stringify({ query })
        });

        if (data.products && data.products.length > 0) {
            resultsDiv.innerHTML = `
                <p class="search-tip">${data.searchTip}</p>
                <div class="smart-search-grid">
                    ${data.products.map(p => `
                        <div class="smart-search-item" onclick="selectSearchResult('${p._id}', '${p.barcode}')">
                            <div class="ssi-left">
                                <span class="material-symbols-outlined">inventory_2</span>
                            </div>
                            <div class="ssi-info">
                                <div class="ssi-name">${p.name}</div>
                                <div class="ssi-meta">${p.brand} · ${p.category} ${p.weight ? '· ' + p.weight : ''}</div>
                                <div class="ssi-tags">${(p.aiTags || []).map(t => `<span class="ai-tag">${t}</span>`).join('')}</div>
                            </div>
                            <div class="ssi-right">
                                <span class="ssi-price">₹${p.price}</span>
                                ${p.mrp > p.price ? `<span class="ssi-mrp">₹${p.mrp}</span>` : ''}
                                <span class="ssi-relevance">Match: ${p.relevanceScore}%</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
        } else {
            resultsDiv.innerHTML = `
                <div class="search-empty">
                    <span class="material-symbols-outlined">search_off</span>
                    <p>No products found for "${query}"</p>
                    <p class="search-tip">Try scanning the barcode directly</p>
                </div>
            `;
        }
    } catch (err) {
        resultsDiv.innerHTML = '<p class="search-tip" style="color:var(--error)">Search failed. Try again.</p>';
    }
}

// ---- Select Smart Search Result ----
async function selectSearchResult(productId, barcode) {
    document.getElementById('manualBarcode').value = barcode;
    switchScanTab('manual');
    await lookupBarcode(barcode);
}

// ---- Display Scanned Product (with animations) ----
function displayScannedProduct(product, source) {
    const container = document.getElementById('scannedProduct');
    container.style.display = 'block';
    container.classList.add('slide-in');
    setTimeout(() => container.classList.remove('slide-in'), 600);

    document.getElementById('scannedName').textContent = product.name;
    document.getElementById('scannedBrand').textContent = product.brand || 'Unknown Brand';
    document.getElementById('scannedCategory').textContent = product.category || 'Other';
    document.getElementById('scannedPrice').textContent = `₹${product.price}`;
    document.getElementById('scannedMrp').textContent = `₹${product.mrp}`;
    document.getElementById('scannedWeight').textContent = product.weight || '';
    document.getElementById('productSource').textContent = source === 'external_api' ? '🌐 External API' : '💾 Internal DB';
    document.getElementById('scannedBarcode').textContent = `Barcode: ${product.barcode}`;

    const discount = product.discount || (product.mrp > product.price ? Math.round((1 - product.price / product.mrp) * 100) : 0);
    document.getElementById('scannedDiscount').textContent = `${discount}% OFF`;
    document.getElementById('scannedDiscount').style.display = discount > 0 ? 'inline' : 'none';

    const stockEl = document.getElementById('scannedStock');
    if (product.stock > 0) {
        stockEl.textContent = `✓ In Stock (${product.stock} available)`;
        stockEl.style.color = 'var(--success)';
    } else {
        stockEl.textContent = '✗ Out of Stock';
        stockEl.style.color = 'var(--error)';
    }

    // Image
    const img = document.getElementById('scannedImg');
    if (product.image && !product.image.includes('default')) {
        img.src = product.image;
        img.onerror = () => { img.src = '/assets/images/default-product.png'; };
    } else {
        img.src = '/assets/images/default-product.png';
    }

    // Scroll to product
    container.scrollIntoView({ behavior: 'smooth', block: 'center' });
    showToast('✅ Product found!', 'success');
}

// ---- Show AI Insights ----
function showAiInsights(priceInsight, aiTags) {
    const section = document.getElementById('aiInsightsSection');
    section.style.display = 'block';

    document.getElementById('aiPriceInsight').innerHTML = `
        <div class="ai-insight-badge" style="border-color: ${priceInsight.color}">
            <span class="ai-insight-msg" style="color: ${priceInsight.color}">${priceInsight.message}</span>
        </div>
    `;

    const tagsContainer = document.getElementById('aiTagsContainer');
    if (aiTags.length > 0) {
        tagsContainer.innerHTML = aiTags.map(t => `<span class="ai-tag">${t}</span>`).join('');
    } else {
        tagsContainer.innerHTML = '';
    }
}

// ---- Show Related Products (Frequently Bought Together) ----
function showRelatedProducts(products) {
    const section = document.getElementById('relatedProductsSection');
    section.style.display = 'block';

    document.getElementById('relatedProductsGrid').innerHTML = products.map(p => `
        <div class="related-product-card">
            <div class="rpc-icon">
                <span class="material-symbols-outlined">inventory_2</span>
            </div>
            <div class="rpc-name">${p.name}</div>
            <div class="rpc-brand">${p.brand || ''}</div>
            <div class="rpc-price">₹${p.price} ${p.mrp > p.price ? `<span class="rpc-mrp">₹${p.mrp}</span>` : ''}</div>
            <button class="btn btn-sm btn-outline" onclick="addToCart('${p._id}')">
                <span class="material-symbols-outlined" style="font-size:16px">add_shopping_cart</span> Add
            </button>
        </div>
    `).join('');
}

// ---- Scan History ----
function addToScanHistory(product) {
    // Avoid duplicates
    scanHistory = scanHistory.filter(p => p._id !== product._id);
    scanHistory.unshift({
        _id: product._id,
        name: product.name,
        barcode: product.barcode,
        price: product.price,
        brand: product.brand,
        time: new Date().toLocaleTimeString()
    });

    // Keep only last 10
    if (scanHistory.length > 10) scanHistory.pop();

    renderScanHistory();
}

function renderScanHistory() {
    const container = document.getElementById('scanHistoryList');
    if (!container) return;

    if (scanHistory.length === 0) {
        container.innerHTML = '<p class="empty-history">No items scanned yet</p>';
        return;
    }

    container.innerHTML = scanHistory.map(item => `
        <div class="history-item" onclick="lookupBarcode('${item.barcode}')">
            <div class="hi-icon"><span class="material-symbols-outlined">history</span></div>
            <div class="hi-info">
                <div class="hi-name">${item.name}</div>
                <div class="hi-meta">${item.barcode} · ₹${item.price}</div>
            </div>
            <div class="hi-time">${item.time}</div>
        </div>
    `).join('');
}

// ---- Add Scanned Product to Cart ----
async function addScannedToCart() {
    if (!currentScannedProduct) return;

    if (!APP.token) {
        showToast('Please login to add items to cart', 'error');
        navigateTo('login');
        return;
    }

    const btn = document.getElementById('addScannedBtn');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Adding...';

    try {
        await api('/cart/add', {
            method: 'POST',
            body: JSON.stringify({ productId: currentScannedProduct._id, quantity: 1 })
        });
        showToast(`🛒 ${currentScannedProduct.name} added to cart!`, 'success');
        loadCartBadge();

        // Success animation on button
        btn.innerHTML = '<span class="material-symbols-outlined">check</span> Added!';
        btn.classList.add('btn-success');
        setTimeout(() => {
            btn.innerHTML = '<span class="material-symbols-outlined">add_shopping_cart</span> Add to Cart';
            btn.classList.remove('btn-success');
            btn.disabled = false;
        }, 1500);
    } catch (err) {
        showToast(err.message, 'error');
        btn.innerHTML = '<span class="material-symbols-outlined">add_shopping_cart</span> Add to Cart';
        btn.disabled = false;
    }
}
