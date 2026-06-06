import Vendor from '../models/Vendor.js';
import { logActivity } from '../utils/activityLogger.js';
import { createNotification } from '../utils/notificationService.js';

// @desc   Get all vendors with optional search/filter
// @route  GET /api/vendors
// @access Private
export const getVendors = async (req, res) => {
  try {
    // If user is Vendor, only return their own vendor doc
    if (req.user.role === 'Vendor') {
      if (!req.user.vendorId) {
        return res.status(200).json({ success: true, total: 0, vendors: [] });
      }
      const vendor = await Vendor.findById(req.user.vendorId);
      return res.status(200).json({ success: true, total: vendor ? 1 : 0, vendors: vendor ? [vendor] : [] });
    }

    const { search, status, page = 1, limit = 50 } = req.query;

    const query = {};
    if (status && status !== 'All') query.status = status;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
        { gstNumber: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [vendors, total] = await Promise.all([
      Vendor.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Vendor.countDocuments(query),
    ]);

    res.status(200).json({ success: true, total, vendors });
  } catch (error) {
    console.error('getVendors error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching vendors.' });
  }
};

// @desc   Get single vendor by ID
// @route  GET /api/vendors/:id
// @access Private
export const getVendorById = async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) return res.status(404).json({ success: false, message: 'Vendor not found.' });
    res.status(200).json({ success: true, vendor });
  } catch (error) {
    console.error('getVendorById error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc   Create a new vendor
// @route  POST /api/vendors
// @access Private (Admin, Procurement Officer)
export const createVendor = async (req, res) => {
  try {
    const { name, gstNumber, email, phone, address, category, rating, status } = req.body;

    // Validate required fields
    if (!name || !gstNumber || !email || !phone || !address || !category) {
      return res.status(400).json({
        success: false,
        message: 'All fields (name, gstNumber, email, phone, address, category) are required.',
      });
    }

    // Check uniqueness
    const existingVendor = await Vendor.findOne({ $or: [{ email }, { gstNumber }] });
    if (existingVendor) {
      return res.status(409).json({
        success: false,
        message: existingVendor.email === email
          ? 'A vendor with this email already exists.'
          : 'A vendor with this GST number already exists.',
      });
    }

    const vendor = await Vendor.create({
      name, gstNumber, email, phone, address, category,
      rating: rating ?? 0,
      status: status || 'Active',
    });

    await logActivity({
      userId: req.user.id,
      action: 'Created Vendor',
      entityType: 'Vendor',
      entityId: vendor._id,
      description: `Created vendor: ${vendor.name}`,
    });

    res.status(201).json({ success: true, message: 'Vendor created successfully.', vendor });
  } catch (error) {
    console.error('createVendor error:', error);
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(409).json({ success: false, message: `Duplicate value for field: ${field}.` });
    }
    res.status(500).json({ success: false, message: error.message || 'Server error.' });
  }
};

// @desc   Update a vendor
// @route  PUT /api/vendors/:id
// @access Private (Admin, Procurement Officer)
export const updateVendor = async (req, res) => {
  try {
    const { name, gstNumber, email, phone, address, category, rating, status } = req.body;

    // Get old vendor to detect status changes
    const oldVendor = await Vendor.findById(req.params.id);
    if (!oldVendor) return res.status(404).json({ success: false, message: 'Vendor not found.' });

    const vendor = await Vendor.findByIdAndUpdate(
      req.params.id,
      { name, gstNumber, email, phone, address, category, rating, status },
      { new: true, runValidators: true }
    );

    await logActivity({
      userId: req.user.id,
      action: 'Updated Vendor',
      entityType: 'Vendor',
      entityId: vendor._id,
      description: `Updated vendor: ${vendor.name}`,
    });

    // Notify vendor user on status change
    if (oldVendor.status !== status && vendor.associatedUser) {
      await createNotification({
        userId: vendor.associatedUser,
        title: 'Vendor Status Updated',
        message: `Your vendor status has been changed from '${oldVendor.status}' to '${status}'.`,
        type: 'System',
      });
    }

    res.status(200).json({ success: true, message: 'Vendor updated successfully.', vendor });
  } catch (error) {
    console.error('updateVendor error:', error);
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(409).json({ success: false, message: `Duplicate value for field: ${field}.` });
    }
    res.status(500).json({ success: false, message: error.message || 'Server error.' });
  }
};

// @desc   Delete a vendor
// @route  DELETE /api/vendors/:id
// @access Private (Admin only)
export const deleteVendor = async (req, res) => {
  try {
    // Double-check: only Admin can delete
    if (req.user.role !== 'Admin') {
      return res.status(403).json({ success: false, message: 'Only Admin can delete vendors.' });
    }

    const vendor = await Vendor.findByIdAndDelete(req.params.id);
    if (!vendor) return res.status(404).json({ success: false, message: 'Vendor not found.' });

    await logActivity({
      userId: req.user.id,
      action: 'Deleted Vendor',
      entityType: 'Vendor',
      entityId: vendor._id,
      description: `Deleted vendor: ${vendor.name}`,
    });

    res.status(200).json({ success: true, message: 'Vendor deleted successfully.' });
  } catch (error) {
    console.error('deleteVendor error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};
