const express = require('express');
const router = express.Router();
const Book = require('../models/Book');
const { verifyToken, checkPermission } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function(req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function(req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'book-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5000000 // 5MB
  },
  fileFilter: function(req, file, cb) {
    const allowedTypes = (process.env.ALLOWED_FILE_TYPES || 'image/jpeg,image/jpg,image/png,image/webp').split(',');
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images are allowed.'), false);
    }
  }
});

// GET /api/books - Get all books (public)
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 12,
      category,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      featured,
      bestseller,
      newArrival,
      minPrice,
      maxPrice,
      language,
      bookType
    } = req.query;

    // Build filter object
    const filter = { status: 'Active' };

    if (category && category !== 'all') {
      filter.category = category;
    }

    if (language && language !== 'all') {
      filter.language = language;
    }

    if (bookType && bookType !== 'all') {
      filter.bookType = bookType;
    }

    if (featured === 'true') {
      filter.featured = true;
    }

    if (bestseller === 'true') {
      filter.bestseller = true;
    }

    if (newArrival === 'true') {
      filter.newArrival = true;
    }

    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = parseFloat(minPrice);
      if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
    }

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { author: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort
    };

    const books = await Book.find(filter)
      .sort(sort)
      .limit(options.limit)
      .skip((options.page - 1) * options.limit)
      .select('-__v');

    const total = await Book.countDocuments(filter);
    const totalPages = Math.ceil(total / options.limit);

    res.json({
      success: true,
      data: {
        books,
        pagination: {
          currentPage: options.page,
          totalPages,
          totalBooks: total,
          hasNext: options.page < totalPages,
          hasPrev: options.page > 1
        }
      }
    });
  } catch (error) {
    console.error('Get books error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching books',
      error: error.message
    });
  }
});

// GET /api/books/:id - Get single book (public)
router.get('/:id', async (req, res) => {
  try {
    const book = await Book.findById(req.params.id).select('-__v');
    
    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found'
      });
    }

    res.json({
      success: true,
      data: book
    });
  } catch (error) {
    console.error('Get book error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching book',
      error: error.message
    });
  }
});

// GET /api/books/categories/list - Get all categories (public)
router.get('/categories/list', async (req, res) => {
  try {
    const categories = await Book.distinct('category', { status: 'Active' });
    res.json({
      success: true,
      data: categories.sort()
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching categories',
      error: error.message
    });
  }
});

// GET /api/books/featured/list - Get featured books (public)
router.get('/featured/list', async (req, res) => {
  try {
    const books = await Book.find({ 
      featured: true, 
      status: 'Active' 
    })
    .sort({ createdAt: -1 })
    .limit(8)
    .select('-__v');

    res.json({
      success: true,
      data: books
    });
  } catch (error) {
    console.error('Get featured books error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching featured books',
      error: error.message
    });
  }
});

// POST /api/books - Create new book (admin only)
router.post('/', 
  verifyToken, 
  checkPermission('books', 'create'),
  upload.single('coverImage'),
  async (req, res) => {
    try {
      const bookData = { ...req.body };
      
      if (req.file) {
        bookData.coverImage = `/uploads/${req.file.filename}`;
      }

      // Parse arrays and objects from form data
      if (bookData.tags && typeof bookData.tags === 'string') {
        bookData.tags = bookData.tags.split(',').map(tag => tag.trim());
      }

      if (bookData.images && typeof bookData.images === 'string') {
        bookData.images = bookData.images.split(',').map(img => img.trim());
      }

      const book = new Book(bookData);
      await book.save();

      res.status(201).json({
        success: true,
        message: 'Book created successfully',
        data: book
      });
    } catch (error) {
      console.error('Create book error:', error);
      res.status(400).json({
        success: false,
        message: 'Error creating book',
        error: error.message
      });
    }
  }
);

// PUT /api/books/:id - Update book (admin only)
router.put('/:id',
  verifyToken,
  checkPermission('books', 'update'),
  upload.single('coverImage'),
  async (req, res) => {
    try {
      const updateData = { ...req.body };
      
      if (req.file) {
        updateData.coverImage = `/uploads/${req.file.filename}`;
      }

      // Parse arrays and objects from form data
      if (updateData.tags && typeof updateData.tags === 'string') {
        updateData.tags = updateData.tags.split(',').map(tag => tag.trim());
      }

      if (updateData.images && typeof updateData.images === 'string') {
        updateData.images = updateData.images.split(',').map(img => img.trim());
      }

      const book = await Book.findByIdAndUpdate(
        req.params.id,
        updateData,
        { new: true, runValidators: true }
      );

      if (!book) {
        return res.status(404).json({
          success: false,
          message: 'Book not found'
        });
      }

      res.json({
        success: true,
        message: 'Book updated successfully',
        data: book
      });
    } catch (error) {
      console.error('Update book error:', error);
      res.status(400).json({
        success: false,
        message: 'Error updating book',
        error: error.message
      });
    }
  }
);

// DELETE /api/books/:id - Delete book (admin only)
router.delete('/:id',
  verifyToken,
  checkPermission('books', 'delete'),
  async (req, res) => {
    try {
      const book = await Book.findByIdAndDelete(req.params.id);

      if (!book) {
        return res.status(404).json({
          success: false,
          message: 'Book not found'
        });
      }

      res.json({
        success: true,
        message: 'Book deleted successfully'
      });
    } catch (error) {
      console.error('Delete book error:', error);
      res.status(500).json({
        success: false,
        message: 'Error deleting book',
        error: error.message
      });
    }
  }
);

// PATCH /api/books/:id/stock - Update book stock (admin only)
router.patch('/:id/stock',
  verifyToken,
  checkPermission('books', 'update'),
  async (req, res) => {
    try {
      const { stock } = req.body;

      if (stock < 0) {
        return res.status(400).json({
          success: false,
          message: 'Stock cannot be negative'
        });
      }

      const book = await Book.findByIdAndUpdate(
        req.params.id,
        { stock },
        { new: true, runValidators: true }
      );

      if (!book) {
        return res.status(404).json({
          success: false,
          message: 'Book not found'
        });
      }

      res.json({
        success: true,
        message: 'Stock updated successfully',
        data: { stock: book.stock, inStock: book.inStock }
      });
    } catch (error) {
      console.error('Update stock error:', error);
      res.status(400).json({
        success: false,
        message: 'Error updating stock',
        error: error.message
      });
    }
  }
);

module.exports = router;