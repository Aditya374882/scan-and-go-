// ============================================
// Scan & Go - Main Application Logic
// ============================================

// ---- Global State ----
const APP = {
    user: null,
    token: localStorage.getItem('sg_token'),
    currentPage: 'home',
    cart: null
};

// ---- API Helper ----
async function api(endpoint, options = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (APP.token) headers['Authorization'] = `Bearer ${APP.token}`;

    try {
        const res = await fetch(`/api${endpoint}`, {
            ...options,
            headers: { ...headers, ...options.headers }
        });
        const data = await res.json();

        if (!res.ok) {
            throw new Error(data.error || 'Something went wrong');
        }
        return data;
    } catch (err) {
        if (err.message.includes('Not authorized')) {
            logout();
        }
        throw err;
    }
}

// ---- Navigation ----
function navigateTo(page) {
    // Hide all pages
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

    // Show target page
    const target = document.getElementById(`page-${page}`);
    if (target) {
        target.classList.add('active');
        APP.currentPage = page;
    }

    // Update nav links
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    const activeLink = document.querySelector(`.nav-link[data-page="${page}"]`);
    if (activeLink) activeLink.classList.add('active');

    // Close mobile menu
    document.getElementById('navLinks')?.classList.remove('show');

    // Close user dropdown
    document.getElementById('userDropdown')?.classList.remove('show');

    // Page-specific loads
    switch (page) {
        case 'products': loadProducts(); break;
        case 'cart': loadCart(); break;
        case 'orders': loadOrders(); break;
        case 'profile': loadProfile(); loadShoppingInsights(); if (typeof loadOrderHistoryChart === 'function') loadOrderHistoryChart(); break;
        case 'home': loadRecommendations(); if (typeof loadTrendingProducts === 'function') loadTrendingProducts(); break;
        case 'barcode-gen': loadBarcodeProducts(); break;
        case 'checkout': if (typeof toggleDeliveryMode === 'function') toggleDeliveryMode('pickup'); break;
        case 'wishlist': if (typeof loadWishlist === 'function') loadWishlist(); break;
    }

    // Auth check for protected pages
    const protectedPages = ['cart', 'checkout', 'orders', 'profile'];
    if (protectedPages.includes(page) && !APP.token) {
        showToast('Please login to continue', 'error');
        navigateTo('login');
        return;
    }

    window.scrollTo(0, 0);
}

// ---- Theme Toggle ----
function toggleTheme() {
    const html = document.documentElement;
    const current = html.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    localStorage.setItem('sg_theme', next);

    const icon = document.getElementById('themeIcon');
    icon.textContent = next === 'dark' ? 'light_mode' : 'dark_mode';
}

// ---- Toast Notifications ----
function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icons = { success: 'check_circle', error: 'error', info: 'info' };
    toast.innerHTML = `<span class="material-symbols-outlined">${icons[type] || 'info'}</span> ${message}`;

    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

// ---- User Menu ----
function toggleUserDropdown() {
    document.getElementById('userDropdown').classList.toggle('show');
}

function toggleMobileMenu() {
    document.getElementById('navLinks').classList.toggle('show');
}

// ---- Update UI based on auth state ----
function updateAuthUI() {
    const userMenu = document.getElementById('userMenu');
    const authButtons = document.getElementById('authButtons');

    if (APP.user) {
        userMenu.style.display = 'block';
        authButtons.style.display = 'none';
        document.getElementById('userName').textContent = APP.user.name.split(' ')[0];
    } else {
        userMenu.style.display = 'none';
        authButtons.style.display = 'flex';
    }
}

// ---- Load Recommendations ----
async function loadRecommendations() {
    if (!APP.token) return;

    try {
        const data = await api('/recommend');
        const section = document.getElementById('recommendationsSection');
        const container = document.getElementById('recommendedProducts');

        if (data.recommendations && data.recommendations.length > 0) {
            section.style.display = 'block';
            container.innerHTML = data.recommendations.map(p => createProductCard(p, true)).join('');
        }
    } catch (err) {
        // Silent fail - recommendations are optional
    }
}

// ---- Create Product Card HTML ----
function createProductCard(product, showReason = false) {
    const discount = product.discount || (product.mrp > product.price ? Math.round((1 - product.price / product.mrp) * 100) : 0);
    const isWishlisted = typeof userWishlist !== 'undefined' && userWishlist.has(product._id);
    return `
    <div class="product-card">
      ${discount > 0 ? `<div class="product-card-badge">${discount}% OFF</div>` : ''}
      <button class="wishlist-btn ${isWishlisted ? 'wishlisted' : ''}" onclick="event.stopPropagation(); toggleWishlist('${product._id}', this)" title="Wishlist">
        <span class="material-symbols-outlined">${isWishlisted ? 'favorite' : 'favorite_border'}</span>
      </button>
      <div class="product-card-img">
        ${product.image && !product.image.includes('default')
            ? `<img src="${product.image}" alt="${product.name}" onerror="this.parentElement.innerHTML='<span class=\\'material-symbols-outlined\\'>inventory_2</span>'">`
            : `<span class="material-symbols-outlined">inventory_2</span>`}
      </div>
      <div class="product-card-body">
        <div class="product-card-category">${product.category || ''}</div>
        <div class="product-card-name">${product.name}</div>
        <div class="product-card-brand">${product.brand || ''} ${product.weight ? '· ' + product.weight : ''}</div>
        ${showReason && product.recommendationReason ? `<div class="tag">${product.recommendationReason}</div>` : ''}
        <div class="product-card-footer">
          <div>
            <span class="product-card-price">₹${product.price}</span>
            ${product.mrp > product.price ? `<span class="product-card-mrp">₹${product.mrp}</span>` : ''}
          </div>
          <button class="add-cart-btn" onclick="addToCart('${product._id}')" title="Add to Cart">
            <span class="material-symbols-outlined">add_shopping_cart</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

// ---- Initialize App ----
async function initApp() {
    // Load saved theme
    const savedTheme = localStorage.getItem('sg_theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    document.getElementById('themeIcon').textContent = savedTheme === 'dark' ? 'light_mode' : 'dark_mode';

    // Try to restore session
    if (APP.token) {
        try {
            const data = await api('/auth/profile');
            APP.user = data.user;
            updateAuthUI();
            loadCartBadge();
            loadRecommendations();
        } catch (err) {
            // Token expired or invalid
            localStorage.removeItem('sg_token');
            APP.token = null;
        }
    }

    // Remove loading screen
    setTimeout(() => {
        document.getElementById('loadingScreen').classList.add('hidden');
    }, 1200);

    // Load categories for filter
    loadCategories();

    // Close dropdown on outside click
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.user-menu')) {
            document.getElementById('userDropdown')?.classList.remove('show');
        }
    });
}

// ---- Load categories ----
async function loadCategories() {
    try {
        const data = await api('/products/categories/list');
        const select = document.getElementById('categoryFilter');
        if (select && data.categories) {
            data.categories.forEach(cat => {
                const opt = document.createElement('option');
                opt.value = cat;
                opt.textContent = cat;
                select.appendChild(opt);
            });
        }
    } catch (err) { /* silent */ }
}

// ---- Cart badge ----
async function loadCartBadge() {
    if (!APP.token) return;
    try {
        const data = await api('/cart');
        const count = data.cart?.items?.length || 0;
        document.getElementById('cartBadge').textContent = count;
    } catch (err) { /* silent */ }
}

// Start the app
document.addEventListener('DOMContentLoaded', initApp);
