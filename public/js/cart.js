// ===== SHOPPING CART FUNCTIONALITY =====

/**
 * Shopping Cart Management
 */
class ShoppingCart {
  constructor() {
    this.items = this.loadCart();
    this.updateCartUI();
  }

  /**
   * Load cart from localStorage
   */
  loadCart() {
    return storage.get('shopping_cart', []);
  }

  /**
   * Save cart to localStorage
   */
  saveCart() {
    storage.set('shopping_cart', this.items);
    this.updateCartUI();
  }

  /**
   * Add item to cart
   * @param {Object} book - Book object
   * @param {number} quantity - Quantity to add
   * @param {string} bookType - Type of book (Physical/eBook)
   */
  addItem(book, quantity = 1, bookType = 'Physical') {
    const existingItem = this.items.find(item => 
      item.bookId === book._id && item.bookType === bookType
    );

    if (existingItem) {
      existingItem.quantity += quantity;
    } else {
      this.items.push({
        bookId: book._id,
        title: book.title,
        author: book.author,
        price: book.discountedPrice || book.price,
        originalPrice: book.price,
        discount: book.discount || 0,
        quantity: quantity,
        bookType: bookType,
        coverImage: book.coverImage,
        inStock: book.inStock,
        stock: book.stock
      });
    }

    this.saveCart();
    showSuccess(`${book.title} added to cart!`);
  }

  /**
   * Remove item from cart
   * @param {string} bookId - Book ID
   * @param {string} bookType - Book type
   */
  removeItem(bookId, bookType = 'Physical') {
    this.items = this.items.filter(item => 
      !(item.bookId === bookId && item.bookType === bookType)
    );
    this.saveCart();
    showSuccess('Item removed from cart');
  }

  /**
   * Update item quantity
   * @param {string} bookId - Book ID
   * @param {string} bookType - Book type
   * @param {number} quantity - New quantity
   */
  updateQuantity(bookId, bookType, quantity) {
    const item = this.items.find(item => 
      item.bookId === bookId && item.bookType === bookType
    );

    if (item) {
      if (quantity <= 0) {
        this.removeItem(bookId, bookType);
      } else {
        // Check stock for physical books
        if (bookType === 'Physical' && quantity > item.stock) {
          showError(`Only ${item.stock} items available in stock`);
          return false;
        }
        
        item.quantity = quantity;
        this.saveCart();
      }
    }
    return true;
  }

  /**
   * Clear entire cart
   */
  clearCart() {
    this.items = [];
    this.saveCart();
    showSuccess('Cart cleared');
  }

  /**
   * Get cart summary
   */
  getSummary() {
    const subtotal = this.items.reduce((total, item) => 
      total + (item.price * item.quantity), 0
    );
    
    const totalItems = this.items.reduce((total, item) => 
      total + item.quantity, 0
    );

    // Calculate delivery charge (assume Dhaka for now, will be updated in checkout)
    const deliveryCharge = subtotal >= 1000 ? 0 : 60;
    const total = subtotal + deliveryCharge;

    return {
      items: this.items,
      totalItems,
      subtotal,
      deliveryCharge,
      total
    };
  }

  /**
   * Check if item is in cart
   * @param {string} bookId - Book ID
   * @param {string} bookType - Book type
   */
  hasItem(bookId, bookType = 'Physical') {
    return this.items.some(item => 
      item.bookId === bookId && item.bookType === bookType
    );
  }

  /**
   * Get item from cart
   * @param {string} bookId - Book ID
   * @param {string} bookType - Book type
   */
  getItem(bookId, bookType = 'Physical') {
    return this.items.find(item => 
      item.bookId === bookId && item.bookType === bookType
    );
  }

  /**
   * Update cart UI elements
   */
  updateCartUI() {
    const { totalItems } = this.getSummary();
    
    // Update cart count in header
    const cartCounts = document.querySelectorAll('.cart-count, #cartCount');
    cartCounts.forEach(element => {
      element.textContent = totalItems;
      element.style.display = totalItems > 0 ? 'block' : 'none';
    });

    // Update floating cart summary
    const cartSummaryFloat = document.getElementById('cartSummaryFloat');
    const cartSummaryCount = document.getElementById('cartSummaryCount');
    
    if (cartSummaryFloat && cartSummaryCount) {
      cartSummaryCount.textContent = totalItems;
      cartSummaryFloat.style.display = totalItems > 0 ? 'block' : 'none';
    }

    // Trigger custom event for cart update
    const event = new CustomEvent('cartUpdated', {
      detail: { items: this.items, totalItems }
    });
    document.dispatchEvent(event);
  }

  /**
   * Validate cart items against current stock
   */
  async validateCart() {
    const validationErrors = [];
    
    for (const item of this.items) {
      try {
        const response = await apiRequest(`/books/${item.bookId}`);
        const book = response.data;
        
        // Check if book is still active
        if (book.status !== 'Active') {
          validationErrors.push(`${item.title} is no longer available`);
          this.removeItem(item.bookId, item.bookType);
          continue;
        }
        
        // Check stock for physical books
        if (item.bookType === 'Physical' && item.quantity > book.stock) {
          if (book.stock === 0) {
            validationErrors.push(`${item.title} is out of stock`);
            this.removeItem(item.bookId, item.bookType);
          } else {
            validationErrors.push(`${item.title} quantity reduced to ${book.stock} (available stock)`);
            this.updateQuantity(item.bookId, item.bookType, book.stock);
          }
        }
        
        // Update price if changed
        const currentPrice = book.discountedPrice || book.price;
        if (item.price !== currentPrice) {
          item.price = currentPrice;
          item.originalPrice = book.price;
          item.discount = book.discount || 0;
          this.saveCart();
        }
        
      } catch (error) {
        console.error(`Error validating item ${item.bookId}:`, error);
        validationErrors.push(`Unable to verify ${item.title}`);
      }
    }
    
    return validationErrors;
  }
}

// Global cart instance
let cart;

/**
 * Initialize cart when DOM is loaded
 */
function initializeCart() {
  cart = new ShoppingCart();
  
  // Initialize add to cart buttons
  document.addEventListener('click', (e) => {
    if (e.target.classList.contains('add-to-cart-btn') || 
        e.target.closest('.add-to-cart-btn')) {
      
      const button = e.target.classList.contains('add-to-cart-btn') ? 
                    e.target : e.target.closest('.add-to-cart-btn');
      
      const bookId = button.dataset.bookId;
      const bookTitle = button.dataset.bookTitle;
      const bookAuthor = button.dataset.bookAuthor;
      const bookPrice = parseFloat(button.dataset.bookPrice);
      const bookImage = button.dataset.bookImage;
      const bookType = button.dataset.bookType || 'Physical';
      
      if (bookId) {
        const book = {
          _id: bookId,
          title: bookTitle,
          author: bookAuthor,
          price: bookPrice,
          coverImage: bookImage,
          inStock: true
        };
        
        cart.addItem(book, 1, bookType);
      }
    }
  });
}

/**
 * Add to cart functionality for book details page
 * @param {string} bookId - Book ID
 * @param {Object} bookData - Book data
 * @param {number} quantity - Quantity to add
 * @param {string} bookType - Book type
 */
function addToCartFromDetails(bookId, bookData, quantity = 1, bookType = 'Physical') {
  if (!cart) {
    cart = new ShoppingCart();
  }
  
  cart.addItem(bookData, quantity, bookType);
}

/**
 * Quick add to cart function
 * @param {Object} book - Book object
 * @param {number} quantity - Quantity
 * @param {string} bookType - Book type
 */
function quickAddToCart(book, quantity = 1, bookType = 'Physical') {
  if (!cart) {
    cart = new ShoppingCart();
  }
  
  cart.addItem(book, quantity, bookType);
}

/**
 * Generate cart item HTML
 * @param {Object} item - Cart item
 * @returns {string} HTML string
 */
function generateCartItemHTML(item) {
  const itemTotal = item.price * item.quantity;
  const originalTotal = item.originalPrice * item.quantity;
  const hasDiscount = item.discount > 0;
  
  return `
    <div class="cart-item" data-book-id="${item.bookId}" data-book-type="${item.bookType}">
      <div class="cart-item-image">
        <img src="${item.coverImage}" alt="${item.title}" loading="lazy">
        ${item.bookType === 'eBook' ? '<span class="ebook-badge">eBook</span>' : ''}
      </div>
      
      <div class="cart-item-details">
        <h4 class="cart-item-title">${sanitizeHTML(item.title)}</h4>
        <p class="cart-item-author">by ${sanitizeHTML(item.author)}</p>
        <p class="cart-item-type">${item.bookType}</p>
        
        <div class="cart-item-price">
          <span class="current-price">${formatCurrency(item.price)}</span>
          ${hasDiscount ? `
            <span class="original-price">${formatCurrency(item.originalPrice)}</span>
            <span class="discount-badge">${item.discount}% OFF</span>
          ` : ''}
        </div>
        
        ${!item.inStock ? '<p class="stock-warning">Out of stock</p>' : ''}
      </div>
      
      <div class="cart-item-actions">
        <div class="quantity-controls">
          <button class="qty-btn minus" onclick="updateCartItemQuantity('${item.bookId}', '${item.bookType}', ${item.quantity - 1})">
            <i class="fas fa-minus"></i>
          </button>
          <input type="number" value="${item.quantity}" min="1" max="10" 
                 onchange="updateCartItemQuantity('${item.bookId}', '${item.bookType}', this.value)"
                 class="qty-input">
          <button class="qty-btn plus" onclick="updateCartItemQuantity('${item.bookId}', '${item.bookType}', ${item.quantity + 1})">
            <i class="fas fa-plus"></i>
          </button>
        </div>
        
        <div class="item-total">
          <span class="total-label">Total:</span>
          <span class="total-amount">${formatCurrency(itemTotal)}</span>
          ${hasDiscount ? `<span class="saved-amount">Saved: ${formatCurrency(originalTotal - itemTotal)}</span>` : ''}
        </div>
        
        <button class="remove-item-btn" onclick="removeCartItem('${item.bookId}', '${item.bookType}')">
          <i class="fas fa-trash"></i>
          Remove
        </button>
      </div>
    </div>
  `;
}

/**
 * Update cart item quantity
 * @param {string} bookId - Book ID
 * @param {string} bookType - Book type
 * @param {number} quantity - New quantity
 */
function updateCartItemQuantity(bookId, bookType, quantity) {
  if (!cart) return;
  
  const newQuantity = parseInt(quantity);
  if (isNaN(newQuantity) || newQuantity < 0) return;
  
  cart.updateQuantity(bookId, bookType, newQuantity);
  
  // Refresh cart page if we're on it
  if (window.location.pathname === '/cart') {
    location.reload();
  }
}

/**
 * Remove item from cart
 * @param {string} bookId - Book ID
 * @param {string} bookType - Book type
 */
function removeCartItem(bookId, bookType) {
  if (!cart) return;
  
  cart.removeItem(bookId, bookType);
  
  // Refresh cart page if we're on it
  if (window.location.pathname === '/cart') {
    location.reload();
  }
}

/**
 * Clear entire cart
 */
function clearEntireCart() {
  if (!cart) return;
  
  if (confirm('Are you sure you want to remove all items from your cart?')) {
    cart.clearCart();
    
    // Refresh cart page if we're on it
    if (window.location.pathname === '/cart') {
      location.reload();
    }
  }
}

/**
 * Get cart for checkout
 */
function getCartForCheckout() {
  if (!cart) {
    cart = new ShoppingCart();
  }
  
  return cart.getSummary();
}

/**
 * Update cart summary display
 * @param {string} city - City for delivery calculation
 */
function updateCartSummary(city = 'dhaka') {
  if (!cart) return;
  
  const summary = cart.getSummary();
  const deliveryCharge = calculateDeliveryCharge(summary.subtotal, city);
  const total = summary.subtotal + deliveryCharge;
  
  // Update summary elements
  const elements = {
    subtotal: document.querySelectorAll('#cartSubtotal, #orderSubtotal'),
    deliveryCharge: document.querySelectorAll('#deliveryCharge, #orderDeliveryCharge'),
    total: document.querySelectorAll('#cartTotal, #orderTotal'),
    itemCount: document.querySelectorAll('#cartItemCount, #orderItemCount')
  };
  
  if (elements.subtotal.length) {
    elements.subtotal.forEach(el => el.textContent = formatCurrency(summary.subtotal));
  }
  
  if (elements.deliveryCharge.length) {
    elements.deliveryCharge.forEach(el => {
      el.textContent = deliveryCharge === 0 ? 'FREE' : formatCurrency(deliveryCharge);
    });
  }
  
  if (elements.total.length) {
    elements.total.forEach(el => el.textContent = formatCurrency(total));
  }
  
  if (elements.itemCount.length) {
    elements.itemCount.forEach(el => el.textContent = summary.totalItems);
  }
  
  return { ...summary, deliveryCharge, total };
}

// Initialize cart when DOM is loaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeCart);
} else {
  initializeCart();
}