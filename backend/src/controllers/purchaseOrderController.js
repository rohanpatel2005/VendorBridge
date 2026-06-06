import PurchaseOrder from '../models/PurchaseOrder.js';
import Quotation from '../models/Quotation.js';
import RFQ from '../models/RFQ.js';
import Vendor from '../models/Vendor.js';
import ApprovalRequest from '../models/ApprovalRequest.js';
import { logActivity } from '../utils/activityLogger.js';
import { createNotification } from '../utils/notificationService.js';

const generatePONumber = async () => {
  const year = new Date().getFullYear();
  const latest = await PurchaseOrder.findOne({ poNumber: { $regex: `^PO-${year}-` } })
    .sort({ poNumber: -1 });
  let nextNum = 1;
  if (latest) {
    const parts = latest.poNumber.split('-');
    nextNum = parseInt(parts[2], 10) + 1;
  }
  return `PO-${year}-${String(nextNum).padStart(4, '0')}`;
};

// @desc    Get all Purchase Orders
// @route   GET /api/purchase-orders
// @access  Private
export const getPurchaseOrders = async (req, res) => {
  try {
    let query = {};

    // Vendor sees only their own POs
    if (req.user.role === 'Vendor') {
      if (!req.user.vendorId) {
        return res.status(403).json({ success: false, message: 'Vendor profile not linked.' });
      }
      query.vendorId = req.user.vendorId;
    }

    const pos = await PurchaseOrder.find(query)
      .populate('vendorId', 'name email phone')
      .populate('rfqId', 'title')
      .populate('quotationId', 'pricePerUnit totalAmount')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, total: pos.length, pos });
  } catch (error) {
    console.error('[getPurchaseOrders] error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching POs.' });
  }
};

// @desc    Get single Purchase Order by ID
// @route   GET /api/purchase-orders/:id
// @access  Private
export const getPurchaseOrderById = async (req, res) => {
  try {
    const po = await PurchaseOrder.findById(req.params.id)
      .populate('vendorId', 'name email phone')
      .populate('rfqId', 'title')
      .populate('quotationId', 'pricePerUnit totalAmount');

    if (!po) return res.status(404).json({ success: false, message: 'Purchase Order not found.' });

    // Vendor can only see own POs
    if (req.user.role === 'Vendor' && String(po.vendorId._id) !== String(req.user.vendorId)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    res.status(200).json({ success: true, po });
  } catch (error) {
    console.error('[getPurchaseOrderById] error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Generate PO from Approved Quotation
// @route   POST /api/purchase-orders
// @access  Private (Procurement Officer)
export const createPurchaseOrder = async (req, res) => {
  try {
    const { quotationId } = req.body;

    if (!quotationId) {
      return res.status(400).json({ success: false, message: 'quotationId is required.' });
    }

    const quotation = await Quotation.findById(quotationId);
    if (!quotation) {
      return res.status(404).json({ success: false, message: 'Quotation not found.' });
    }

    if (quotation.status !== 'approved') {
      return res.status(400).json({ success: false, message: 'Can only generate PO for an approved quotation.' });
    }

    // Verify approval exists and is approved
    const approval = await ApprovalRequest.findOne({ quotationId: quotation._id, status: 'Approved' });
    if (!approval) {
      return res.status(400).json({ success: false, message: 'No approved approval request found for this quotation.' });
    }

    // Check if PO already exists for this quotation
    const existingPO = await PurchaseOrder.findOne({ quotationId });
    if (existingPO) {
      return res.status(400).json({ success: false, message: 'Purchase Order already exists for this quotation.' });
    }

    const rfq = await RFQ.findById(quotation.rfq);
    if (!rfq) {
      return res.status(404).json({ success: false, message: 'Associated RFQ not found.' });
    }

    const poNumber = await generatePONumber();

    // Map RFQ productItems to PO items
    const items = rfq.productItems.map(item => ({
      name: item.name,
      quantity: item.quantity,
      price: quotation.pricePerUnit,
    }));

    const po = await PurchaseOrder.create({
      poNumber,
      vendorId: quotation.vendor,
      rfqId: rfq._id,
      quotationId: quotation._id,
      items,
      totalAmount: quotation.totalAmount,
      status: 'Sent',
      createdBy: req.user.id,
    });

    // Update RFQ Status
    rfq.status = 'PO Generated';
    await rfq.save();

    await logActivity({
      userId: req.user.id,
      action: 'Generated Purchase Order',
      entityType: 'PurchaseOrder',
      entityId: po._id,
      description: `PO ${poNumber} generated for RFQ: ${rfq.title}`,
    });

    // Notify vendor
    const vendor = await Vendor.findById(quotation.vendor);
    if (vendor && vendor.associatedUser) {
      await createNotification({
        userId: vendor.associatedUser,
        title: 'New Purchase Order',
        message: `Purchase Order ${poNumber} has been generated for your quotation.`,
        type: 'PurchaseOrder',
      });
    }

    res.status(201).json({ success: true, message: 'Purchase Order generated and sent to vendor.', po });
  } catch (error) {
    console.error('[createPurchaseOrder] error:', error);
    res.status(500).json({ success: false, message: 'Server error generating PO.' });
  }
};

// @desc    Update PO Status
// @route   PATCH /api/purchase-orders/:id/status
// @access  Private
export const updatePurchaseOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const po = await PurchaseOrder.findById(req.params.id);

    if (!po) return res.status(404).json({ success: false, message: 'Purchase Order not found' });

    // RBAC logic
    if (req.user.role === 'Vendor') {
      if (String(po.vendorId) !== String(req.user.vendorId)) {
        return res.status(403).json({ success: false, message: 'Unauthorized.' });
      }
      if (!['Acknowledged', 'Completed'].includes(status)) {
        return res.status(400).json({ success: false, message: 'Vendors can only Acknowledge or Complete POs.' });
      }
    }

    po.status = status;
    await po.save();

    // Update vendor stats on Completed
    if (status === 'Completed') {
      await Vendor.findByIdAndUpdate(po.vendorId, {
        $inc: { completedOrders: 1, totalOrders: 1 },
      });
    }

    await logActivity({
      userId: req.user.id,
      action: `Updated PO Status to ${status}`,
      entityType: 'PurchaseOrder',
      entityId: po._id,
      description: `PO ${po.poNumber} status updated to ${status}`,
    });

    // Notify relevant users
    if (req.user.role === 'Vendor') {
      // Notify PO creator
      await createNotification({
        userId: po.createdBy,
        title: 'PO Status Updated',
        message: `Purchase Order ${po.poNumber} has been ${status.toLowerCase()} by the vendor.`,
        type: 'PurchaseOrder',
      });
    } else {
      // Notify vendor
      const vendor = await Vendor.findById(po.vendorId);
      if (vendor && vendor.associatedUser) {
        await createNotification({
          userId: vendor.associatedUser,
          title: 'PO Status Updated',
          message: `Purchase Order ${po.poNumber} status has been updated to ${status}.`,
          type: 'PurchaseOrder',
        });
      }
    }

    res.status(200).json({ success: true, message: `PO status updated to ${status}.`, po });
  } catch (error) {
    console.error('[updatePurchaseOrderStatus] error:', error);
    res.status(500).json({ success: false, message: 'Server error updating PO.' });
  }
};
