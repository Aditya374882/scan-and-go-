// ============================================
// Features Module - Wishlist, Reviews, Search, Charts
// ============================================

// =============== WISHLIST ===============

let userWishlist = new Set();

// Load user's wishlist IDs
async function loadWishlistIds() {
    if (!APP.token) return;
    try {
        const data = await api('/wishlist');
        userWishlist = new Set(data.wishlist.map(w => w.product._id));
    } catch (err) { /* silent */ }
}

// Toggle wishlist
async function toggleWishlist(productId, btn) {
    if (!APP.token) {
        showToast('Please login to use wishlist', 'error');
        navigateTo('login');
        return;
    }

    try {
        const data = await api('/wishlist/toggle', {
            method: 'POST',
            body: JSON.stringify({ productId })
        });

        if (data.action === 'added') {
            userWishlist.add(productId);
            if (btn) {
                btn.classList.add('wishlisted');
                btn.innerHTML = '<span class="material-symbols-outlined">favorite</span>';
            }
        } else {
            userWishlist.delete(productId);
            if (btn) {
                btn.classList.remove('wishlisted');
                btn.innerHTML = '<span class="material-symbols-outlined">favorite_border</span>';
            }
        }

        showToast(data.message, 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// Load wishlist page
async function loadWishlist() {
    if (!APP.token) return;
    const container = document.getElementById('wishlistGrid');
    if (!container) return;

    try {
        const data = await api('/wishlist');

        if (!data.wishlist || data.wishlist.length === 0) {
            container.innerHTML = `
                <div class="empty-state" style="grid-column: 1/-1;">
                    <span class="material-symbols-outlined" style="font-size:80px;color:var(--text-tertiary)">favorite_border</span>
                    <h3>Your wishlist is empty</h3>
                    <p>Browse products and tap ❤️ to save them here</p>
                    <button class="btn btn-primary" onclick="navigateTo('products')">Browse Products</button>
                </div>
            `;
            return;
        }

        container.innerHTML = data.wishlist.map(item => {
            const p = item.product;
            return createProductCard(p);
        }).join('');
    } catch (err) {
        container.innerHTML = '<p>Failed to load wishlist</p>';
    }
}

// =============== REVIEWS ===============

// Load and show reviews for a product
async function loadProductReviews(productId) {
    const container = document.getElementById('productReviewsSection');
    if (!container) return;

    container.style.display = 'block';
    container.innerHTML = '<div class="search-loading"><span class="spinner"></span> Loading reviews...</div>';

    try {
        const data = await api(`/reviews/${productId}`);
        const { reviews, stats } = data;

        let starsHtml = '';
        for (let i = 1; i <= 5; i++) {
            starsHtml += `<span class="material-symbols-outlined star-icon ${i <= Math.round(stats.avgRating) ? 'filled' : ''}" style="font-size:20px">star</span>`;
        }

        let distHtml = '';
        for (let i = 5; i >= 1; i--) {
            const pct = stats.totalRatings > 0 ? (stats.distribution[i] / stats.totalRatings * 100) : 0;
            distHtml += `
                <div class="rating-bar-row">
                    <span class="rating-bar-label">${i}★</span>
                    <div class="rating-bar"><div class="rating-bar-fill" style="width:${pct}%"></div></div>
                    <span class="rating-bar-count">${stats.distribution[i]}</span>
                </div>
            `;
        }

        const reviewsHtml = reviews.map(r => `
            <div class="review-card">
                <div class="review-header">
                    <div class="review-user">
                        <span class="material-symbols-outlined" style="font-size:24px;color:var(--primary)">account_circle</span>
                        <span class="review-user-name">${r.user?.name || 'Anonymous'}</span>
                    </div>
                    <div class="review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>
                </div>
                ${r.title ? `<div class="review-title">${r.title}</div>` : ''}
                ${r.comment ? `<div class="review-comment">${r.comment}</div>` : ''}
                <div class="review-date">${new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
            </div>
        `).join('');

        container.innerHTML = `
            <h3><span class="material-symbols-outlined">rate_review</span> Reviews & Ratings</h3>
            <div class="reviews-summary">
                <div class="reviews-avg">
                    <span class="avg-number">${stats.avgRating}</span>
                    <div class="avg-stars">${starsHtml}</div>
                    <span class="avg-count">${stats.totalRatings} review${stats.totalRatings !== 1 ? 's' : ''}</span>
                </div>
                <div class="reviews-distribution">${distHtml}</div>
            </div>
            ${APP.token ? `
                <div class="review-form" id="reviewForm">
                    <h4>Write a Review</h4>
                    <div class="star-rating-input" id="starRatingInput">
                        ${[1, 2, 3, 4, 5].map(i => `<span class="material-symbols-outlined star-input" data-rating="${i}" onclick="setRating(${i})" onmouseover="hoverRating(${i})" onmouseout="resetRatingHover()">star</span>`).join('')}
                    </div>
                    <input type="text" id="reviewTitle" placeholder="Review title (optional)" style="margin-bottom:8px">
                    <textarea id="reviewComment" placeholder="Share your experience..." rows="3" style="width:100%;padding:12px;border-radius:var(--radius);border:2px solid var(--border);background:var(--bg-primary);color:var(--text-primary);font-family:inherit;resize:vertical;"></textarea>
                    <button class="btn btn-primary btn-sm" onclick="submitReview('${productId}')" style="margin-top:8px">
                        <span class="material-symbols-outlined">send</span> Submit Review
                    </button>
                </div>
            ` : '<p style="color:var(--text-secondary);font-size:13px;margin-top:12px;">Login to write a review</p>'}
            <div class="reviews-list">${reviewsHtml || '<p class="empty-history">No reviews yet. Be the first!</p>'}</div>
        `;
    } catch (err) {
        container.innerHTML = '';
    }
}

let selectedRating = 0;

function setRating(rating) {
    selectedRating = rating;
    document.querySelectorAll('.star-input').forEach((star, i) => {
        star.classList.toggle('filled', i < rating);
    });
}

function hoverRating(rating) {
    document.querySelectorAll('.star-input').forEach((star, i) => {
        star.style.color = i < rating ? '#FDCB6E' : 'var(--text-tertiary)';
    });
}

function resetRatingHover() {
    document.querySelectorAll('.star-input').forEach((star, i) => {
        star.style.color = i < selectedRating ? '#FDCB6E' : 'var(--text-tertiary)';
    });
}

async function submitReview(productId) {
    if (selectedRating === 0) {
        showToast('Please select a rating', 'error');
        return;
    }

    try {
        const data = await api(`/reviews/${productId}`, {
            method: 'POST',
            body: JSON.stringify({
                rating: selectedRating,
                title: document.getElementById('reviewTitle')?.value || '',
                comment: document.getElementById('reviewComment')?.value || ''
            })
        });

        showToast(data.message, 'success');
        selectedRating = 0;
        loadProductReviews(productId);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// =============== LIVE SEARCH AUTOCOMPLETE ===============

let searchTimeout = null;
let searchResultsVisible = false;

function initLiveSearch() {
    const searchInput = document.getElementById('productSearch');
    if (!searchInput) return;

    // Create suggestions container
    let suggestBox = document.getElementById('liveSearchSuggestions');
    if (!suggestBox) {
        suggestBox = document.createElement('div');
        suggestBox.id = 'liveSearchSuggestions';
        suggestBox.className = 'search-suggestions';
        searchInput.parentElement.appendChild(suggestBox);
    }

    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        if (searchTimeout) clearTimeout(searchTimeout);

        if (query.length < 2) {
            suggestBox.style.display = 'none';
            return;
        }

        searchTimeout = setTimeout(async () => {
            try {
                const data = await api(`/products?search=${encodeURIComponent(query)}&limit=5`);
                if (data.products && data.products.length > 0) {
                    suggestBox.innerHTML = data.products.map(p => `
                        <div class="suggest-item" onclick="selectSearchSuggestion('${p.name}')">
                            <div class="ssi-left">
                                <span class="material-symbols-outlined">inventory_2</span>
                            </div>
                            <div class="suggest-info">
                                <span class="suggest-name">${highlightMatch(p.name, query)}</span>
                                <span class="suggest-meta">${p.brand || ''} · ${p.category}</span>
                            </div>
                            <div style="text-align:right">
                                <span style="font-weight:700;color:var(--success)">₹${p.price}</span>
                            </div>
                        </div>
                    `).join('');
                    suggestBox.style.display = 'block';
                    searchResultsVisible = true;
                } else {
                    suggestBox.style.display = 'none';
                }
            } catch (err) {
                suggestBox.style.display = 'none';
            }
        }, 300);
    });

    // Close on outside click
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.search-bar')) {
            suggestBox.style.display = 'none';
        }
    });

    // Close on escape
    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            suggestBox.style.display = 'none';
        }
    });
}

function highlightMatch(text, query) {
    const regex = new RegExp(`(${query})`, 'gi');
    return text.replace(regex, '<strong style="color:var(--primary)">$1</strong>');
}

function selectSearchSuggestion(name) {
    const searchInput = document.getElementById('productSearch');
    if (searchInput) {
        searchInput.value = name;
        searchProducts();
    }
    const suggestBox = document.getElementById('liveSearchSuggestions');
    if (suggestBox) suggestBox.style.display = 'none';
}

// =============== ORDER HISTORY CHART ===============

async function loadOrderHistoryChart() {
    if (!APP.token) return;

    const container = document.getElementById('orderHistoryChart');
    if (!container) return;

    try {
        const data = await api('/orders');
        if (!data.orders || data.orders.length === 0) {
            container.style.display = 'none';
            return;
        }

        container.style.display = 'block';

        // Group orders by month
        const monthlySpending = {};
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

        data.orders.forEach(order => {
            if (order.paymentStatus === 'completed') {
                const date = new Date(order.createdAt);
                const key = `${monthNames[date.getMonth()]} ${date.getFullYear()}`;
                monthlySpending[key] = (monthlySpending[key] || 0) + order.total;
            }
        });

        const labels = Object.keys(monthlySpending).slice(-6);
        const values = labels.map(l => monthlySpending[l]);

        // Calculate stats
        const totalSpent = data.orders.filter(o => o.paymentStatus === 'completed').reduce((s, o) => s + o.total, 0);
        const totalOrders = data.orders.filter(o => o.paymentStatus === 'completed').length;
        const avgOrder = totalOrders > 0 ? (totalSpent / totalOrders).toFixed(0) : 0;

        container.innerHTML = `
            <h3><span class="material-symbols-outlined">bar_chart</span> Spending Overview</h3>
            <div class="chart-stats-row">
                <div class="chart-stat">
                    <span class="chart-stat-value">₹${totalSpent.toFixed(0)}</span>
                    <span class="chart-stat-label">Total Spent</span>
                </div>
                <div class="chart-stat">
                    <span class="chart-stat-value">${totalOrders}</span>
                    <span class="chart-stat-label">Orders</span>
                </div>
                <div class="chart-stat">
                    <span class="chart-stat-value">₹${avgOrder}</span>
                    <span class="chart-stat-label">Avg. Order</span>
                </div>
            </div>
            <div class="simple-chart">
                ${labels.map((label, i) => {
            const maxVal = Math.max(...values);
            const height = maxVal > 0 ? (values[i] / maxVal * 100) : 0;
            return `
                        <div class="chart-bar-group">
                            <div class="chart-bar-value">₹${values[i].toFixed(0)}</div>
                            <div class="chart-bar" style="height:${Math.max(height, 8)}%"></div>
                            <div class="chart-bar-label">${label.split(' ')[0]}</div>
                        </div>
                    `;
        }).join('')}
            </div>
        `;
    } catch (err) {
        // Silent fail
    }
}

// =============== INIT FEATURES ===============

// Wait for DOM and init features
const _origInitApp = typeof initApp === 'function' ? initApp : null;

document.addEventListener('DOMContentLoaded', () => {
    // Init live search after a short delay
    setTimeout(() => {
        initLiveSearch();
        loadWishlistIds();
    }, 1500);
});
