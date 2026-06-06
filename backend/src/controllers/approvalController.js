import ApprovalRequest from '../models/ApprovalRequest.js';
import RFQ from '../models/RFQ.js';
import Quotation from '../models/Quotation.js';
import User from '../models/User.js';
import { logActivity } from '../utils/activityLogger.js';
import { createNotification, notifyUsers } from '../utils/notificationService.js';

// @desc   Get all approval requests
// @route  GET /api/approvals
// @access Private
export const getApprovals = async (req, res) => {
  try {
    const { status } = req.query;
    const query = {};
    if (status && status !== 'All') query.status = status;

    const approvals = await ApprovalRequest.find(query)
      .populate('rfqId', 'title status deadline')
      .populate({
        path: 'quotationId',
        populate: { path: 'vendor', select: 'name email rating' }
      })
      .populate('requestedBy', 'name email')
      .populate('approvedBy', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, total: approvals.length, approvals });
  } catch (error) {
    console.error('[getApprovals] error:', error.message);
    res.status(500).json({ success: false, message: 'Server error fetching approvals.' });
  }
};

// @desc   Create a new approval request (Procurement Officer)
// @route  POST /api/approvals
// @access Private (Procurement Officer)
export const createApproval = async (req, res) => {
  try {
    const { rfqId, quotationId } = req.body;

    if (!rfqId || !quotationId) {
      return res.status(400).json({ success: false, message: 'rfqId and quotationId are required.' });
    }

    const rfq = await RFQ.findById(rfqId);
    if (!rfq) return res.status(404).json({ success: false, message: 'RFQ not found.' });

    const quotation = await Quotation.findById(quotationId);
    if (!quotation) return res.status(404).json({ success: false, message: 'Quotation not found.' });

    // Verify quotation is recommended
    if (quotation.status !== 'recommended') {
      return res.status(400).json({ success: false, message: 'Quotation must be recommended before requesting approval.' });
    }

    // Set RFQ status to Pending Approval
    rfq.status = 'Pending Approval';
    await rfq.save();

    const approval = await ApprovalRequest.create({
      rfqId,
      quotationId,
      requestedBy: req.user.id,
      status: 'Pending',
    });

    await logActivity({
      userId: req.user.id,
      action: 'Created Approval Request',
      entityType: 'Approval',
      entityId: approval._id,
      description: `Created approval request for RFQ: ${rfq.title}`,
    });

    // Notify all managers
    await notifyUsers({
      roles: ['Manager'],
      title: 'New Approval Request',
      message: `An approval request has been submitted for RFQ: ${rfq.title}. Please review.`,
      type: 'Approval',
    });

    res.status(201).json({ success: true, message: 'Approval request generated and sent to Manager.', approval });
  } catch (error) {
    console.error('[createApproval] error:', error.message);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc   Approve or reject an approval request (Manager)
// @route  PATCH /api/approvals/:id/action
// @access Private (Manager)
export const processApproval = async (req, res) => {
  try {
    const { action, remarks } = req.body;

    if (!action || !['approve', 'reject'].includes(action)) {
      return res.status(400).json({ success: false, message: "action must be 'approve' or 'reject'." });
    }

    const approval = await ApprovalRequest.findById(req.params.id);
    if (!approval) {
      return res.status(404).json({ success: false, message: 'Approval request not found.' });
    }

    if (approval.status !== 'Pending') {
      return res.status(400).json({ success: false, message: `This request is already ${approval.status}.` });
    }

    // Update approval
    approval.status = action === 'approve' ? 'Approved' : 'Rejected';
    approval.remarks = (remarks || '').trim();
    approval.approvedAt = new Date();
    approval.approvedBy = req.user.id;
    await approval.save();

    // Update RFQ Status
    const rfq = await RFQ.findById(approval.rfqId);
    if (rfq) {
      rfq.status = action === 'approve' ? 'Approved' : 'Rejected';
      await rfq.save();
    }

    // Update Quotation Status
    const quotation = await Quotation.findById(approval.quotationId);
    if (quotation) {
      quotation.status = action === 'approve' ? 'approved' : 'rejected';
      await quotation.save();
    }

    await logActivity({
      userId: req.user.id,
      action: action === 'approve' ? 'Approved Request' : 'Rejected Request',
      entityType: 'Approval',
      entityId: approval._id,
      description: `${action === 'approve' ? 'Approved' : 'Rejected'} approval for RFQ: ${rfq?.title || 'Unknown'}`,
    });

    // Notify the PO who created the approval
    await createNotification({
      userId: approval.requestedBy,
      title: `Approval ${approval.status}`,
      message: `Your approval request for RFQ '${rfq?.title || 'Unknown'}' has been ${approval.status.toLowerCase()}.${remarks ? ' Remarks: ' + remarks : ''}`,
      type: 'Approval',
    });

    res.status(200).json({ success: true, message: `Approval ${approval.status.toLowerCase()} successfully.`, approval });
  } catch (error) {
    console.error('[processApproval] error:', error.message);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc   Delete an approval (Admin only)
// @route  DELETE /api/approvals/:id
// @access Private (Admin)
export const deleteApproval = async (req, res) => {
  try {
    const approval = await ApprovalRequest.findByIdAndDelete(req.params.id);
    if (!approval) {
      return res.status(404).json({ success: false, message: 'Approval not found.' });
    }

    await logActivity({
      userId: req.user.id,
      action: 'Deleted Approval',
      entityType: 'Approval',
      entityId: approval._id,
      description: 'Deleted an approval request.',
    });

    res.status(200).json({ success: true, message: 'Approval deleted.' });
  } catch (error) {
    console.error('[deleteApproval] error:', error.message);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};
