import Quotation from '../models/Quotation.js';
import RFQ from '../models/RFQ.js';
import User from '../models/User.js';
import { logActivity } from '../utils/activityLogger.js';
import { createNotification, notifyUsers } from '../utils/notificationService.js';

// @desc   Get all quotations
// @route  GET /api/quotations
// @access Private
export const getQuotations = async (req, res) => {
  try {
    const { rfqId } = req.query;
    let query = {};

    if (rfqId) query.rfq = rfqId;

    // Vendor sees only own quotations
    if (req.user.role === 'Vendor') {
      if (!req.user.vendorId) return res.status(200).json({ success: true, quotations: [] });
      query.vendor = req.user.vendorId;
    }

    const quotations = await Quotation.find(query)
      .populate('rfq', 'title status deadline')
      .populate('vendor', 'name email rating')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, total: quotations.length, quotations });
  } catch (error) {
    console.error('getQuotations error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc   Get single quotation by ID
// @route  GET /api/quotations/:id
// @access Private
export const getQuotationById = async (req, res) => {
  try {
    const quotation = await Quotation.findById(req.params.id)
      .populate('rfq', 'title status deadline')
      .populate('vendor', 'name email rating');

    if (!quotation) return res.status(404).json({ success: false, message: 'Quotation not found.' });

    // Vendor can only see own quotations
    if (req.user.role === 'Vendor' && String(quotation.vendor._id) !== String(req.user.vendorId)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    res.status(200).json({ success: true, quotation });
  } catch (error) {
    console.error('getQuotationById error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc   Submit a new quotation (Vendor only)
// @route  POST /api/quotations
// @access Private (Vendor)
export const submitQuotation = async (req, res) => {
  try {
    const { rfq: rfqId, pricePerUnit, quantity, deliveryDays, taxAmount, totalAmount, notes, attachments, status } = req.body;

    if (!req.user.vendorId) {
      return res.status(403).json({ success: false, message: 'Only vendors can submit quotations.' });
    }

    // Verify RFQ exists
    const rfq = await RFQ.findById(rfqId);
    if (!rfq) {
      return res.status(404).json({ success: false, message: 'RFQ not found.' });
    }

    // Validate vendor is assigned
    const isAssigned = rfq.assignedVendors.some(v => v.toString() === req.user.vendorId.toString());
    if (!isAssigned) {
      return res.status(403).json({ success: false, message: 'You are not assigned to this RFQ.' });
    }

    // Verify deadline hasn't passed
    if (new Date(rfq.deadline) < new Date()) {
      return res.status(400).json({ success: false, message: 'RFQ deadline has passed.' });
    }

    // Check RFQ is in a valid state for submissions
    if (rfq.status === 'Draft' || rfq.status === 'Approved' || rfq.status === 'Rejected' || rfq.status === 'PO Generated' || rfq.status === 'Invoice Generated') {
      return res.status(400).json({ success: false, message: `Cannot submit quotation. RFQ status is ${rfq.status}.` });
    }

    // Check for existing submission
    const existing = await Quotation.findOne({ rfq: rfqId, vendor: req.user.vendorId });

    // If draft, allow editing; if submitted/recommended/approved/rejected, prevent duplicate
    if (existing && existing.status !== 'draft') {
      return res.status(400).json({ success: false, message: 'You have already submitted a quotation for this RFQ.' });
    }

    // If editing a draft, update it
    if (existing && existing.status === 'draft') {
      existing.pricePerUnit = Number(pricePerUnit);
      existing.quantity = Number(quantity);
      existing.deliveryDays = Number(deliveryDays);
      existing.taxAmount = Number(taxAmount || 0);
      existing.totalAmount = Number(totalAmount);
      existing.notes = notes;
      existing.attachments = attachments || [];

      if (status === 'submitted') {
        existing.status = 'submitted';
        existing.submittedAt = new Date();
      }

      await existing.save();

      // Update RFQ status if submitting
      if (status === 'submitted' && rfq.status === 'Published') {
        rfq.status = 'Quotation Received';
        await rfq.save();
      }

      await logActivity({
        userId: req.user.id,
        action: status === 'submitted' ? 'Submitted Quotation' : 'Updated Draft Quotation',
        entityType: 'Quotation',
        entityId: existing._id,
        description: `${status === 'submitted' ? 'Submitted' : 'Updated draft'} quotation for RFQ: ${rfq.title}`,
      });

      if (status === 'submitted') {
        await notifyUsers({
          roles: ['Procurement Officer'],
          title: 'New Quotation Received',
          message: `A quotation has been submitted for RFQ: ${rfq.title}`,
          type: 'RFQ',
        });
      }

      return res.status(200).json({ success: true, message: 'Quotation updated successfully.', quotation: existing });
    }

    // Create new quotation
    const quotation = await Quotation.create({
      rfq: rfqId,
      vendor: req.user.vendorId,
      pricePerUnit: Number(pricePerUnit),
      quantity: Number(quantity),
      deliveryDays: Number(deliveryDays),
      taxAmount: Number(taxAmount || 0),
      totalAmount: Number(totalAmount),
      notes,
      attachments: attachments || [],
      submittedBy: req.user.id,
      status: status === 'submitted' ? 'submitted' : 'draft',
      submittedAt: status === 'submitted' ? new Date() : undefined,
    });

    // Auto-transition RFQ if it was Published
    if (status === 'submitted' && rfq.status === 'Published') {
      rfq.status = 'Quotation Received';
      await rfq.save();
    }

    await logActivity({
      userId: req.user.id,
      action: status === 'submitted' ? 'Submitted Quotation' : 'Created Draft Quotation',
      entityType: 'Quotation',
      entityId: quotation._id,
      description: `${status === 'submitted' ? 'Submitted' : 'Saved draft'} quotation for RFQ: ${rfq.title}`,
    });

    if (status === 'submitted') {
      await notifyUsers({
        roles: ['Procurement Officer'],
        title: 'New Quotation Received',
        message: `A quotation has been submitted for RFQ: ${rfq.title}`,
        type: 'RFQ',
      });
    }

    res.status(201).json({ success: true, message: 'Quotation submitted successfully.', quotation });
  } catch (error) {
    console.error('submitQuotation error:', error);
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// @desc   Update a quotation (Vendor only)
// @route  PUT /api/quotations/:id
// @access Private (Vendor)
export const updateQuotation = async (req, res) => {
  try {
    const quotation = await Quotation.findById(req.params.id);
    if (!quotation) return res.status(404).json({ success: false, message: 'Quotation not found.' });

    // Vendor can only update own quotations
    if (String(quotation.vendor) !== String(req.user.vendorId)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    // Can only update if draft or submitted and deadline hasn't passed
    if (!['draft', 'submitted'].includes(quotation.status)) {
      return res.status(400).json({ success: false, message: 'Cannot update quotation with current status.' });
    }

    const rfq = await RFQ.findById(quotation.rfq);
    if (rfq && new Date(rfq.deadline) < new Date()) {
      return res.status(400).json({ success: false, message: 'RFQ deadline has passed. Cannot update quotation.' });
    }

    const { pricePerUnit, quantity, deliveryDays, taxAmount, totalAmount, notes, attachments } = req.body;
    if (pricePerUnit !== undefined) quotation.pricePerUnit = Number(pricePerUnit);
    if (quantity !== undefined) quotation.quantity = Number(quantity);
    if (deliveryDays !== undefined) quotation.deliveryDays = Number(deliveryDays);
    if (taxAmount !== undefined) quotation.taxAmount = Number(taxAmount);
    if (totalAmount !== undefined) quotation.totalAmount = Number(totalAmount);
    if (notes !== undefined) quotation.notes = notes;
    if (attachments !== undefined) quotation.attachments = attachments;

    await quotation.save();

    await logActivity({
      userId: req.user.id,
      action: 'Updated Quotation',
      entityType: 'Quotation',
      entityId: quotation._id,
      description: `Updated quotation for RFQ: ${rfq?.title || 'Unknown'}`,
    });

    res.status(200).json({ success: true, message: 'Quotation updated successfully.', quotation });
  } catch (error) {
    console.error('updateQuotation error:', error);
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// @desc   Compare quotations for an RFQ
// @route  GET /api/quotations/rfq/:rfqId/compare
// @access Private (Procurement Officer)
export const compareQuotations = async (req, res) => {
  try {
    const quotations = await Quotation.find({ rfq: req.params.rfqId })
      .populate('vendor', 'name email rating category')
      .sort({ totalAmount: 1 });

    res.status(200).json({ success: true, total: quotations.length, quotations });
  } catch (error) {
    console.error('compareQuotations error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc   Recommend a quotation
// @route  POST /api/quotations/:id/recommend
// @access Private (Procurement Officer)
export const recommendQuotation = async (req, res) => {
  try {
    const quotation = await Quotation.findById(req.params.id);
    if (!quotation) return res.status(404).json({ success: false, message: 'Quotation not found.' });

    // Reset any other recommended quotation for the same RFQ
    await Quotation.updateMany(
      { rfq: quotation.rfq, status: 'recommended' },
      { status: 'submitted' }
    );

    // Set this quotation as recommended
    quotation.status = 'recommended';
    await quotation.save();

    // Update RFQ
    const rfq = await RFQ.findById(quotation.rfq);
    if (rfq) {
      rfq.recommendedQuotation = quotation._id;
      rfq.status = 'Under Comparison';
      await rfq.save();
    }

    await logActivity({
      userId: req.user.id,
      action: 'Recommended Quotation',
      entityType: 'Quotation',
      entityId: quotation._id,
      description: `Recommended quotation for RFQ: ${rfq?.title || 'Unknown'}`,
    });

    // Notify managers
    await notifyUsers({
      roles: ['Manager'],
      title: 'Quotation Recommended',
      message: `A quotation has been recommended for RFQ: ${rfq?.title || 'Unknown'}. Please review.`,
      type: 'Approval',
    });

    res.status(200).json({ success: true, message: 'Quotation recommended successfully.', quotation });
  } catch (error) {
    console.error('recommendQuotation error:', error);
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};
