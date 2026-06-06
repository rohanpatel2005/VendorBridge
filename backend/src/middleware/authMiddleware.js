import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Middleware to authenticate JWT access tokens
export const authenticateToken = async (req, res, next) => {
  let token;

  // Check Authorization header for Bearer token
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    
    // Attach user information to request
    req.user = {
      id: decoded.id,
      role: decoded.role,
      vendorId: decoded.vendorId || null,
    };
    
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Access token expired.' });
    }
    return res.status(403).json({ success: false, message: 'Invalid access token.' });
  }
};

// Generic Middleware to authorize specific roles (RBAC)
export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Role (${req.user?.role || 'Guest'}) is not authorized to access this resource.`,
      });
    }
    next();
  };
};

export const vendorAccessCheck = async (req, res, next) => {
  try {
    if (req.user.role !== 'Vendor') return next();
    const rfqId = req.params.rfqId || req.params.id || req.body.rfqId || req.body.rfq;
    if (!rfqId) return next();
    const RFQ = (await import('../models/RFQ.js')).default;
    const rfq = await RFQ.findById(rfqId);
    if (!rfq) return res.status(404).json({ message: 'RFQ not found' });
    const vendorId = req.user.vendorId;
    if (!vendorId || !rfq.assignedVendors.some(v => v.toString() === vendorId.toString())) {
      return res.status(403).json({ message: 'You are not assigned to this RFQ' });
    }
    next();
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
