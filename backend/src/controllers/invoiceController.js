import Invoice from '../models/Invoice.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import RFQ from '../models/RFQ.js';
import Vendor from '../models/Vendor.js';
import { logActivity } from '../utils/activityLogger.js';
import { createNotification } from '../utils/notificationService.js';

const generateInvoiceNumber = async () => {
  const year = new Date().getFullYear();
  const latest = await Invoice.findOne({ invoiceNumber: { $regex: `^INV-${year}-` } })
    .sort({ invoiceNumber: -1 });
  let nextNum = 1;
  if (latest) {
    const parts = latest.invoiceNumber.split('-');
    nextNum = parseInt(parts[2], 10) + 1;
  }
  return `INV-${year}-${String(nextNum).padStart(4, '0')}`;
};

// @desc    Get all Invoices
// @route   GET /api/invoices
// @access  Private
export const getInvoices = async (req, res) => {
  try {
    let query = {};

    // Vendor sees only own invoices
    if (req.user.role === 'Vendor') {
      if (!req.user.vendorId) {
        return res.status(403).json({ success: false, message: 'Vendor profile not linked.' });
      }
      query.vendorId = req.user.vendorId;
    }

    const invoices = await Invoice.find(query)
      .populate('purchaseOrderId', 'poNumber rfqId')
      .populate('vendorId', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, total: invoices.length, invoices });
  } catch (error) {
    console.error('[getInvoices] error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching Invoices.' });
  }
};

// @desc    Get single Invoice by ID
// @route   GET /api/invoices/:id
// @access  Private
export const getInvoiceById = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
      .populate('purchaseOrderId', 'poNumber rfqId items')
      .populate('vendorId', 'name email phone');

    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found.' });

    // Vendor can only see own invoices
    if (req.user.role === 'Vendor' && String(invoice.vendorId._id) !== String(req.user.vendorId)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    res.status(200).json({ success: true, invoice });
  } catch (error) {
    console.error('[getInvoiceById] error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Generate Invoice from Purchase Order
// @route   POST /api/invoices
// @access  Private (Procurement Officer)
export const createInvoice = async (req, res) => {
  try {
    const { purchaseOrderId } = req.body;

    if (!purchaseOrderId) {
      return res.status(400).json({ success: false, message: 'purchaseOrderId is required.' });
    }

    const po = await PurchaseOrder.findById(purchaseOrderId);
    if (!po) {
      return res.status(404).json({ success: false, message: 'Purchase Order not found.' });
    }

    // Check if Invoice already exists
    const existingInvoice = await Invoice.findOne({ purchaseOrderId: purchaseOrderId });
    if (existingInvoice) {
      return res.status(400).json({ success: false, message: 'Invoice already generated for this PO.' });
    }

    const invoiceNumber = await generateInvoiceNumber();

    // Map PO items to Invoice products
    const products = po.items.map(item => ({
      name: item.name,
      quantity: item.quantity,
      price: item.price,
    }));

    // Calculate subtotal, tax (18%), and total
    const subtotal = products.reduce((sum, item) => sum + (item.quantity * item.price), 0);
    const taxAmount = Math.round(subtotal * 0.18 * 100) / 100;
    const totalAmount = subtotal + taxAmount;

    const invoice = await Invoice.create({
      invoiceNumber,
      purchaseOrderId: po._id,
      vendorId: po.vendorId,
      products,
      subtotal,
      taxAmount,
      totalAmount,
      status: 'Unpaid',
    });

    // Update RFQ Status to Invoice Generated
    if (po.rfqId) {
      const rfq = await RFQ.findById(po.rfqId);
      if (rfq) {
        rfq.status = 'Invoice Generated';
        await rfq.save();
      }
    }

    await logActivity({
      userId: req.user.id,
      action: 'Generated Invoice',
      entityType: 'Invoice',
      entityId: String(invoice._id),
    });

    // Notify vendor
    const vendor = await Vendor.findById(po.vendorId);
    if (vendor && vendor.associatedUser) {
      await createNotification({
        userId: vendor.associatedUser,
        title: 'New Invoice Generated',
        message: `Invoice ${invoiceNumber} has been generated for PO ${po.poNumber}.`,
        type: 'Invoice',
      });
    }

    res.status(201).json({ success: true, message: 'Invoice generated successfully.', invoice });
  } catch (error) {
    console.error('[createInvoice] error:', error);
    res.status(500).json({ success: false, message: 'Server error generating Invoice.' });
  }
};

// @desc    Update Invoice Status
// @route   PATCH /api/invoices/:id/status
// @access  Private (Procurement Officer, Admin)
export const updateInvoiceStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const invoice = await Invoice.findById(req.params.id);

    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });

    invoice.status = status;
    await invoice.save();

    await logActivity({
      userId: req.user.id,
      action: `Updated Invoice Status to ${status}`,
      entityType: 'Invoice',
      entityId: String(invoice._id),
    });

    res.status(200).json({ success: true, message: `Invoice status updated to ${status}.`, invoice });
  } catch (error) {
    console.error('[updateInvoiceStatus] error:', error);
    res.status(500).json({ success: false, message: 'Server error updating Invoice.' });
  }
};
