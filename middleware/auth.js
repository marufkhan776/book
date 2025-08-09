const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');

// Middleware to verify JWT token
const verifyToken = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '') || 
                  req.cookies?.adminToken;

    if (!token) {
      return res.status(401).json({ 
        message: 'Access denied. No token provided.' 
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const admin = await Admin.findById(decoded.adminId);

    if (!admin) {
      return res.status(401).json({ 
        message: 'Invalid token. Admin not found.' 
      });
    }

    if (!admin.isActive) {
      return res.status(401).json({ 
        message: 'Account is deactivated.' 
      });
    }

    if (admin.isLocked) {
      return res.status(401).json({ 
        message: 'Account is temporarily locked.' 
      });
    }

    req.admin = admin;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(401).json({ 
      message: 'Invalid token.' 
    });
  }
};

// Middleware to check specific permissions
const checkPermission = (resource, action) => {
  return (req, res, next) => {
    if (!req.admin) {
      return res.status(401).json({ 
        message: 'Authentication required.' 
      });
    }

    if (!req.admin.hasPermission(resource, action)) {
      return res.status(403).json({ 
        message: `Access denied. You don't have permission to ${action} ${resource}.` 
      });
    }

    next();
  };
};

// Middleware to check if user is super admin
const requireSuperAdmin = (req, res, next) => {
  if (!req.admin) {
    return res.status(401).json({ 
      message: 'Authentication required.' 
    });
  }

  if (req.admin.role !== 'Super Admin') {
    return res.status(403).json({ 
      message: 'Access denied. Super Admin role required.' 
    });
  }

  next();
};

module.exports = {
  verifyToken,
  checkPermission,
  requireSuperAdmin
};