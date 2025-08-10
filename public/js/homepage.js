// ===== HOMEPAGE JAVASCRIPT =====

/**
 * Homepage specific functionality
 */

let featuredBooksData = [];
let categoriesData = [];

/**
 * Initialize homepage
 */
function initializeHomepage() {
  initializeHeroSection();
  loadFeaturedBooks();
  loadCategories();
  initializeNewsletterForm();
  initializeScrollAnimations();
  
  console.log('Homepage initialized');
}

/**
 * Initialize hero section
 */
function initializeHeroSection() {
  const heroSearchForm = document.getElementById('heroSearchForm');
  const heroSearchInput = document.getElementById('heroSearchInput');

  if (heroSearchForm && heroSearchInput) {
    heroSearchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const query = heroSearchInput.value.trim();
      if (query) {
        window.location.href = `/books?search=${encodeURIComponent(query)}`;
      }
    });
  }

  // Animate hero books
  animateHeroBooks();
}

/**
 * Animate floating books in hero section
 */
function animateHeroBooks() {
  const heroBooks = document.querySelectorAll('.hero-book-item');
  
  heroBooks.forEach((book, index) => {
    // Add random animation delay
    book.style.animationDelay = `${index * 0.5 + Math.random() * 2}s`;
    
    // Add hover effect
    book.addEventListener('mouseenter', () => {
      book.style.transform = 'translateY(-10px) rotate(5deg)';
    });
    
    book.addEventListener('mouseleave', () => {
      book.style.transform = '';
    });
  });
}

/**
 * Load featured books
 */
async function loadFeaturedBooks() {
  const featuredContainer = document.getElementById('featuredBooks');
  const loadingContainer = document.getElementById('featuredBooksLoading');

  if (!featuredContainer) return;

  try {
    showFeaturedBooksLoading();

    const response = await apiRequest('/books/featured/list?limit=8');
    featuredBooksData = response.data;

    if (featuredBooksData.length > 0) {
      renderFeaturedBooks(featuredBooksData);
    } else {
      showFeaturedBooksEmpty();
    }

  } catch (error) {
    console.error('Error loading featured books:', error);
    showFeaturedBooksError();
  } finally {
    hideFeaturedBooksLoading();
  }
}

/**
 * Show featured books loading state
 */
function showFeaturedBooksLoading() {
  const loadingContainer = document.getElementById('featuredBooksLoading');
  if (loadingContainer) {
    loadingContainer.style.display = 'block';
  }
}

/**
 * Hide featured books loading state
 */
function hideFeaturedBooksLoading() {
  const loadingContainer = document.getElementById('featuredBooksLoading');
  if (loadingContainer) {
    loadingContainer.style.display = 'none';
  }
}

/**
 * Render featured books
 */
function renderFeaturedBooks(books) {
  const container = document.getElementById('featuredBooks');
  if (!container) return;

  const booksHTML = books.map(book => generateBookCardHTML(book)).join('');
  container.innerHTML = booksHTML;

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
        ${generateBookBadges(book)}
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
  initializeTooltips();
}

/**
 * Quick view book functionality
 */
async function quickViewBook(bookId) {
  try {
    showLoading();
    
    const response = await apiRequest(`/books/${bookId}`);
    const book = response.data;
    
    // Create and show quick view modal
    createQuickViewModal(book);
    
  } catch (error) {
    console.error('Error loading book for quick view:', error);
    showError('Unable to load book details');
  } finally {
    hideLoading();
  }
}

/**
 * Create quick view modal
 */
function createQuickViewModal(book) {
  const modalHTML = `
    <div class="modal" id="quickViewModal">
      <div class="modal-overlay"></div>
      <div class="modal-content quick-view-content">
        <div class="modal-header">
          <h3 class="modal-title">Quick View</h3>
          <button class="modal-close" onclick="closeModal('quickViewModal')">
            <i class="fas fa-times"></i>
          </button>
        </div>
        
        <div class="modal-body">
          <div class="quick-view-layout">
            <div class="quick-view-image">
              <img src="${book.coverImage}" alt="${sanitizeHTML(book.title)}">
            </div>
            
            <div class="quick-view-details">
              <h2 class="book-title">${sanitizeHTML(book.title)}</h2>
              <p class="book-author">by ${sanitizeHTML(book.author)}</p>
              
              <div class="book-rating">
                ${generateStarRating(book.averageRating, book.reviewCount)}
              </div>
              
              <div class="book-price">
                <span class="current-price">${formatCurrency(book.discountedPrice || book.price)}</span>
                ${book.discount > 0 ? `
                  <span class="original-price">${formatCurrency(book.price)}</span>
                  <span class="discount-badge">${book.discount}% OFF</span>
                ` : ''}
              </div>
              
              <div class="book-description">
                <p>${truncateText(book.description, 200)}</p>
              </div>
              
              <div class="book-meta">
                <div class="meta-item">
                  <strong>Category:</strong> ${book.category}
                </div>
                <div class="meta-item">
                  <strong>Type:</strong> ${book.bookType}
                </div>
                ${book.bookType === 'Physical' ? `
                  <div class="meta-item">
                    <strong>Stock:</strong> ${book.stock} available
                  </div>
                ` : ''}
              </div>
            </div>
          </div>
        </div>
        
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="closeModal('quickViewModal')">
            Close
          </button>
          <a href="/book/${book._id}" class="btn btn-primary">
            View Details
          </a>
          ${book.inStock ? `
            <button class="btn btn-primary add-to-cart-btn"
                    data-book-id="${book._id}"
                    data-book-title="${sanitizeHTML(book.title)}"
                    data-book-author="${sanitizeHTML(book.author)}"
                    data-book-price="${book.discountedPrice || book.price}"
                    data-book-image="${book.coverImage}">
              <i class="fas fa-cart-plus"></i>
              Add to Cart
            </button>
          ` : ''}
        </div>
      </div>
    </div>
  `;

  // Remove existing modal if any
  const existingModal = document.getElementById('quickViewModal');
  if (existingModal) {
    existingModal.remove();
  }

  // Add modal to page
  document.body.insertAdjacentHTML('beforeend', modalHTML);
  
  // Show modal
  setTimeout(() => openModal('quickViewModal'), 100);
}

/**
 * Load categories
 */
async function loadCategories() {
  const categoriesContainer = document.getElementById('categoriesGrid');
  
  if (!categoriesContainer) return;

  try {
    const response = await apiRequest('/books/categories/list');
    categoriesData = response.data;

    if (categoriesData.length > 0) {
      renderCategories(categoriesData);
    }

  } catch (error) {
    console.error('Error loading categories:', error);
    showCategoriesError();
  }
}

/**
 * Render categories
 */
function renderCategories(categories) {
  const container = document.getElementById('categoriesGrid');
  if (!container) return;

  const categoriesHTML = categories.map(category => `
    <div class="category-card" onclick="goToCategory('${category.name}')">
      <div class="category-icon">
        <i class="${getCategoryIcon(category.name)}"></i>
      </div>
      <h3>${category.name}</h3>
      <p>${category.count} books</p>
    </div>
  `).join('');

  container.innerHTML = categoriesHTML;
}

/**
 * Get category icon
 */
function getCategoryIcon(categoryName) {
  const iconMap = {
    'Fiction': 'fas fa-book-open',
    'Non-Fiction': 'fas fa-book',
    'Science': 'fas fa-flask',
    'Technology': 'fas fa-laptop-code',
    'History': 'fas fa-landmark',
    'Biography': 'fas fa-user',
    'Children': 'fas fa-child',
    'Education': 'fas fa-graduation-cap',
    'Religion': 'fas fa-pray',
    'Health': 'fas fa-heartbeat',
    'Business': 'fas fa-briefcase',
    'Art': 'fas fa-palette',
    'Cooking': 'fas fa-utensils',
    'Travel': 'fas fa-plane',
    'Sports': 'fas fa-football-ball',
    'Comics': 'fas fa-mask'
  };

  return iconMap[categoryName] || 'fas fa-book';
}

/**
 * Navigate to category
 */
function goToCategory(categoryName) {
  window.location.href = `/books?category=${encodeURIComponent(categoryName)}`;
}

/**
 * Show categories error
 */
function showCategoriesError() {
  const container = document.getElementById('categoriesGrid');
  if (container) {
    container.innerHTML = `
      <div class="error-message">
        <i class="fas fa-exclamation-triangle"></i>
        <p>Unable to load categories</p>
      </div>
    `;
  }
}

/**
 * Show featured books empty state
 */
function showFeaturedBooksEmpty() {
  const container = document.getElementById('featuredBooks');
  if (container) {
    container.innerHTML = `
      <div class="empty-state">
        <i class="fas fa-books"></i>
        <h3>No Featured Books</h3>
        <p>Check back soon for our featured collection!</p>
        <a href="/books" class="btn btn-primary">Browse All Books</a>
      </div>
    `;
  }
}

/**
 * Show featured books error
 */
function showFeaturedBooksError() {
  const container = document.getElementById('featuredBooks');
  if (container) {
    container.innerHTML = `
      <div class="error-state">
        <i class="fas fa-exclamation-triangle"></i>
        <h3>Unable to Load Books</h3>
        <p>Please check your connection and try again.</p>
        <button class="btn btn-primary" onclick="loadFeaturedBooks()">
          <i class="fas fa-redo"></i>
          Retry
        </button>
      </div>
    `;
  }
}

/**
 * Initialize newsletter form
 */
function initializeNewsletterForm() {
  const newsletterForm = document.getElementById('newsletterForm');
  const newsletterEmail = document.getElementById('newsletterEmail');

  if (newsletterForm && newsletterEmail) {
    newsletterForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const email = newsletterEmail.value.trim();
      
      if (!email) {
        showError('Please enter your email address');
        return;
      }

      if (!isValidEmail(email)) {
        showError('Please enter a valid email address');
        return;
      }

      try {
        // Simulate newsletter subscription (replace with actual API call)
        showLoading();
        
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        showSuccess('Thank you for subscribing to our newsletter!');
        newsletterEmail.value = '';
        
      } catch (error) {
        console.error('Newsletter subscription error:', error);
        showError('Unable to subscribe. Please try again later.');
      } finally {
        hideLoading();
      }
    });
  }
}

/**
 * Initialize scroll animations
 */
function initializeScrollAnimations() {
  // Only run animations if user hasn't disabled them
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('animate-in');
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  // Observe elements for animation
  const animateElements = document.querySelectorAll([
    '.hero-content',
    '.features-grid .feature-card',
    '.section-header',
    '.book-card',
    '.category-card',
    '.newsletter'
  ].join(','));

  animateElements.forEach((el, index) => {
    el.style.animationDelay = `${index * 0.1}s`;
    observer.observe(el);
  });
}

/**
 * Handle "View All Books" button
 */
function viewAllBooks() {
  window.location.href = '/books';
}

/**
 * Handle "View All Categories" button
 */
function viewAllCategories() {
  window.location.href = '/books';
}

// Export functions for global use
window.quickViewBook = quickViewBook;
window.goToCategory = goToCategory;
window.viewAllBooks = viewAllBooks;
window.viewAllCategories = viewAllCategories;
window.initializeHomepage = initializeHomepage;

console.log('Homepage.js loaded successfully');