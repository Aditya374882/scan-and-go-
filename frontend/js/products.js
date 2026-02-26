// ============================================
// Products Module - Browse, Search, Filter
// ============================================

let productsState = { page: 1, totalPages: 1 };

// ---- Load Products ----
async function loadProducts(page = 1) {
    const grid = document.getElementById('productsGrid');

    // Show loading skeletons
    grid.innerHTML = Array(8).fill('<div class="skeleton skeleton-card"></div>').join('');

    try {
        const search = document.getElementById('productSearch')?.value || '';
        const category = document.getElementById('categoryFilter')?.value || '';
        const sort = document.getElementById('sortFilter')?.value || '';

        const params = new URLSearchParams({ page, limit: 20 });
        if (search) params.append('search', search);
        if (category) params.append('category', category);
        if (sort) params.append('sort', sort);

        const data = await api(`/products?${params.toString()}`);

        if (data.products && data.products.length > 0) {
            grid.innerHTML = data.products.map(p => createProductCard(p)).join('');
            productsState.page = data.currentPage;
            productsState.totalPages = data.totalPages;
            renderPagination();
        } else {
            grid.innerHTML = `
        <div class="no-items" style="grid-column:1/-1">
          <span class="material-symbols-outlined">search_off</span>
          <h3>No products found</h3>
          <p>Try a different search or filter</p>
        </div>
      `;
        }
    } catch (err) {
        grid.innerHTML = `<div class="no-items" style="grid-column:1/-1"><p>Failed to load products</p></div>`;
    }
}

// ---- Search with debounce ----
let searchTimeout;
function searchProducts() {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => loadProducts(1), 400);
}

// ---- Filter ----
function filterProducts() {
    loadProducts(1);
}

// ---- Pagination ----
function renderPagination() {
    const container = document.getElementById('pagination');
    if (productsState.totalPages <= 1) {
        container.innerHTML = '';
        return;
    }

    let html = '';
    for (let i = 1; i <= productsState.totalPages; i++) {
        html += `<button class="page-btn ${i === productsState.page ? 'active' : ''}" onclick="loadProducts(${i})">${i}</button>`;
    }
    container.innerHTML = html;
}
