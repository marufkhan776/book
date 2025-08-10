const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Book title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  author: {
    type: String,
    required: [true, 'Author name is required'],
    trim: true,
    maxlength: [100, 'Author name cannot exceed 100 characters']
  },
  isbn: {
    type: String,
    unique: true,
    sparse: true, // Allow multiple documents without ISBN
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Book description is required'],
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  price: {
    type: Number,
    required: [true, 'Book price is required'],
    min: [0, 'Price cannot be negative']
  },
  originalPrice: {
    type: Number,
    default: function() {
      return this.price;
    }
  },
  discount: {
    type: Number,
    default: 0,
    min: [0, 'Discount cannot be negative'],
    max: [100, 'Discount cannot exceed 100%']
  },
  category: {
    type: String,
    required: [true, 'Book category is required'],
    enum: [
      'Fiction',
      'Non-Fiction', 
      'Academic',
      'Children',
      'Science',
      'History',
      'Biography',
      'Religion',
      'Technology',
      'Business',
      'Self-Help',
      'Poetry',
      'Comics',
      'Other'
    ]
  },
  language: {
    type: String,
    required: true,
    enum: ['Bengali', 'English', 'Both'],
    default: 'Bengali'
  },
  publisher: {
    type: String,
    trim: true,
    maxlength: [100, 'Publisher name cannot exceed 100 characters']
  },
  publicationYear: {
    type: Number,
    min: [1800, 'Publication year seems too old'],
    max: [new Date().getFullYear() + 1, 'Publication year cannot be in the future']
  },
  pages: {
    type: Number,
    min: [1, 'Page count must be at least 1']
  },
  coverImage: {
    type: String,
    default: '/images/default-book-cover.jpg'
  },
  images: [{
    type: String
  }],
  bookType: {
    type: String,
    enum: ['Physical', 'eBook', 'Both'],
    default: 'Physical',
    required: true
  },
  downloadLink: {
    type: String,
    // Only for eBooks
    validate: {
      validator: function(v) {
        if (this.bookType === 'eBook' || this.bookType === 'Both') {
          return v && v.length > 0;
        }
        return true;
      },
      message: 'Download link is required for eBooks'
    }
  },
  stock: {
    type: Number,
    required: true,
    min: [0, 'Stock cannot be negative'],
    default: 0
  },
  inStock: {
    type: Boolean,
    default: true
  },
  featured: {
    type: Boolean,
    default: false
  },
  bestseller: {
    type: Boolean,
    default: false
  },
  newArrival: {
    type: Boolean,
    default: false
  },
  rating: {
    average: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    count: {
      type: Number,
      default: 0
    }
  },
  tags: [{
    type: String,
    trim: true
  }],
  weight: {
    type: Number, // in grams
    min: [0, 'Weight cannot be negative']
  },
  dimensions: {
    length: Number,
    width: Number,
    height: Number
  },
  status: {
    type: String,
    enum: ['Active', 'Inactive', 'Out of Stock'],
    default: 'Active'
  }
}, {
  timestamps: true
});

// Indexes for better query performance
bookSchema.index({ category: 1 });
bookSchema.index({ featured: 1 });
bookSchema.index({ bestseller: 1 });
bookSchema.index({ newArrival: 1 });
bookSchema.index({ price: 1 });
bookSchema.index({ 'rating.average': -1 });
bookSchema.index({ title: 'text', author: 'text', description: 'text' });

// Update inStock based on stock quantity
bookSchema.pre('save', function(next) {
  if (this.bookType === 'Physical' || this.bookType === 'Both') {
    this.inStock = this.stock > 0;
  } else if (this.bookType === 'eBook') {
    this.inStock = true; // eBooks are always in stock
  }
  next();
});

// Calculate discounted price
bookSchema.virtual('discountedPrice').get(function() {
  if (this.discount > 0) {
    return Math.round(this.originalPrice * (1 - this.discount / 100));
  }
  return this.price;
});

// Ensure virtual fields are included in JSON output
bookSchema.set('toJSON', { virtuals: true });
bookSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Book', bookSchema);