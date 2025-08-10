// ===== UTILITY FUNCTIONS =====

/**
 * API Configuration
 */
const API_BASE_URL = '/api';

/**
 * Format currency to Bangladeshi Taka
 * @param {number} amount - Amount in BDT
 * @returns {string} Formatted currency string
 */
function formatCurrency(amount) {
  if (typeof amount !== 'number') {
    amount = parseFloat(amount) || 0;
  }
  return `৳${amount.toLocaleString('en-BD')}`;
}

/**
 * Format date to human-readable format
 * @param {Date|string} date - Date to format
 * @returns {string} Formatted date string
 */
function formatDate(date) {
  if (!date) return '';
  
  const d = new Date(date);
  const options = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Dhaka'
  };
  
  return d.toLocaleDateString('en-US', options);
}

/**
 * Format date with time
 * @param {Date|string} date - Date to format
 * @returns {string} Formatted date and time string
 */
function formatDateTime(date) {
  if (!date) return '';
  
  const d = new Date(date);
  const options = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Dhaka'
  };
  
  return d.toLocaleDateString('en-US', options);
}

/**
 * Calculate delivery estimate
 * @param {string} city - Delivery city
 * @returns {string} Delivery estimate
 */
function getDeliveryEstimate(city) {
  const dhakaCities = ['dhaka', 'gazipur', 'narayanganj'];
  const isDhaka = dhakaCities.some(c => city.toLowerCase().includes(c));
  
  if (isDhaka) {
    return '1-2 business days';
  } else {
    return '3-5 business days';
  }
}

/**
 * Calculate delivery charge
 * @param {number} subtotal - Order subtotal
 * @param {string} city - Delivery city
 * @returns {number} Delivery charge
 */
function calculateDeliveryCharge(subtotal, city) {
  // Free delivery for orders above 1000 BDT
  if (subtotal >= 1000) {
    return 0;
  }
  
  const dhakaCities = ['dhaka', 'gazipur', 'narayanganj'];
  const isDhaka = dhakaCities.some(c => city.toLowerCase().includes(c));
  
  return isDhaka ? 60 : 120;
}

/**
 * Generate star rating HTML
 * @param {number} rating - Rating value (0-5)
 * @param {number} count - Number of reviews
 * @returns {string} HTML string for star rating
 */
function generateStarRating(rating = 0, count = 0) {
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating % 1 >= 0.5;
  const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);
  
  let html = '<div class="stars">';
  
  // Full stars
  for (let i = 0; i < fullStars; i++) {
    html += '<i class="fas fa-star"></i>';
  }
  
  // Half star
  if (hasHalfStar) {
    html += '<i class="fas fa-star-half-alt"></i>';
  }
  
  // Empty stars
  for (let i = 0; i < emptyStars; i++) {
    html += '<i class="far fa-star"></i>';
  }
  
  html += '</div>';
  html += `<span class="rating-text">${rating.toFixed(1)} (${count} reviews)</span>`;
  
  return html;
}

/**
 * Debounce function to limit API calls
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} Debounced function
 */
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/**
 * Throttle function to limit function calls
 * @param {Function} func - Function to throttle
 * @param {number} limit - Time limit in milliseconds
 * @returns {Function} Throttled function
 */
function throttle(func, limit) {
  let inThrottle;
  return function() {
    const args = arguments;
    const context = this;
    if (!inThrottle) {
      func.apply(context, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

/**
 * Show loading overlay
 */
function showLoading() {
  const overlay = document.getElementById('loadingOverlay');
  if (overlay) {
    overlay.classList.add('show');
  }
}

/**
 * Hide loading overlay
 */
function hideLoading() {
  const overlay = document.getElementById('loadingOverlay');
  if (overlay) {
    overlay.classList.remove('show');
  }
}

/**
 * Show toast notification
 * @param {string} message - Message to display
 * @param {string} type - Type of toast (success, error, warning, info)
 * @param {number} duration - Duration in milliseconds
 */
function showToast(message, type = 'success', duration = 3000) {
  const toast = document.getElementById('toast') || document.getElementById('successToast');
  if (!toast) return;
  
  const messageElement = toast.querySelector('#toastMessage') || toast.querySelector('span');
  if (messageElement) {
    messageElement.textContent = message;
  }
  
  // Remove existing type classes
  toast.classList.remove('toast-success', 'toast-error', 'toast-warning', 'toast-info');
  
  // Add new type class
  toast.classList.add(`toast-${type}`);
  
  // Show toast
  toast.classList.add('show');
  
  // Hide after duration
  setTimeout(() => {
    toast.classList.remove('show');
  }, duration);
}

/**
 * Show error message
 * @param {string} message - Error message
 */
function showError(message) {
  showToast(message, 'error');
}

/**
 * Show success message
 * @param {string} message - Success message
 */
function showSuccess(message) {
  showToast(message, 'success');
}

/**
 * API request helper
 * @param {string} url - API endpoint
 * @param {Object} options - Fetch options
 * @returns {Promise} API response
 */
async function apiRequest(url, options = {}) {
  try {
    const defaultOptions = {
      headers: {
        'Content-Type': 'application/json',
      },
    };
    
    // Add authorization header if admin token exists
    const adminToken = localStorage.getItem('adminToken');
    if (adminToken) {
      defaultOptions.headers.Authorization = `Bearer ${adminToken}`;
    }
    
    const response = await fetch(`${API_BASE_URL}${url}`, {
      ...defaultOptions,
      ...options,
      headers: {
        ...defaultOptions.headers,
        ...options.headers,
      },
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.message || `HTTP error! status: ${response.status}`);
    }
    
    return data;
  } catch (error) {
    console.error('API Request Error:', error);
    throw error;
  }
}

/**
 * Get query parameter from URL
 * @param {string} param - Parameter name
 * @returns {string|null} Parameter value
 */
function getQueryParam(param) {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get(param);
}

/**
 * Update URL query parameters
 * @param {Object} params - Parameters to update
 * @param {boolean} replace - Whether to replace current state
 */
function updateUrlParams(params, replace = false) {
  const url = new URL(window.location);
  
  Object.keys(params).forEach(key => {
    if (params[key] === null || params[key] === undefined || params[key] === '') {
      url.searchParams.delete(key);
    } else {
      url.searchParams.set(key, params[key]);
    }
  });
  
  if (replace) {
    window.history.replaceState({}, '', url);
  } else {
    window.history.pushState({}, '', url);
  }
}

/**
 * Validate email address
 * @param {string} email - Email to validate
 * @returns {boolean} Whether email is valid
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate Bangladeshi phone number
 * @param {string} phone - Phone number to validate
 * @returns {boolean} Whether phone number is valid
 */
function isValidBangladeshiPhone(phone) {
  const phoneRegex = /^(\+88)?01[3-9]\d{8}$/;
  return phoneRegex.test(phone.replace(/\s+/g, ''));
}

/**
 * Sanitize HTML to prevent XSS
 * @param {string} html - HTML string to sanitize
 * @returns {string} Sanitized HTML
 */
function sanitizeHTML(html) {
  const temp = document.createElement('div');
  temp.textContent = html;
  return temp.innerHTML;
}

/**
 * Truncate text to specified length
 * @param {string} text - Text to truncate
 * @param {number} length - Maximum length
 * @returns {string} Truncated text
 */
function truncateText(text, length = 100) {
  if (!text || text.length <= length) return text;
  return text.substring(0, length).trim() + '...';
}

/**
 * Scroll to top of page
 * @param {boolean} smooth - Whether to use smooth scrolling
 */
function scrollToTop(smooth = true) {
  if (smooth) {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  } else {
    window.scrollTo(0, 0);
  }
}

/**
 * Check if element is in viewport
 * @param {Element} element - Element to check
 * @returns {boolean} Whether element is in viewport
 */
function isInViewport(element) {
  const rect = element.getBoundingClientRect();
  return (
    rect.top >= 0 &&
    rect.left >= 0 &&
    rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
    rect.right <= (window.innerWidth || document.documentElement.clientWidth)
  );
}

/**
 * Local storage helpers
 */
const storage = {
  get: (key, defaultValue = null) => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
      console.error('Error getting from localStorage:', error);
      return defaultValue;
    }
  },
  
  set: (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error('Error setting to localStorage:', error);
      return false;
    }
  },
  
  remove: (key) => {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error('Error removing from localStorage:', error);
      return false;
    }
  },
  
  clear: () => {
    try {
      localStorage.clear();
      return true;
    } catch (error) {
      console.error('Error clearing localStorage:', error);
      return false;
    }
  }
};

/**
 * Form validation helpers
 */
const validation = {
  required: (value) => value && value.toString().trim().length > 0,
  
  email: (value) => isValidEmail(value),
  
  phone: (value) => isValidBangladeshiPhone(value),
  
  minLength: (value, min) => value && value.toString().length >= min,
  
  maxLength: (value, max) => value && value.toString().length <= max,
  
  number: (value) => !isNaN(parseFloat(value)) && isFinite(value),
  
  positiveNumber: (value) => validation.number(value) && parseFloat(value) > 0,
  
  postalCode: (value) => /^\d{4}$/.test(value),
};

/**
 * Show validation error for form field
 * @param {string} fieldId - Field ID
 * @param {string} message - Error message
 */
function showFieldError(fieldId, message) {
  const field = document.getElementById(fieldId);
  const errorElement = document.getElementById(`${fieldId}Error`);
  
  if (field) {
    field.classList.add('error');
    field.parentElement.classList.add('has-error');
  }
  
  if (errorElement) {
    errorElement.textContent = message;
    errorElement.classList.add('show');
  }
}

/**
 * Clear validation error for form field
 * @param {string} fieldId - Field ID
 */
function clearFieldError(fieldId) {
  const field = document.getElementById(fieldId);
  const errorElement = document.getElementById(`${fieldId}Error`);
  
  if (field) {
    field.classList.remove('error');
    field.parentElement.classList.remove('has-error');
  }
  
  if (errorElement) {
    errorElement.textContent = '';
    errorElement.classList.remove('show');
  }
}

/**
 * Modal helpers
 */
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('show');
    document.body.style.overflow = '';
  }
}

/**
 * Format book badge
 * @param {Object} book - Book object
 * @returns {string} HTML string for badges
 */
function generateBookBadges(book) {
  let badges = '';
  
  if (book.featured) {
    badges += '<span class="book-badge badge-featured">Featured</span>';
  }
  
  if (book.bestseller) {
    badges += '<span class="book-badge badge-bestseller">Bestseller</span>';
  }
  
  if (book.newArrival) {
    badges += '<span class="book-badge badge-new">New</span>';
  }
  
  if (book.discount > 0) {
    badges += `<span class="book-badge badge-discount">${book.discount}% OFF</span>`;
  }
  
  return badges;
}

/**
 * Initialize common page functionality
 */
function initializeCommonFeatures() {
  // Initialize mobile menu
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  
  if (mobileMenuBtn && mobileMenu) {
    mobileMenuBtn.addEventListener('click', () => {
      mobileMenu.classList.toggle('show');
    });
  }
  
  // Initialize scroll to top button
  const scrollToTopBtn = document.querySelector('.scroll-to-top');
  if (scrollToTopBtn) {
    window.addEventListener('scroll', throttle(() => {
      if (window.pageYOffset > 300) {
        scrollToTopBtn.classList.add('show');
      } else {
        scrollToTopBtn.classList.remove('show');
      }
    }, 100));
    
    scrollToTopBtn.addEventListener('click', () => scrollToTop());
  }
  
  // Initialize search form
  const searchForm = document.getElementById('searchForm');
  if (searchForm) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const searchInput = document.getElementById('searchInput');
      const query = searchInput.value.trim();
      
      if (query) {
        window.location.href = `/books?search=${encodeURIComponent(query)}`;
      }
    });
  }
  
  // Close modals when clicking outside
  document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) {
      const modal = e.target.closest('.modal');
      if (modal) {
        modal.classList.remove('show');
        document.body.style.overflow = '';
      }
    }
  });
  
  // Handle escape key for modals
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const openModal = document.querySelector('.modal.show');
      if (openModal) {
        openModal.classList.remove('show');
        document.body.style.overflow = '';
      }
    }
  });
}

// Initialize when DOM is loaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeCommonFeatures);
} else {
  initializeCommonFeatures();
}