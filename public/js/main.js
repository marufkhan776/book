// ===== MAIN JAVASCRIPT FILE =====

/**
 * Main application initialization and global functionality
 */

// Global variables
let currentUser = null;
let isLoading = false;

/**
 * Initialize the application
 */
document.addEventListener('DOMContentLoaded', function() {
  initializeApp();
});

/**
 * Main app initialization
 */
function initializeApp() {
  // Initialize common components
  initializeNavigation();
  initializeSearch();
  initializeModals();
  initializeTooltips();
  initializeScrollBehavior();
  initializeLazyLoading();
  
  // Initialize page-specific functionality
  initializePageSpecific();
  
  // Initialize cart if not already done
  if (typeof cart === 'undefined' && typeof ShoppingCart !== 'undefined') {
    window.cart = new ShoppingCart();
  }
  
  console.log('Bangladesh Book Store initialized successfully');
}

/**
 * Initialize navigation functionality
 */
function initializeNavigation() {
  const navbar = document.querySelector('.navbar');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  const searchToggle = document.getElementById('searchToggle');
  const searchForm = document.getElementById('searchForm');

  // Sticky navbar on scroll
  if (navbar) {
    let lastScrollTop = 0;
    
    window.addEventListener('scroll', throttle(() => {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      
      if (scrollTop > 100) {
        navbar.classList.add('scrolled');
      } else {
        navbar.classList.remove('scrolled');
      }
      
      // Hide navbar on scroll down, show on scroll up
      if (scrollTop > lastScrollTop && scrollTop > 200) {
        navbar.classList.add('hidden');
      } else {
        navbar.classList.remove('hidden');
      }
      
      lastScrollTop = scrollTop;
    }, 100));
  }

  // Mobile menu toggle
  if (mobileMenuBtn && mobileMenu) {
    mobileMenuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      mobileMenu.classList.toggle('show');
      mobileMenuBtn.classList.toggle('active');
      
      // Toggle body scroll
      if (mobileMenu.classList.contains('show')) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
    });

    // Close mobile menu when clicking outside
    document.addEventListener('click', (e) => {
      if (!mobileMenu.contains(e.target) && !mobileMenuBtn.contains(e.target)) {
        mobileMenu.classList.remove('show');
        mobileMenuBtn.classList.remove('active');
        document.body.style.overflow = '';
      }
    });

    // Close mobile menu on window resize
    window.addEventListener('resize', () => {
      if (window.innerWidth > 768) {
        mobileMenu.classList.remove('show');
        mobileMenuBtn.classList.remove('active');
        document.body.style.overflow = '';
      }
    });
  }

  // Search toggle for mobile
  if (searchToggle) {
    searchToggle.addEventListener('click', () => {
      const searchContainer = document.querySelector('.nav-search');
      if (searchContainer) {
        searchContainer.classList.toggle('active');
        const searchInput = searchContainer.querySelector('#searchInput');
        if (searchInput && searchContainer.classList.contains('active')) {
          setTimeout(() => searchInput.focus(), 100);
        }
      }
    });
  }

  // Active page highlighting
  highlightActivePage();
}

/**
 * Initialize search functionality
 */
function initializeSearch() {
  const searchForm = document.getElementById('searchForm');
  const searchInput = document.getElementById('searchInput');
  const searchSuggestions = document.getElementById('searchSuggestions');

  if (searchForm && searchInput) {
    // Handle search form submission
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      performSearch();
    });

    // Search suggestions (debounced)
    if (searchSuggestions) {
      const debouncedSearch = debounce(async (query) => {
        if (query.length >= 2) {
          await showSearchSuggestions(query);
        } else {
          hideSearchSuggestions();
        }
      }, 300);

      searchInput.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        debouncedSearch(query);
      });

      // Handle suggestion selection
      searchSuggestions.addEventListener('click', (e) => {
        const suggestion = e.target.closest('.search-suggestion');
        if (suggestion) {
          const query = suggestion.dataset.query;
          searchInput.value = query;
          performSearch();
          hideSearchSuggestions();
        }
      });

      // Hide suggestions when clicking outside
      document.addEventListener('click', (e) => {
        if (!searchForm.contains(e.target)) {
          hideSearchSuggestions();
        }
      });
    }

    // Clear search functionality
    const clearSearch = document.getElementById('clearSearch');
    if (clearSearch) {
      clearSearch.addEventListener('click', () => {
        searchInput.value = '';
        searchInput.focus();
        hideSearchSuggestions();
      });
    }
  }
}

/**
 * Perform search and redirect to books page
 */
function performSearch() {
  const searchInput = document.getElementById('searchInput');
  const query = searchInput.value.trim();

  if (query) {
    // If we're already on the books page, update the search
    if (window.location.pathname === '/books') {
      updateUrlParams({ search: query, page: 1 });
      if (typeof loadBooks === 'function') {
        loadBooks();
      }
    } else {
      // Redirect to books page with search query
      window.location.href = `/books?search=${encodeURIComponent(query)}`;
    }
  }
}

/**
 * Show search suggestions
 */
async function showSearchSuggestions(query) {
  const searchSuggestions = document.getElementById('searchSuggestions');
  if (!searchSuggestions) return;

  try {
    // Get search suggestions from API
    const response = await fetch(`/api/books?search=${encodeURIComponent(query)}&limit=5`);
    const data = await response.json();

    if (data.success && data.data.books.length > 0) {
      const suggestions = data.data.books.map(book => `
        <div class="search-suggestion" data-query="${sanitizeHTML(book.title)}">
          <div class="suggestion-icon">
            <i class="fas fa-book"></i>
          </div>
          <div class="suggestion-content">
            <div class="suggestion-title">${sanitizeHTML(book.title)}</div>
            <div class="suggestion-author">by ${sanitizeHTML(book.author)}</div>
          </div>
          <div class="suggestion-price">
            ${formatCurrency(book.discountedPrice || book.price)}
          </div>
        </div>
      `).join('');

      searchSuggestions.innerHTML = suggestions;
      searchSuggestions.classList.add('show');
    } else {
      hideSearchSuggestions();
    }
  } catch (error) {
    console.error('Error fetching search suggestions:', error);
    hideSearchSuggestions();
  }
}

/**
 * Hide search suggestions
 */
function hideSearchSuggestions() {
  const searchSuggestions = document.getElementById('searchSuggestions');
  if (searchSuggestions) {
    searchSuggestions.classList.remove('show');
  }
}

/**
 * Initialize modal functionality
 */
function initializeModals() {
  // Close modal buttons
  document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-close') || 
        e.target.closest('.modal-close')) {
      const modal = e.target.closest('.modal');
      if (modal) {
        closeModal(modal.id);
      }
    }
  });

  // Close modal on overlay click
  document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) {
      const modal = e.target.closest('.modal');
      if (modal) {
        closeModal(modal.id);
      }
    }
  });

  // Close modal on escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const openModal = document.querySelector('.modal.show');
      if (openModal) {
        closeModal(openModal.id);
      }
    }
  });
}

/**
 * Initialize tooltips
 */
function initializeTooltips() {
  const tooltipElements = document.querySelectorAll('[data-tooltip]');
  
  tooltipElements.forEach(element => {
    element.addEventListener('mouseenter', showTooltip);
    element.addEventListener('mouseleave', hideTooltip);
    element.addEventListener('focus', showTooltip);
    element.addEventListener('blur', hideTooltip);
  });
}

/**
 * Show tooltip
 */
function showTooltip(e) {
  const element = e.target;
  const tooltipText = element.dataset.tooltip;
  
  if (!tooltipText) return;

  const tooltip = document.createElement('div');
  tooltip.className = 'tooltip';
  tooltip.textContent = tooltipText;
  tooltip.id = 'active-tooltip';

  document.body.appendChild(tooltip);

  const rect = element.getBoundingClientRect();
  const tooltipRect = tooltip.getBoundingClientRect();

  tooltip.style.left = rect.left + (rect.width / 2) - (tooltipRect.width / 2) + 'px';
  tooltip.style.top = rect.top - tooltipRect.height - 8 + 'px';

  setTimeout(() => tooltip.classList.add('show'), 10);
}

/**
 * Hide tooltip
 */
function hideTooltip() {
  const tooltip = document.getElementById('active-tooltip');
  if (tooltip) {
    tooltip.remove();
  }
}

/**
 * Initialize scroll behavior
 */
function initializeScrollBehavior() {
  // Scroll to top button
  const scrollToTopBtn = document.createElement('button');
  scrollToTopBtn.className = 'scroll-to-top';
  scrollToTopBtn.innerHTML = '<i class="fas fa-arrow-up"></i>';
  scrollToTopBtn.setAttribute('aria-label', 'Scroll to top');
  document.body.appendChild(scrollToTopBtn);

  // Show/hide scroll to top button
  window.addEventListener('scroll', throttle(() => {
    if (window.pageYOffset > 300) {
      scrollToTopBtn.classList.add('show');
    } else {
      scrollToTopBtn.classList.remove('show');
    }
  }, 100));

  // Scroll to top functionality
  scrollToTopBtn.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  });

  // Smooth scroll for anchor links
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (link) {
      e.preventDefault();
      const targetId = link.getAttribute('href').substring(1);
      const targetElement = document.getElementById(targetId);
      
      if (targetElement) {
        targetElement.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
      }
    }
  });
}

/**
 * Initialize lazy loading for images
 */
function initializeLazyLoading() {
  if ('IntersectionObserver' in window) {
    const imageObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          img.src = img.dataset.src;
          img.classList.remove('lazy');
          observer.unobserve(img);
        }
      });
    });

    const lazyImages = document.querySelectorAll('img[data-src]');
    lazyImages.forEach(img => imageObserver.observe(img));
  } else {
    // Fallback for browsers without IntersectionObserver
    const lazyImages = document.querySelectorAll('img[data-src]');
    lazyImages.forEach(img => {
      img.src = img.dataset.src;
      img.classList.remove('lazy');
    });
  }
}

/**
 * Highlight active page in navigation
 */
function highlightActivePage() {
  const currentPath = window.location.pathname;
  const navLinks = document.querySelectorAll('.nav-link, .mobile-nav-link');

  navLinks.forEach(link => {
    const href = link.getAttribute('href');
    if (href === currentPath || (currentPath === '/' && href === '/')) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });
}

/**
 * Initialize page-specific functionality
 */
function initializePageSpecific() {
  const currentPage = getCurrentPage();

  switch (currentPage) {
    case 'home':
      if (typeof initializeHomepage === 'function') {
        initializeHomepage();
      }
      break;
    case 'books':
      if (typeof initializeBooksPage === 'function') {
        initializeBooksPage();
      }
      break;
    case 'book-details':
      if (typeof initializeBookDetails === 'function') {
        initializeBookDetails();
      }
      break;
    case 'cart':
      if (typeof initializeCartPage === 'function') {
        initializeCartPage();
      }
      break;
    case 'checkout':
      if (typeof initializeCheckout === 'function') {
        initializeCheckout();
      }
      break;
    case 'order-confirmation':
      if (typeof initializeOrderConfirmation === 'function') {
        initializeOrderConfirmation();
      }
      break;
    case 'admin':
      if (typeof initializeAdminDashboard === 'function') {
        initializeAdminDashboard();
      }
      break;
  }
}

/**
 * Get current page identifier
 */
function getCurrentPage() {
  const path = window.location.pathname;
  
  if (path === '/') return 'home';
  if (path === '/books') return 'books';
  if (path.startsWith('/book/')) return 'book-details';
  if (path === '/cart') return 'cart';
  if (path === '/checkout') return 'checkout';
  if (path === '/order-confirmation') return 'order-confirmation';
  if (path.startsWith('/admin')) return 'admin';
  
  return 'unknown';
}

/**
 * Global error handler
 */
window.addEventListener('error', (e) => {
  console.error('Global error:', e.error);
  
  // Show user-friendly error message
  showToast('Something went wrong. Please refresh the page and try again.', 'error');
});

/**
 * Handle unhandled promise rejections
 */
window.addEventListener('unhandledrejection', (e) => {
  console.error('Unhandled promise rejection:', e.reason);
  
  // Prevent the default browser error handling
  e.preventDefault();
  
  // Show user-friendly error message
  showToast('Network error. Please check your connection and try again.', 'error');
});

/**
 * Utility function to format numbers
 */
function formatNumber(num) {
  return new Intl.NumberFormat('en-BD').format(num);
}

/**
 * Utility function to capitalize first letter
 */
function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Utility function to check if device is mobile
 */
function isMobile() {
  return window.innerWidth <= 768;
}

/**
 * Utility function to check if device is tablet
 */
function isTablet() {
  return window.innerWidth > 768 && window.innerWidth <= 1024;
}

/**
 * Utility function to get device type
 */
function getDeviceType() {
  if (isMobile()) return 'mobile';
  if (isTablet()) return 'tablet';
  return 'desktop';
}

/**
 * Export functions for global use
 */
window.BookStore = {
  showToast,
  showError,
  showSuccess,
  openModal,
  closeModal,
  formatCurrency,
  formatDate,
  formatDateTime,
  apiRequest,
  debounce,
  throttle,
  sanitizeHTML,
  truncateText,
  isValidEmail,
  isValidBangladeshiPhone,
  scrollToTop,
  getCurrentPage,
  getDeviceType,
  isMobile,
  isTablet
};

console.log('Main.js loaded successfully');