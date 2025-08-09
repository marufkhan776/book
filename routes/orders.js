const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Book = require('../models/Book');
const { verifyToken, checkPermission } = require('../middleware/auth');

// POST /api/orders - Create new order (public)
router.post('/', async (req, res) => {
  try {
    const { customer, items, deliveryInstructions } = req.body;

    // Validate required fields
    if (!customer || !customer.name || !customer.phone || !customer.address) {
      return res.status(400).json({
        success: false,
        message: 'Customer information is required'
      });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Order items are required'
      });
    }

    // Verify all books exist and calculate pricing
    const orderItems = [];
    let subtotal = 0;

    for (const item of items) {
      const book = await Book.findById(item.bookId);
      
      if (!book) {
        return res.status(404).json({
          success: false,
          message: `Book with ID ${item.bookId} not found`
        });
      }

      if (book.status !== 'Active') {
        return res.status(400).json({
          success: false,
          message: `Book "${book.title}" is not available`
        });
      }

      // Check stock for physical books
      if ((book.bookType === 'Physical' || book.bookType === 'Both') && item.bookType === 'Physical') {
        if (book.stock < item.quantity) {
          return res.status(400).json({
            success: false,
            message: `Insufficient stock for "${book.title}". Available: ${book.stock}, Requested: ${item.quantity}`
          });
        }
      }

      const itemPrice = book.discountedPrice || book.price;
      const itemTotal = itemPrice * item.quantity;
      subtotal += itemTotal;

      orderItems.push({
        book: book._id,
        title: book.title,
        author: book.author,
        price: itemPrice,
        quantity: item.quantity,
        bookType: item.bookType || 'Physical',
        coverImage: book.coverImage
      });
    }

    // Calculate delivery charge (free for orders above 1000 BDT or eBooks only)
    const hasPhysicalBooks = orderItems.some(item => item.bookType === 'Physical');
    let deliveryCharge = 0;
    
    if (hasPhysicalBooks && subtotal < 1000) {
      // Different delivery charges based on location
      const city = customer.address.city.toLowerCase();
      if (city === 'dhaka') {
        deliveryCharge = 60;
      } else {
        deliveryCharge = 120;
      }
    }

    const total = subtotal + deliveryCharge;

    // Create order
    const orderData = {
      customer,
      items: orderItems,
      subtotal,
      deliveryCharge,
      total,
      deliveryInstructions
    };

    const order = new Order(orderData);
    await order.save();

    // Update stock for physical books
    for (const item of orderItems) {
      if (item.bookType === 'Physical') {
        await Book.findByIdAndUpdate(
          item.book,
          { $inc: { stock: -item.quantity } }
        );
      }
    }

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      data: {
        orderNumber: order.orderNumber,
        orderId: order._id,
        total: order.total,
        estimatedDelivery: order.estimatedDelivery
      }
    });
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({
      success: false,
      message: 'Error placing order',
      error: error.message
    });
  }
});

// GET /api/orders/:orderNumber - Get order by order number (public)
router.get('/:orderNumber', async (req, res) => {
  try {
    const order = await Order.findOne({ 
      orderNumber: req.params.orderNumber 
    }).populate('items.book', 'title author coverImage');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    res.json({
      success: true,
      data: order
    });
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching order',
      error: error.message
    });
  }
});

// GET /api/orders/customer/:phone - Get orders by customer phone (public)
router.get('/customer/:phone', async (req, res) => {
  try {
    const orders = await Order.find({ 
      'customer.phone': req.params.phone 
    })
    .sort({ createdAt: -1 })
    .populate('items.book', 'title author coverImage')
    .select('-adminNotes');

    res.json({
      success: true,
      data: orders
    });
  } catch (error) {
    console.error('Get customer orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching orders',
      error: error.message
    });
  }
});

// Admin Routes - Get all orders
router.get('/',
  verifyToken,
  checkPermission('orders', 'read'),
  async (req, res) => {
    try {
      const {
        page = 1,
        limit = 20,
        status,
        paymentStatus,
        search,
        sortBy = 'createdAt',
        sortOrder = 'desc',
        startDate,
        endDate
      } = req.query;

      // Build filter object
      const filter = {};

      if (status && status !== 'all') {
        filter.status = status;
      }

      if (paymentStatus && paymentStatus !== 'all') {
        filter.paymentStatus = paymentStatus;
      }

      if (search) {
        filter.$or = [
          { orderNumber: { $regex: search, $options: 'i' } },
          { 'customer.name': { $regex: search, $options: 'i' } },
          { 'customer.phone': { $regex: search, $options: 'i' } },
          { 'customer.email': { $regex: search, $options: 'i' } }
        ];
      }

      if (startDate || endDate) {
        filter.createdAt = {};
        if (startDate) filter.createdAt.$gte = new Date(startDate);
        if (endDate) filter.createdAt.$lte = new Date(endDate);
      }

      // Build sort object
      const sort = {};
      sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

      const options = {
        page: parseInt(page),
        limit: parseInt(limit)
      };

      const orders = await Order.find(filter)
        .sort(sort)
        .limit(options.limit)
        .skip((options.page - 1) * options.limit)
        .populate('items.book', 'title author');

      const total = await Order.countDocuments(filter);
      const totalPages = Math.ceil(total / options.limit);

      res.json({
        success: true,
        data: {
          orders,
          pagination: {
            currentPage: options.page,
            totalPages,
            totalOrders: total,
            hasNext: options.page < totalPages,
            hasPrev: options.page > 1
          }
        }
      });
    } catch (error) {
      console.error('Get admin orders error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching orders',
        error: error.message
      });
    }
  }
);

// Admin Routes - Update order status
router.patch('/:id/status',
  verifyToken,
  checkPermission('orders', 'update'),
  async (req, res) => {
    try {
      const { status, note, trackingNumber, adminNotes } = req.body;

      const updateData = { status };
      
      if (trackingNumber) updateData.trackingNumber = trackingNumber;
      if (adminNotes) updateData.adminNotes = adminNotes;
      if (status === 'Delivered') updateData.actualDelivery = new Date();

      const order = await Order.findByIdAndUpdate(
        req.params.id,
        updateData,
        { new: true, runValidators: true }
      );

      if (!order) {
        return res.status(404).json({
          success: false,
          message: 'Order not found'
        });
      }

      res.json({
        success: true,
        message: 'Order status updated successfully',
        data: order
      });
    } catch (error) {
      console.error('Update order status error:', error);
      res.status(400).json({
        success: false,
        message: 'Error updating order status',
        error: error.message
      });
    }
  }
);

// Admin Routes - Update payment status
router.patch('/:id/payment',
  verifyToken,
  checkPermission('orders', 'update'),
  async (req, res) => {
    try {
      const { paymentStatus } = req.body;

      const order = await Order.findByIdAndUpdate(
        req.params.id,
        { paymentStatus },
        { new: true, runValidators: true }
      );

      if (!order) {
        return res.status(404).json({
          success: false,
          message: 'Order not found'
        });
      }

      res.json({
        success: true,
        message: 'Payment status updated successfully',
        data: { paymentStatus: order.paymentStatus }
      });
    } catch (error) {
      console.error('Update payment status error:', error);
      res.status(400).json({
        success: false,
        message: 'Error updating payment status',
        error: error.message
      });
    }
  }
);

// Admin Routes - Get order statistics
router.get('/stats/dashboard',
  verifyToken,
  checkPermission('orders', 'read'),
  async (req, res) => {
    try {
      const today = new Date();
      const startOfDay = new Date(today.setHours(0, 0, 0, 0));
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

      const stats = await Promise.all([
        // Total orders
        Order.countDocuments(),
        // Today's orders
        Order.countDocuments({ createdAt: { $gte: startOfDay } }),
        // This month's orders
        Order.countDocuments({ createdAt: { $gte: startOfMonth } }),
        // Pending orders
        Order.countDocuments({ status: 'Pending' }),
        // Total revenue
        Order.aggregate([
          { $match: { paymentStatus: 'Paid' } },
          { $group: { _id: null, total: { $sum: '$total' } } }
        ]),
        // Monthly revenue
        Order.aggregate([
          { 
            $match: { 
              paymentStatus: 'Paid',
              createdAt: { $gte: startOfMonth }
            }
          },
          { $group: { _id: null, total: { $sum: '$total' } } }
        ])
      ]);

      res.json({
        success: true,
        data: {
          totalOrders: stats[0],
          todayOrders: stats[1],
          monthlyOrders: stats[2],
          pendingOrders: stats[3],
          totalRevenue: stats[4][0]?.total || 0,
          monthlyRevenue: stats[5][0]?.total || 0
        }
      });
    } catch (error) {
      console.error('Get order stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching order statistics',
        error: error.message
      });
    }
  }
);

module.exports = router;