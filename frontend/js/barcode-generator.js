// ============================================
// Barcode Generator Module
// ============================================

let selectedProductForBarcode = null;

// ---- Load Products for Barcode Generator ----
async function loadBarcodeProducts() {
    const container = document.getElementById('barcodeProductList');
    const searchInput = document.getElementById('barcodeProductSearch');

    try {
        const data = await api('/barcode/products-list');

        if (!data.products || data.products.length === 0) {
            container.innerHTML = '<p class="empty-state">No products found</p>';
            return;
        }

        window._barcodeProducts = data.products;
        renderBarcodeProducts(data.products);

        // Search filter
        searchInput.addEventListener('input', () => {
            const q = searchInput.value.toLowerCase();
            const filtered = data.products.filter(p =>
                p.name.toLowerCase().includes(q) ||
                p.barcode.includes(q) ||
                p.brand.toLowerCase().includes(q) ||
                p.category.toLowerCase().includes(q)
            );
            renderBarcodeProducts(filtered);
        });
    } catch (err) {
        container.innerHTML = '<p class="empty-state" style="color:var(--error)">Failed to load products</p>';
    }
}

function renderBarcodeProducts(products) {
    const container = document.getElementById('barcodeProductList');

    container.innerHTML = products.map(p => `
        <div class="barcode-product-item ${selectedProductForBarcode && selectedProductForBarcode._id === p._id ? 'selected' : ''}" 
             onclick="selectProductForBarcode('${p._id}')">
            <div class="bpi-info">
                <div class="bpi-name">${p.name}</div>
                <div class="bpi-meta">${p.brand} · ${p.category} ${p.weight ? '· ' + p.weight : ''}</div>
            </div>
            <div class="bpi-right">
                <span class="bpi-barcode">${p.barcode}</span>
                <span class="bpi-price">₹${p.price}</span>
            </div>
        </div>
    `).join('');
}

// ---- Select Product ----
async function selectProductForBarcode(productId) {
    try {
        const data = await api(`/barcode/generate/${productId}`);

        if (data.success && data.barcode) {
            selectedProductForBarcode = data.barcode;

            // Show barcode preview section
            document.getElementById('barcodePreviewSection').style.display = 'block';

            // Generate barcode using JsBarcode
            const barcodeEl = document.getElementById('barcodeCanvas');
            const format = data.barcode.format === 'EAN13' ? 'ean13' : 'code128';

            try {
                JsBarcode(barcodeEl, data.barcode.code, {
                    format: format,
                    width: 2,
                    height: 80,
                    displayValue: true,
                    fontSize: 16,
                    font: 'Inter',
                    textMargin: 6,
                    background: '#ffffff',
                    lineColor: '#1a1a2e'
                });
            } catch (e) {
                // Fallback to CODE128 if EAN13 fails
                JsBarcode(barcodeEl, data.barcode.code, {
                    format: 'code128',
                    width: 2,
                    height: 80,
                    displayValue: true,
                    fontSize: 16,
                    font: 'Inter',
                    textMargin: 6,
                    background: '#ffffff',
                    lineColor: '#1a1a2e'
                });
            }

            // Fill product info
            document.getElementById('bcProductName').textContent = data.barcode.product.name;
            document.getElementById('bcProductBrand').textContent = data.barcode.product.brand;
            document.getElementById('bcProductPrice').textContent = `₹${data.barcode.product.price}`;
            document.getElementById('bcProductMrp').textContent = data.barcode.product.mrp > data.barcode.product.price
                ? `MRP: ₹${data.barcode.product.mrp}` : '';
            document.getElementById('bcProductWeight').textContent = data.barcode.product.weight || '';

            // Highlight selected item
            if (window._barcodeProducts) renderBarcodeProducts(window._barcodeProducts);

            // Scroll to preview
            document.getElementById('barcodePreviewSection').scrollIntoView({ behavior: 'smooth', block: 'center' });

            showToast('✅ Barcode generated! Ready to download or print.', 'success');
        }
    } catch (err) {
        showToast('Failed to generate barcode', 'error');
    }
}

// ---- Download Barcode as Image ----
function downloadBarcode() {
    if (!selectedProductForBarcode) return;

    const svg = document.getElementById('barcodeCanvas');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    // Create sticker with product info
    const svgData = new XMLSerializer().serializeToString(svg);
    const img = new Image();
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    img.onload = () => {
        // Sticker dimensions
        const padding = 30;
        const stickerWidth = Math.max(img.width, 300) + padding * 2;
        const stickerHeight = img.height + 130;
        canvas.width = stickerWidth;
        canvas.height = stickerHeight;

        // White background with border
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, stickerWidth, stickerHeight);
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 1, stickerWidth - 2, stickerHeight - 2);

        // Product name
        ctx.fillStyle = '#1a1a2e';
        ctx.font = 'bold 14px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(selectedProductForBarcode.product.name, stickerWidth / 2, 25);

        // Brand
        ctx.font = '11px Inter, sans-serif';
        ctx.fillStyle = '#64748b';
        ctx.fillText(selectedProductForBarcode.product.brand, stickerWidth / 2, 42);

        // Barcode image
        ctx.drawImage(img, (stickerWidth - img.width) / 2, 55);

        // Price
        ctx.font = 'bold 18px Inter, sans-serif';
        ctx.fillStyle = '#6366f1';
        ctx.fillText(`₹${selectedProductForBarcode.product.price}`, stickerWidth / 2, stickerHeight - 20);

        // Weight
        if (selectedProductForBarcode.product.weight) {
            ctx.font = '11px Inter, sans-serif';
            ctx.fillStyle = '#94a3b8';
            ctx.fillText(selectedProductForBarcode.product.weight, stickerWidth / 2, stickerHeight - 5);
        }

        // Download
        const link = document.createElement('a');
        link.download = `barcode-${selectedProductForBarcode.code}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();

        URL.revokeObjectURL(url);
        showToast('📥 Barcode sticker downloaded!', 'success');
    };

    img.src = url;
}

// ---- Print Barcode ----
function printBarcode() {
    if (!selectedProductForBarcode) return;

    const printWindow = window.open('', '_blank');
    const svg = document.getElementById('barcodeCanvas');
    const svgData = new XMLSerializer().serializeToString(svg);

    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Barcode - ${selectedProductForBarcode.product.name}</title>
            <style>
                body { display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; font-family: Inter, sans-serif; }
                .sticker { text-align: center; border: 2px dashed #ccc; padding: 20px 30px; border-radius: 8px; }
                .name { font-size: 16px; font-weight: 700; margin-bottom: 4px; }
                .brand { font-size: 12px; color: #666; margin-bottom: 12px; }
                .price { font-size: 22px; font-weight: 700; color: #6366f1; margin-top: 10px; }
                .weight { font-size: 11px; color: #999; margin-top: 4px; }
                @media print { .sticker { border: 1px solid #000; } }
            </style>
        </head>
        <body>
            <div class="sticker">
                <div class="name">${selectedProductForBarcode.product.name}</div>
                <div class="brand">${selectedProductForBarcode.product.brand}</div>
                ${svgData}
                <div class="price">₹${selectedProductForBarcode.product.price}</div>
                ${selectedProductForBarcode.product.weight ? `<div class="weight">${selectedProductForBarcode.product.weight}</div>` : ''}
            </div>
            <script>window.onload = () => window.print();<\/script>
        </body>
        </html>
    `);
    printWindow.document.close();
}
