// ===== BOOKS PAGE JAVASCRIPT =====

/**
 * Books page functionality
 */

let booksData = [];
let currentFilters = {};
let currentPage = 1;
let totalPages = 1;
let isLoading = false;
let currentView = 'grid'; // grid or list

/**
 * Initialize books page
 */
function initializeBooksPage() {
  initializeFilters();
  initializeToolbar();
  initializePagination();
  loadInitialData();
  
  console.log('Books page initialized');
}

/**
 * Load initial data from URL parameters
 */
function loadInitialData() {
  // Get URL parameters
  const urlParams = new URLSearchParams(window.location.search);
  
  // Set initial filters from URL
  currentFilters = {
    search: urlParams.get('search') || '',
    category: urlParams.get('category') || '',
    bookType: urlParams.get('bookType') || '',
    minPrice: urlParams.get('minPrice') || '',
    maxPrice: urlParams.get('maxPrice') || '',
    inStock: urlParams.get('inStock') === 'true',
    featured: urlParams.get('featured') === 'true',
    sortBy: urlParams.get('sortBy') || 'createdAt',
    sortOrder: urlParams.get('sortOrder') || 'desc'
  };
  
  currentPage = parseInt(urlParams.get('page')) || 1;
  
  // Apply filters to UI
  applyFiltersToUI();
  
  // Load books
  loadBooks();
}

/**
 * Initialize filters
 */
function initializeFilters() {
  // Load categories for filter
  loadCategoriesFilter();
  
  // Price range inputs
  const minPriceInput = document.getElementById('minPrice');
  const maxPriceInput = document.getElementById('maxPrice');
  
  if (minPriceInput && maxPriceInput) {
    minPriceInput.addEventListener('change', handlePriceFilter);
    maxPriceInput.addEventListener('change', handlePriceFilter);
  }
  
  // Filter checkboxes
  const filterInputs = document.querySelectorAll('.filter-option input');
  filterInputs.forEach(input => {
    input.addEventListener('change', handleFilterChange);
  });
  
  // Clear filters button
  const clearFiltersBtn = document.getElementById('clearFilters');
  if (clearFiltersBtn) {
    clearFiltersBtn.addEventListener('click', clearAllFilters);
  }
  
  // Mobile filters
  const mobileFiltersBtn = document.getElementById('mobileFiltersBtn');
  const mobileFiltersModal = document.getElementById('mobileFiltersModal');
  const mobileFiltersClose = document.getElementById('mobileFiltersClose');
  
  if (mobileFiltersBtn && mobileFiltersModal) {
    mobileFiltersBtn.addEventListener('click', () => {
      mobileFiltersModal.classList.add('show');
    });
  }
  
  if (mobileFiltersClose && mobileFiltersModal) {
    mobileFiltersClose.addEventListener('click', () => {
      mobileFiltersModal.classList.remove('show');
    });
  }
}

/**
 * Initialize toolbar
 */
function initializeToolbar() {
  // Sort dropdown
  const sortSelect = document.getElementById('sortSelect');
  if (sortSelect) {
    sortSelect.addEventListener('change', handleSortChange);
  }
  
  // View toggle buttons
  const gridViewBtn = document.getElementById('gridViewBtn');
  const listViewBtn = document.getElementById('listViewBtn');
  
  if (gridViewBtn && listViewBtn) {
    gridViewBtn.addEventListener('click', () => setView('grid'));
    listViewBtn.addEventListener('click', () => setView('list'));
  }
}

/**
 * Initialize pagination
 */
function initializePagination() {
  // Pagination will be handled dynamically in renderPagination()
}

/**
 * Load categories for filter
 */
async function loadCategoriesFilter() {
  try {
    const response = await apiRequest('/books/categories/list');
    const categories = response.data;
    
    const categoryFilter = document.getElementById('categoryFilter');
    if (categoryFilter && categories.length > 0) {
      const categoryHTML = categories.map(category => `
        <div class="filter-option">
          <input type="checkbox" id="category-${category.name}" 
                 name="category" value="${category.name}">
          <label for="category-${category.name}">${category.name}</label>
          <span class="filter-count">${category.count}</span>
        </div>
      `).join('');
      
      categoryFilter.innerHTML = categoryHTML;
      
      // Re-attach event listeners
      const newInputs = categoryFilter.querySelectorAll('input');
      newInputs.forEach(input => {
        input.addEventListener('change', handleFilterChange);
      });
    }
  } catch (error) {
    console.error('Error loading categories:', error);
  }
}

/**
 * Load books with current filters
 */
async function loadBooks() {
  if (isLoading) return;
  
  isLoading = true;
  showBooksLoading();
  
  try {
    // Build query parameters
    const params = new URLSearchParams();
    
    // Add filters
    Object.keys(currentFilters).forEach(key => {
      if (currentFilters[key] && currentFilters[key] !== '') {
        params.append(key, currentFilters[key]);
      }
    });
    
    // Add pagination
    params.append('page', currentPage);
    params.append('limit', 12);
    
    const response = await apiRequest(`/books?${params.toString()}`);
    booksData = response.data.books;
    totalPages = response.data.totalPages;
    
    // Update URL without page reload
    updateURL();
    
    // Render books
    renderBooks();
    
    // Update results count
    updateResultsCount(response.data.total);
    
    // Render pagination
    renderPagination();
    
    // Update active filters display
    updateActiveFilters();
    
  } catch (error) {
    console.error('Error loading books:', error);
    showBooksError();
  } finally {
    isLoading = false;
    hideBooksLoading();
  }
}

/**
 * Show books loading state
 */
function showBooksLoading() {
  const booksContainer = document.getElementById('booksContainer');
  if (!booksContainer) return;
  
  const loadingHTML = Array.from({ length: 8 }, () => `
    <div class="book-skeleton">
      <div class="book-skeleton-image"></div>
      <div class="book-skeleton-content">
        <div class="skeleton-line"></div>
        <div class="skeleton-line short"></div>
        <div class="skeleton-line medium"></div>
        <div class="skeleton-line short"></div>
      </div>
    </div>
  `).join('');
  
  booksContainer.innerHTML = `<div class="books-loading">${loadingHTML}</div>`;
}

/**
 * Hide books loading state
 */
function hideBooksLoading() {
  // Loading state is replaced by actual content
}

/**
 * Render books
 */
function renderBooks() {
  const booksContainer = document.getElementById('booksContainer');
  if (!booksContainer) return;
  
  if (booksData.length === 0) {
    showEmptyState();
    return;
  }
  
  const booksHTML = booksData.map(book => generateBookCardHTML(book)).join('');
  booksContainer.innerHTML = `<div class="books-grid ${currentView}-view">${booksHTML}</div>`;
  
  // Initialize book card interactions
  initializeBookCardInteractions();
}

/**
 * Generate book card HTML
 */
function generateBookCardHTML(book) {
  const discountedPrice = book.discountedPrice || book.price;
  const hasDiscount = book.discount > 0;
  const isOutOfStock = book.bookType === 'Physical' && book.stock === 0;
  
  return `
    <div class="book-card" data-book-id="${book._id}">
      <div class="book-image">
        <img src="${book.coverImage}" alt="${sanitizeHTML(book.title)}" loading="lazy">
        
        <div class="book-badges">
          ${generateBookBadges(book)}
        </div>
        
        ${isOutOfStock ? '<div class="out-of-stock-overlay">Out of Stock</div>' : ''}
        
        <div class="book-overlay">
          <button class="quick-view-btn" onclick="quickViewBook('${book._id}')" data-tooltip="Quick View">
            <i class="fas fa-eye"></i>
          </button>
          ${!isOutOfStock ? `
            <button class="add-to-cart-btn" 
                    data-book-id="${book._id}"
                    data-book-title="${sanitizeHTML(book.title)}"
                    data-book-author="${sanitizeHTML(book.author)}"
                    data-book-price="${discountedPrice}"
                    data-book-image="${book.coverImage}"
                    data-tooltip="Add to Cart">
              <i class="fas fa-cart-plus"></i>
            </button>
          ` : ''}
        </div>
      </div>

      <div class="book-info">
        <h3 class="book-title">
          <a href="/book/${book._id}">${sanitizeHTML(book.title)}</a>
        </h3>
        <p class="book-author">by ${sanitizeHTML(book.author)}</p>
        
        <div class="book-rating">
          ${generateStarRating(book.averageRating, book.reviewCount)}
        </div>

        <div class="book-price">
          <span class="current-price">${formatCurrency(discountedPrice)}</span>
          ${hasDiscount ? `
            <span class="original-price">${formatCurrency(book.price)}</span>
            <span class="discount-percentage">${book.discount}% OFF</span>
          ` : ''}
        </div>

        <div class="book-meta">
          <span class="book-category">${book.category}</span>
          ${book.bookType === 'eBook' ? '<span class="ebook-badge">eBook</span>' : ''}
        </div>

        ${!isOutOfStock ? `
          <div class="book-actions">
            <button class="add-to-cart-btn btn btn-primary"
                    data-book-id="${book._id}"
                    data-book-title="${sanitizeHTML(book.title)}"
                    data-book-author="${sanitizeHTML(book.author)}"
                    data-book-price="${discountedPrice}"
                    data-book-image="${book.coverImage}">
              <i class="fas fa-cart-plus"></i>
              Add to Cart
            </button>
          </div>
        ` : `
          <div class="book-actions">
            <button class="btn btn-secondary" disabled>
              Out of Stock
            </button>
          </div>
        `}
      </div>
    </div>
  `;
}

/**
 * Initialize book card interactions
 */
function initializeBookCardInteractions() {
  // Book card hover effects
  const bookCards = document.querySelectorAll('.book-card');
  
  bookCards.forEach(card => {
    card.addEventListener('mouseenter', () => {
      card.classList.add('hovered');
    });
    
    card.addEventListener('mouseleave', () => {
      card.classList.remove('hovered');
    });
  });

  // Initialize tooltips for new elements
  if (typeof initializeTooltips === 'function') {
    initializeTooltips();
  }
}

/**
 * Show empty state
 */
function showEmptyState() {
  const booksContainer = document.getElementById('booksContainer');
  if (!booksContainer) return;
  
  const hasFilters = Object.values(currentFilters).some(value => value && value !== '');
  
  booksContainer.innerHTML = `
    <div class="empty-state">
      <i class="fas fa-search"></i>
      <h3>${hasFilters ? 'No books found' : 'No books available'}</h3>
      <p>${hasFilters ? 'Try adjusting your filters or search terms.' : 'Check back soon for new books!'}</p>
      ${hasFilters ? `
        <button class="btn btn-primary" onclick="clearAllFilters()">
          <i class="fas fa-times"></i>
          Clear Filters
        </button>
      ` : `
        <a href="/" class="btn btn-primary">
          <i class="fas fa-home"></i>
          Go to Homepage
        </a>
      `}
    </div>
  `;
}

/**
 * Show books error
 */
function showBooksError() {
  const booksContainer = document.getElementById('booksContainer');
  if (!booksContainer) return;
  
  booksContainer.innerHTML = `
    <div class="error-state">
      <i class="fas fa-exclamation-triangle"></i>
      <h3>Unable to Load Books</h3>
      <p>Please check your connection and try again.</p>
      <button class="btn btn-primary" onclick="loadBooks()">
        <i class="fas fa-redo"></i>
        Retry
      </button>
    </div>
  `;
}

/**
 * Handle filter changes
 */
function handleFilterChange(e) {
  const { name, value, checked, type } = e.target;
  
  if (type === 'checkbox') {
    if (name === 'category') {
      // Handle multiple categories
      const categoryCheckboxes = document.querySelectorAll('input[name="category"]:checked');
      const selectedCategories = Array.from(categoryCheckboxes).map(cb => cb.value);
      currentFilters.category = selectedCategories.join(',');
    } else {
      currentFilters[name] = checked ? value : '';
    }
  } else {
    currentFilters[name] = value;
  }
  
  // Reset to page 1
  currentPage = 1;
  
  // Reload books
  loadBooks();
}

/**
 * Handle price filter
 */
function handlePriceFilter() {
  const minPrice = document.getElementById('minPrice')?.value || '';
  const maxPrice = document.getElementById('maxPrice')?.value || '';
  
  currentFilters.minPrice = minPrice;
  currentFilters.maxPrice = maxPrice;
  
  // Reset to page 1
  currentPage = 1;
  
  // Debounced reload
  clearTimeout(window.priceFilterTimeout);
  window.priceFilterTimeout = setTimeout(() => {
    loadBooks();
  }, 500);
}

/**
 * Handle sort change
 */
function handleSortChange(e) {
  const sortValue = e.target.value;
  const [sortBy, sortOrder] = sortValue.split(':');
  
  currentFilters.sortBy = sortBy;
  currentFilters.sortOrder = sortOrder;
  
  loadBooks();
}

/**
 * Set view (grid or list)
 */
function setView(view) {
  currentView = view;
  
  // Update button states
  const gridBtn = document.getElementById('gridViewBtn');
  const listBtn = document.getElementById('listViewBtn');
  
  if (gridBtn && listBtn) {
    gridBtn.classList.toggle('active', view === 'grid');
    listBtn.classList.toggle('active', view === 'list');
  }
  
  // Update books container
  const booksGrid = document.querySelector('.books-grid');
  if (booksGrid) {
    booksGrid.className = `books-grid ${view}-view`;
  }
  
  // Save preference
  localStorage.setItem('booksView', view);
}

/**
 * Apply filters to UI
 */
function applyFiltersToUI() {
  // Set search input
  const searchInputs = document.querySelectorAll('#searchInput');
  searchInputs.forEach(input => {
    if (input) input.value = currentFilters.search || '';
  });
  
  // Set price inputs
  const minPriceInput = document.getElementById('minPrice');
  const maxPriceInput = document.getElementById('maxPrice');
  
  if (minPriceInput) minPriceInput.value = currentFilters.minPrice || '';
  if (maxPriceInput) maxPriceInput.value = currentFilters.maxPrice || '';
  
  // Set checkboxes
  Object.keys(currentFilters).forEach(key => {
    const value = currentFilters[key];
    if (value && value !== '') {
      if (key === 'category') {
        const categories = value.split(',');
        categories.forEach(category => {
          const checkbox = document.getElementById(`category-${category}`);
          if (checkbox) checkbox.checked = true;
        });
      } else {
        const input = document.querySelector(`input[name="${key}"][value="${value}"]`);
        if (input) input.checked = true;
      }
    }
  });
  
  // Set sort dropdown
  const sortSelect = document.getElementById('sortSelect');
  if (sortSelect) {
    const sortValue = `${currentFilters.sortBy}:${currentFilters.sortOrder}`;
    sortSelect.value = sortValue;
  }
  
  // Set view preference
  const savedView = localStorage.getItem('booksView') || 'grid';
  setView(savedView);
}

/**
 * Update active filters display
 */
function updateActiveFilters() {
  const activeFiltersContainer = document.getElementById('activeFilters');
  if (!activeFiltersContainer) return;
  
  const activeFilters = [];
  
  Object.keys(currentFilters).forEach(key => {
    const value = currentFilters[key];
    if (value && value !== '' && key !== 'sortBy' && key !== 'sortOrder') {
      if (key === 'category' && value.includes(',')) {
        // Multiple categories
        value.split(',').forEach(category => {
          activeFilters.push({
            key: 'category',
            value: category,
            label: category
          });
        });
      } else {
        let label = value;
        if (key === 'minPrice') label = `Min: ${formatCurrency(value)}`;
        if (key === 'maxPrice') label = `Max: ${formatCurrency(value)}`;
        if (key === 'inStock') label = 'In Stock';
        if (key === 'featured') label = 'Featured';
        
        activeFilters.push({ key, value, label });
      }
    }
  });
  
  if (activeFilters.length === 0) {
    activeFiltersContainer.style.display = 'none';
    return;
  }
  
  const filtersHTML = activeFilters.map(filter => `
    <span class="filter-tag">
      ${filter.label}
      <button class="filter-tag-remove" onclick="removeFilter('${filter.key}', '${filter.value}')">
        <i class="fas fa-times"></i>
      </button>
    </span>
  `).join('');
  
  activeFiltersContainer.innerHTML = `
    <div class="filters-list">${filtersHTML}</div>
    <button class="btn btn-sm btn-secondary" onclick="clearAllFilters()">
      Clear All
    </button>
  `;
  
  activeFiltersContainer.style.display = 'block';
}

/**
 * Remove specific filter
 */
function removeFilter(key, value) {
  if (key === 'category') {
    const categories = currentFilters.category.split(',');
    const updatedCategories = categories.filter(cat => cat !== value);
    currentFilters.category = updatedCategories.join(',');
    
    // Uncheck the specific category checkbox
    const checkbox = document.getElementById(`category-${value}`);
    if (checkbox) checkbox.checked = false;
  } else {
    currentFilters[key] = '';
    
    // Uncheck or clear the input
    const input = document.querySelector(`input[name="${key}"]`);
    if (input) {
      if (input.type === 'checkbox') {
        input.checked = false;
      } else {
        input.value = '';
      }
    }
  }
  
  // Reset to page 1
  currentPage = 1;
  
  // Reload books
  loadBooks();
}

/**
 * Clear all filters
 */
function clearAllFilters() {
  // Reset filters
  currentFilters = {
    sortBy: 'createdAt',
    sortOrder: 'desc'
  };
  
  // Reset page
  currentPage = 1;
  
  // Clear all inputs
  const filterInputs = document.querySelectorAll('.filter-option input');
  filterInputs.forEach(input => {
    input.checked = false;
    input.value = '';
  });
  
  // Clear price inputs
  const priceInputs = document.querySelectorAll('#minPrice, #maxPrice');
  priceInputs.forEach(input => {
    if (input) input.value = '';
  });
  
  // Reset sort
  const sortSelect = document.getElementById('sortSelect');
  if (sortSelect) sortSelect.value = 'createdAt:desc';
  
  // Reload books
  loadBooks();
}

/**
 * Update results count
 */
function updateResultsCount(total) {
  const resultsCount = document.getElementById('resultsCount');
  if (resultsCount) {
    const start = (currentPage - 1) * 12 + 1;
    const end = Math.min(currentPage * 12, total);
    
    resultsCount.innerHTML = `
      Showing <strong>${start}-${end}</strong> of <strong>${total}</strong> books
    `;
  }
}

/**
 * Render pagination
 */
function renderPagination() {
  const paginationContainer = document.getElementById('pagination');
  if (!paginationContainer || totalPages <= 1) {
    if (paginationContainer) paginationContainer.style.display = 'none';
    return;
  }
  
  paginationContainer.style.display = 'flex';
  
  let paginationHTML = '';
  
  // Previous button
  paginationHTML += `
    <button class="pagination-btn" 
            onclick="goToPage(${currentPage - 1})"
            ${currentPage <= 1 ? 'disabled' : ''}>
      <i class="fas fa-chevron-left"></i>
    </button>
  `;
  
  // Page numbers
  const maxVisiblePages = 5;
  let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
  let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
  
  if (endPage - startPage + 1 < maxVisiblePages) {
    startPage = Math.max(1, endPage - maxVisiblePages + 1);
  }
  
  // First page
  if (startPage > 1) {
    paginationHTML += `
      <button class="pagination-btn" onclick="goToPage(1)">1</button>
    `;
    if (startPage > 2) {
      paginationHTML += '<span class="pagination-ellipsis">...</span>';
    }
  }
  
  // Visible pages
  for (let i = startPage; i <= endPage; i++) {
    paginationHTML += `
      <button class="pagination-btn ${i === currentPage ? 'active' : ''}" 
              onclick="goToPage(${i})">
        ${i}
      </button>
    `;
  }
  
  // Last page
  if (endPage < totalPages) {
    if (endPage < totalPages - 1) {
      paginationHTML += '<span class="pagination-ellipsis">...</span>';
    }
    paginationHTML += `
      <button class="pagination-btn" onclick="goToPage(${totalPages})">${totalPages}</button>
    `;
  }
  
  // Next button
  paginationHTML += `
    <button class="pagination-btn" 
            onclick="goToPage(${currentPage + 1})"
            ${currentPage >= totalPages ? 'disabled' : ''}>
      <i class="fas fa-chevron-right"></i>
    </button>
  `;
  
  paginationContainer.innerHTML = paginationHTML;
}

/**
 * Go to specific page
 */
function goToPage(page) {
  if (page < 1 || page > totalPages || page === currentPage) return;
  
  currentPage = page;
  loadBooks();
  
  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/**
 * Update URL with current filters and page
 */
function updateURL() {
  const params = new URLSearchParams();
  
  // Add filters
  Object.keys(currentFilters).forEach(key => {
    if (currentFilters[key] && currentFilters[key] !== '') {
      params.append(key, currentFilters[key]);
    }
  });
  
  // Add page if not 1
  if (currentPage > 1) {
    params.append('page', currentPage);
  }
  
  // Update URL
  const newURL = `${window.location.pathname}${params.toString() ? '?' + params.toString() : ''}`;
  window.history.replaceState({}, '', newURL);
}

// Export functions for global use
window.goToPage = goToPage;
window.removeFilter = removeFilter;
window.clearAllFilters = clearAllFilters;
window.handleFilterChange = handleFilterChange;
window.setView = setView;
window.loadBooks = loadBooks;
window.initializeBooksPage = initializeBooksPage;

console.log('Books.js loaded successfully');