// ============================================
// Cart Module - Cart Management
// ============================================

// ---- Load Cart ----
async function loadCart() {
    if (!APP.token) return;

    try {
        const data = await api('/cart');
        APP.cart = data.cart;
        renderCart(data.cart);
    } catch (err) {
        showToast('Failed to load cart', 'error');
    }
}

// ---- Render Cart UI ----
function renderCart(cart) {
    const itemsContainer = document.getElementById('cartItems');
    const summaryContainer = document.getElementById('cartSummary');
    const emptyCart = document.getElementById('emptyCart');

    if (!cart || !cart.items || cart.items.length === 0) {
        itemsContainer.innerHTML = `
      <div class="empty-state">
        <span class="material-symbols-outlined" style="font-size:80px;color:var(--text-tertiary)">remove_shopping_cart</span>
        <h3>Your cart is empty</h3>
        <p>Start scanning products or browse our catalog</p>
        <button class="btn btn-primary" onclick="navigateTo('scan')">
          <span class="material-symbols-outlined">qr_code_scanner</span> Start Shopping
        </button>
      </div>
    `;
        summaryContainer.style.display = 'none';
        return;
    }

    summaryContainer.style.display = 'block';

    // Render items
    itemsContainer.innerHTML = cart.items.map(item => {
        const product = item.product;
        if (!product) return '';
        return `
      <div class="cart-item">
        <div class="cart-item-img">
          ${product.image && !product.image.includes('default')
                ? `<img src="${product.image}" alt="${product.name}" onerror="this.parentElement.innerHTML='<span class=\\'material-symbols-outlined\\'>inventory_2</span>'">`
                : `<span class="material-symbols-outlined">inventory_2</span>`}
        </div>
        <div class="cart-item-info">
          <div class="cart-item-name">${product.name}</div>
          <div class="cart-item-price">${product.brand || ''} · ₹${item.price} each</div>
        </div>
        <div class="qty-controls">
          <button class="qty-btn" onclick="updateQuantity('${product._id}', ${item.quantity - 1})">−</button>
          <span class="qty-value">${item.quantity}</span>
          <button class="qty-btn" onclick="updateQuantity('${product._id}', ${item.quantity + 1})">+</button>
        </div>
        <div class="cart-item-total">₹${(item.price * item.quantity).toFixed(2)}</div>
        <button class="cart-item-remove" onclick="removeFromCart('${product._id}')">
          <span class="material-symbols-outlined">delete</span>
        </button>
      </div>
    `;
    }).join('');

    // Calculate totals
    const subtotal = cart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const tax = Math.round(subtotal * 0.18 * 100) / 100;
    const discount = cart.couponDiscount || 0;
    const total = Math.round((subtotal + tax - discount) * 100) / 100;

    document.getElementById('cartSubtotal').textContent = `₹${subtotal.toFixed(2)}`;
    document.getElementById('cartTax').textContent = `₹${tax.toFixed(2)}`;
    document.getElementById('cartTotal').textContent = `₹${total.toFixed(2)}`;

    const discountRow = document.getElementById('discountRow');
    if (discount > 0) {
        discountRow.style.display = 'flex';
        document.getElementById('cartDiscount').textContent = `-₹${discount.toFixed(2)}`;
    } else {
        discountRow.style.display = 'none';
    }
}

// ---- Add to Cart (from products page) ----
async function addToCart(productId) {
    if (!APP.token) {
        showToast('Please login to add items to cart', 'error');
        navigateTo('login');
        return;
    }

    try {
        const data = await api('/cart/add', {
            method: 'POST',
            body: JSON.stringify({ productId, quantity: 1 })
        });
        showToast('Added to cart!', 'success');
        loadCartBadge();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// ---- Update Quantity ----
async function updateQuantity(productId, quantity) {
    try {
        if (quantity <= 0) {
            await removeFromCart(productId);
            return;
        }

        const data = await api('/cart/update', {
            method: 'PUT',
            body: JSON.stringify({ productId, quantity })
        });
        APP.cart = data.cart;
        renderCart(data.cart);
        loadCartBadge();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// ---- Remove from Cart ----
async function removeFromCart(productId) {
    try {
        const data = await api(`/cart/remove/${productId}`, { method: 'DELETE' });
        APP.cart = data.cart;
        renderCart(data.cart);
        loadCartBadge();
        showToast('Item removed from cart', 'info');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// ---- Apply Coupon ----
async function applyCoupon() {
    const code = document.getElementById('couponCode').value.trim();
    if (!code) {
        showToast('Enter a coupon code', 'error');
        return;
    }

    try {
        const data = await api('/cart/apply-coupon', {
            method: 'POST',
            body: JSON.stringify({ code })
        });
        showToast(data.message, 'success');
        APP.cart = data.cart;
        renderCart(data.cart);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// ---- Proceed to Checkout ----
function proceedToCheckout() {
    if (!APP.cart || !APP.cart.items || APP.cart.items.length === 0) {
        showToast('Your cart is empty', 'error');
        return;
    }

    // Calculate total for checkout page
    const subtotal = APP.cart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const tax = Math.round(subtotal * 0.18 * 100) / 100;
    const discount = APP.cart.couponDiscount || 0;
    const total = Math.round((subtotal + tax - discount) * 100) / 100;

    document.getElementById('checkoutAmount').textContent = `₹${total.toFixed(2)}`;
    navigateTo('checkout');
}
