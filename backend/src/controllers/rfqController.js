import RFQ from '../models/RFQ.js';
import Vendor from '../models/Vendor.js';
import { logActivity } from '../utils/activityLogger.js';
import { createNotification, notifyUsers } from '../utils/notificationService.js';

// @desc   Get all RFQs with optional search/filter
// @route  GET /api/rfqs
// @access Private
export const getRFQs = async (req, res) => {
  try {
    const { search, status, page = 1, limit = 50 } = req.query;

    const query = {};
    if (status && status !== 'All') query.status = status;
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    // Role-based data security: Vendors only see assigned, non-draft RFQs
    if (req.user.role === 'Vendor') {
      if (!req.user.vendorId) {
        return res.status(200).json({ success: true, total: 0, rfqs: [] });
      }
      query.assignedVendors = req.user.vendorId;
      if (!query.status || query.status === 'All') {
        query.status = { $ne: 'Draft' };
      }
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [rfqs, total] = await Promise.all([
      RFQ.find(query)
        .populate('createdBy', 'name email role')
        .populate('assignedVendors', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      RFQ.countDocuments(query),
    ]);

    res.status(200).json({ success: true, total, rfqs });
  } catch (error) {
    console.error('getRFQs error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching RFQs.' });
  }
};

// @desc   Get single RFQ by ID
// @route  GET /api/rfqs/:id
// @access Private
export const getRFQById = async (req, res) => {
  try {
    const rfq = await RFQ.findById(req.params.id)
      .populate('createdBy', 'name email role')
      .populate('assignedVendors', 'name email');
    if (!rfq) return res.status(404).json({ success: false, message: 'RFQ not found.' });

    // Data-level security check
    if (req.user.role === 'Vendor') {
      const isAssigned = rfq.assignedVendors.some(v => v._id.toString() === req.user.vendorId?.toString());
      if (!isAssigned || rfq.status === 'Draft') {
        return res.status(403).json({ success: false, message: 'Access denied to this RFQ.' });
      }
    }

    res.status(200).json({ success: true, rfq });
  } catch (error) {
    console.error('getRFQById error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc   Create a new RFQ
// @route  POST /api/rfqs
// @access Private (Procurement Officer)
export const createRFQ = async (req, res) => {
  try {
    const { title, description, quantity, deadline, status, items } = req.body;

    if (!title || !quantity || !deadline) {
      return res.status(400).json({
        success: false,
        message: 'Title, quantity and deadline are required.',
      });
    }

    // Build productItems from the simple items array sent by frontend
    const productItems = Array.isArray(items)
      ? items.map((item) => ({
          name: typeof item === 'string' ? item : item.name,
          quantity: typeof item === 'string' ? 1 : (item.quantity || 1),
          unit: typeof item === 'string' ? 'pcs' : (item.unit || 'pcs'),
        }))
      : [];

    const rfq = await RFQ.create({
      title,
      description,
      quantity: Number(quantity),
      deadline: new Date(deadline),
      status: status || 'Draft',
      createdBy: req.user.id,
      productItems,
    });

    // Populate before sending back
    await rfq.populate('createdBy', 'name email role');

    await logActivity({
      userId: req.user.id,
      action: 'Created RFQ',
      entityType: 'RFQ',
      entityId: rfq._id,
      description: `Created RFQ: ${rfq.title}`,
    });

    res.status(201).json({ success: true, message: 'RFQ created successfully.', rfq });
  } catch (error) {
    console.error('createRFQ error:', error);
    res.status(500).json({ success: false, message: error.message || 'Server error.' });
  }
};

// @desc   Update an RFQ
// @route  PUT /api/rfqs/:id
// @access Private (Procurement Officer)
export const updateRFQ = async (req, res) => {
  try {
    const { title, description, quantity, deadline, status, items } = req.body;

    const productItems = Array.isArray(items)
      ? items.map((item) => ({
          name: typeof item === 'string' ? item : item.name,
          quantity: typeof item === 'string' ? 1 : (item.quantity || 1),
          unit: typeof item === 'string' ? 'pcs' : (item.unit || 'pcs'),
        }))
      : undefined;

    const updateData = {
      title, description,
      quantity: quantity ? Number(quantity) : undefined,
      deadline: deadline ? new Date(deadline) : undefined,
      status,
    };
    if (productItems !== undefined) updateData.productItems = productItems;

    // Remove undefined keys
    Object.keys(updateData).forEach((k) => updateData[k] === undefined && delete updateData[k]);

    const rfq = await RFQ.findByIdAndUpdate(req.params.id, updateData, { new: true, runValidators: true })
      .populate('createdBy', 'name email role')
      .populate('assignedVendors', 'name email');

    if (!rfq) return res.status(404).json({ success: false, message: 'RFQ not found.' });

    await logActivity({
      userId: req.user.id,
      action: 'Updated RFQ',
      entityType: 'RFQ',
      entityId: rfq._id,
      description: `Updated RFQ: ${rfq.title}`,
    });

    res.status(200).json({ success: true, message: 'RFQ updated successfully.', rfq });
  } catch (error) {
    console.error('updateRFQ error:', error);
    res.status(500).json({ success: false, message: error.message || 'Server error.' });
  }
};

// @desc   Delete an RFQ
// @route  DELETE /api/rfqs/:id
// @access Private (Procurement Officer)
export const deleteRFQ = async (req, res) => {
  try {
    const rfq = await RFQ.findById(req.params.id);
    if (!rfq) return res.status(404).json({ success: false, message: 'RFQ not found.' });

    // Only allow deletion of Draft RFQs
    if (rfq.status !== 'Draft') {
      return res.status(400).json({ success: false, message: 'Only Draft RFQs can be deleted.' });
    }

    await RFQ.findByIdAndDelete(req.params.id);

    await logActivity({
      userId: req.user.id,
      action: 'Deleted RFQ',
      entityType: 'RFQ',
      entityId: rfq._id,
      description: `Deleted RFQ: ${rfq.title}`,
    });

    res.status(200).json({ success: true, message: 'RFQ deleted successfully.' });
  } catch (error) {
    console.error('deleteRFQ error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc   Assign vendors to an RFQ
// @route  POST /api/rfqs/:id/assign-vendors
// @access Private (Procurement Officer)
export const assignVendors = async (req, res) => {
  try {
    const { vendorIds } = req.body;

    if (!Array.isArray(vendorIds) || vendorIds.length === 0) {
      return res.status(400).json({ success: false, message: 'vendorIds array is required.' });
    }

    const rfq = await RFQ.findByIdAndUpdate(
      req.params.id,
      { assignedVendors: vendorIds },
      { new: true, runValidators: true }
    ).populate('assignedVendors', 'name email');

    if (!rfq) return res.status(404).json({ success: false, message: 'RFQ not found.' });

    // Notify assigned vendor users
    const vendors = await Vendor.find({ _id: { $in: vendorIds } }).select('associatedUser name');
    for (const vendor of vendors) {
      if (vendor.associatedUser) {
        await createNotification({
          userId: vendor.associatedUser,
          title: 'Assigned to RFQ',
          message: `You have been assigned to RFQ: ${rfq.title}`,
          type: 'RFQ',
        });
      }
    }

    await logActivity({
      userId: req.user.id,
      action: 'Assigned Vendors to RFQ',
      entityType: 'RFQ',
      entityId: rfq._id,
      description: `Assigned ${vendorIds.length} vendor(s) to RFQ: ${rfq.title}`,
    });

    res.status(200).json({ success: true, message: 'Vendors assigned successfully.', rfq });
  } catch (error) {
    console.error('assignVendors error:', error);
    res.status(500).json({ success: false, message: error.message || 'Server error.' });
  }
};

// @desc   Publish an RFQ
// @route  POST /api/rfqs/:id/publish
// @access Private (Procurement Officer)
export const publishRFQ = async (req, res) => {
  try {
    const rfq = await RFQ.findById(req.params.id);
    if (!rfq) return res.status(404).json({ success: false, message: 'RFQ not found.' });

    if (!rfq.assignedVendors || rfq.assignedVendors.length === 0) {
      return res.status(400).json({ success: false, message: 'RFQ must have at least one assigned vendor before publishing.' });
    }

    rfq.status = 'Published';
    await rfq.save();

    // Notify all assigned vendor users
    const vendors = await Vendor.find({ _id: { $in: rfq.assignedVendors } }).select('associatedUser name');
    for (const vendor of vendors) {
      if (vendor.associatedUser) {
        await createNotification({
          userId: vendor.associatedUser,
          title: 'RFQ Published',
          message: `RFQ '${rfq.title}' has been published. Please submit your quotation.`,
          type: 'RFQ',
        });
      }
    }

    await logActivity({
      userId: req.user.id,
      action: 'Published RFQ',
      entityType: 'RFQ',
      entityId: rfq._id,
      description: `Published RFQ: ${rfq.title}`,
    });

    res.status(200).json({ success: true, message: 'RFQ published successfully.', rfq });
  } catch (error) {
    console.error('publishRFQ error:', error);
    res.status(500).json({ success: false, message: error.message || 'Server error.' });
  }
};
