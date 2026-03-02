// ============================================
// Delivery Module - Home Delivery Feature
// ============================================

// ---- Current delivery state ----
let currentDeliveryMode = 'pickup';

// ---- Toggle Delivery Mode ----
function toggleDeliveryMode(mode) {
    currentDeliveryMode = mode;

    // Update UI toggle
    document.querySelectorAll('.delivery-mode-option').forEach(opt => {
        opt.classList.remove('selected');
        const radio = opt.querySelector('input[type="radio"]');
        if (radio) radio.checked = false;
    });

    const selectedOption = document.querySelector(`input[name="deliveryMode"][value="${mode}"]`);
    if (selectedOption) {
        selectedOption.checked = true;
        selectedOption.closest('.delivery-mode-option').classList.add('selected');
    }

    // Show/hide address form
    const addressForm = document.getElementById('deliveryAddressForm');
    if (mode === 'delivery') {
        addressForm.style.display = 'block';
        loadSavedAddress();
        updateDeliveryCharges();
    } else {
        addressForm.style.display = 'none';
    }

    // Recalculate checkout total
    recalcCheckoutTotal();
}

// ---- Load Saved Address from Profile ----
function loadSavedAddress() {
    if (APP.user) {
        const addr = APP.user.address || {};
        document.getElementById('delName').value = APP.user.name || '';
        document.getElementById('delPhone').value = APP.user.phone || '';
        document.getElementById('delStreet').value = addr.street || '';
        document.getElementById('delCity').value = addr.city || '';
        document.getElementById('delState').value = addr.state || '';
        document.getElementById('delZip').value = addr.zip || '';
    }
}

// ---- Calculate Delivery Charges ----
function calculateDeliveryCharges(subtotal) {
    // Free delivery above ₹500, otherwise ₹40
    if (subtotal >= 500) return 0;
    return 40;
}

// ---- Update Delivery Charges Display ----
function updateDeliveryCharges() {
    if (!APP.cart || !APP.cart.items) return;

    const subtotal = APP.cart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const charges = calculateDeliveryCharges(subtotal);
    const chargesEl = document.getElementById('deliveryChargesAmount');
    const chargesRow = document.getElementById('deliveryChargesRow');

    if (charges === 0) {
        chargesEl.innerHTML = '<span class="free-delivery-badge">FREE ✨</span>';
    } else {
        chargesEl.textContent = `₹${charges.toFixed(2)}`;
    }
}

// ---- Get Delivery Info for Checkout ----
function getDeliveryInfo() {
    if (currentDeliveryMode === 'pickup') {
        return { deliveryMode: 'pickup' };
    }

    return {
        deliveryMode: 'delivery',
        deliveryAddress: {
            name: document.getElementById('delName')?.value || '',
            phone: document.getElementById('delPhone')?.value || '',
            street: document.getElementById('delStreet')?.value || '',
            city: document.getElementById('delCity')?.value || '',
            state: document.getElementById('delState')?.value || '',
            zip: document.getElementById('delZip')?.value || ''
        }
    };
}

// ---- Validate Delivery Address ----
function validateDeliveryAddress() {
    if (currentDeliveryMode === 'pickup') return true;

    const fields = ['delName', 'delPhone', 'delStreet', 'delCity', 'delState', 'delZip'];
    for (const id of fields) {
        const val = document.getElementById(id)?.value?.trim();
        if (!val) {
            showToast('Please fill in all delivery address fields', 'error');
            document.getElementById(id)?.focus();
            return false;
        }
    }
    return true;
}

// ---- Recalculate Checkout Total with Delivery ----
function recalcCheckoutTotal() {
    if (!APP.cart || !APP.cart.items || APP.cart.items.length === 0) return;

    const subtotal = APP.cart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const tax = Math.round(subtotal * 0.18 * 100) / 100;
    const discount = APP.cart.couponDiscount || 0;
    let deliveryCharges = 0;

    if (currentDeliveryMode === 'delivery') {
        deliveryCharges = calculateDeliveryCharges(subtotal);
    }

    const total = Math.round((subtotal + tax - discount + deliveryCharges) * 100) / 100;
    document.getElementById('checkoutAmount').textContent = `₹${total.toFixed(2)}`;
}

// ---- Launch Confetti Effect ----
function launchConfetti() {
    const container = document.createElement('div');
    container.className = 'confetti-container';
    document.body.appendChild(container);

    const colors = ['#6C5CE7', '#00CEC9', '#00B894', '#FF6B6B', '#FDCB6E', '#0984E3', '#E17055', '#A29BFE'];

    for (let i = 0; i < 50; i++) {
        const piece = document.createElement('div');
        piece.className = 'confetti-piece';
        piece.style.left = Math.random() * 100 + '%';
        piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        piece.style.animationDelay = Math.random() * 2 + 's';
        piece.style.animationDuration = (2 + Math.random() * 2) + 's';
        piece.style.width = (6 + Math.random() * 8) + 'px';
        piece.style.height = (6 + Math.random() * 8) + 'px';
        piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
        container.appendChild(piece);
    }

    setTimeout(() => container.remove(), 5000);
}

// ---- Render Delivery Status for Orders Page ----
function renderDeliveryInfo(order) {
    if (!order.deliveryMode || order.deliveryMode === 'pickup') {
        return '<span class="delivery-info-badge pickup"><span class="material-symbols-outlined" style="font-size:14px">store</span> In-Store Pickup</span>';
    }

    let statusHtml = '<span class="delivery-info-badge delivery"><span class="material-symbols-outlined" style="font-size:14px">local_shipping</span> Home Delivery</span>';

    if (order.deliveryAddress) {
        const addr = order.deliveryAddress;
        statusHtml += `
            <div class="order-delivery-info">
                <div class="delivery-label">
                    <span class="material-symbols-outlined" style="font-size:16px">location_on</span> Delivery Address
                </div>
                <div class="delivery-address-text">
                    ${addr.name || ''}<br>
                    ${addr.street || ''}<br>
                    ${addr.city || ''}, ${addr.state || ''} - ${addr.zip || ''}<br>
                    📞 ${addr.phone || ''}
                </div>
                ${order.estimatedDelivery ? `<div class="estimated-delivery"><span class="material-symbols-outlined" style="font-size:14px">schedule</span> Est. Delivery: ${new Date(order.estimatedDelivery).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>` : ''}
            </div>
        `;
    }

    return statusHtml;
}

// ---- Load Trending Products ----
async function loadTrendingProducts() {
    try {
        const data = await api('/products?sort=popular&limit=8');
        const section = document.getElementById('trendingSection');
        const container = document.getElementById('trendingProducts');

        if (data.products && data.products.length > 0) {
            section.style.display = 'block';
            container.innerHTML = data.products.map(p => createProductCard(p)).join('');
        }
    } catch (err) {
        // Silent fail
    }
}
