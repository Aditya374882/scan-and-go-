// ============================================
// Analytics Module - Smart Search & Shopping Insights
// ============================================

// ---- Smart Search Auto-suggest ----
let suggestTimeout;
let suggestContainer = null;

function initSmartSearch() {
    const searchInput = document.getElementById('productSearch');
    if (!searchInput) return;

    // Create suggestions dropdown
    suggestContainer = document.createElement('div');
    suggestContainer.className = 'search-suggestions';
    suggestContainer.id = 'searchSuggestions';
    searchInput.parentElement.style.position = 'relative';
    searchInput.parentElement.appendChild(suggestContainer);

    searchInput.addEventListener('input', (e) => {
        clearTimeout(suggestTimeout);
        const query = e.target.value.trim();

        if (query.length < 2) {
            suggestContainer.style.display = 'none';
            return;
        }

        suggestTimeout = setTimeout(() => fetchSuggestions(query), 300);
    });

    // Close suggestions on outside click
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.search-bar')) {
            if (suggestContainer) suggestContainer.style.display = 'none';
        }
    });
}

async function fetchSuggestions(query) {
    try {
        const data = await api(`/products?search=${encodeURIComponent(query)}&limit=6`);
        if (data.products && data.products.length > 0) {
            suggestContainer.innerHTML = data.products.map(p => `
                <div class="suggest-item" onclick="selectSuggestion('${p.name.replace(/'/g, "\\'")}', '${p._id}')">
                    <span class="material-symbols-outlined" style="font-size:18px;color:var(--text-tertiary)">inventory_2</span>
                    <div class="suggest-info">
                        <span class="suggest-name">${highlightMatch(p.name, query)}</span>
                        <span class="suggest-meta">${p.category} · ₹${p.price}</span>
                    </div>
                </div>
            `).join('');
            suggestContainer.style.display = 'block';
        } else {
            suggestContainer.innerHTML = '<div class="suggest-item"><span style="color:var(--text-tertiary)">No products found</span></div>';
            suggestContainer.style.display = 'block';
        }
    } catch (err) {
        suggestContainer.style.display = 'none';
    }
}

function highlightMatch(text, query) {
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return text.replace(regex, '<strong style="color:var(--primary)">$1</strong>');
}

function selectSuggestion(name, id) {
    const searchInput = document.getElementById('productSearch');
    searchInput.value = name;
    suggestContainer.style.display = 'none';
    loadProducts(1);
}

// ---- Shopping Insights (Profile Page) ----
async function loadShoppingInsights() {
    const container = document.getElementById('shoppingInsights');
    if (!container || !APP.token) return;

    try {
        const data = await api('/analytics/my-insights');
        const i = data.insights;

        container.innerHTML = `
            <h3 style="margin-bottom:16px;">📊 Shopping Insights</h3>
            <div class="insights-grid">
                <div class="insight-card">
                    <span class="material-symbols-outlined insight-icon" style="color:#6C5CE7">currency_rupee</span>
                    <div class="insight-value">₹${i.totalSpent.toLocaleString('en-IN')}</div>
                    <div class="insight-label">Total Spent</div>
                </div>
                <div class="insight-card">
                    <span class="material-symbols-outlined insight-icon" style="color:#00CEC9">shopping_bag</span>
                    <div class="insight-value">${i.orderCount}</div>
                    <div class="insight-label">Orders Placed</div>
                </div>
                <div class="insight-card">
                    <span class="material-symbols-outlined insight-icon" style="color:#0984E3">avg_pace</span>
                    <div class="insight-value">₹${i.avgOrderValue.toLocaleString('en-IN')}</div>
                    <div class="insight-label">Avg Order Value</div>
                </div>
                <div class="insight-card">
                    <span class="material-symbols-outlined insight-icon" style="color:#00B894">savings</span>
                    <div class="insight-value">₹${i.totalSavings.toLocaleString('en-IN')}</div>
                    <div class="insight-label">Total Savings</div>
                </div>
            </div>
            <div class="insight-details" style="margin-top:16px;">
                <div class="insight-detail-row">
                    <span class="material-symbols-outlined" style="color:var(--primary)">favorite</span>
                    <span>Favorite Category: <strong>${i.favoriteCategory}</strong></span>
                </div>
                <div class="insight-detail-row">
                    <span class="material-symbols-outlined" style="color:var(--primary)">inventory_2</span>
                    <span>Total Items: <strong>${i.totalItems}</strong></span>
                </div>
            </div>
            ${i.categoryBreakdown.length > 0 ? `
                <div style="margin-top:16px;">
                    <h4 style="margin-bottom:8px;">Category Breakdown</h4>
                    ${i.categoryBreakdown.slice(0, 5).map(c => `
                        <div class="category-bar-row">
                            <span class="category-bar-label">${c.category}</span>
                            <div class="progress-bar" style="flex:1">
                                <div class="progress-fill" style="width:${Math.min(100, (c.spent / i.totalSpent * 100))}%"></div>
                            </div>
                            <span class="category-bar-value">₹${c.spent}</span>
                        </div>
                    `).join('')}
                </div>
            ` : ''}
        `;
        container.style.display = 'block';
    } catch (err) {
        // Silent fail — insights are optional
    }
}

// Initialize smart search when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(initSmartSearch, 500);
});
