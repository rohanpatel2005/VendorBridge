import User from '../models/User.js';
import Vendor from '../models/Vendor.js';
import RFQ from '../models/RFQ.js';
import Quotation from '../models/Quotation.js';
import ApprovalRequest from '../models/ApprovalRequest.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import Invoice from '../models/Invoice.js';
import ActivityLog from '../models/ActivityLog.js';
import Notification from '../models/Notification.js';

// @desc    Get dashboard statistics & chart metrics
// @route   GET /api/dashboard/stats
// @access  Private
export const getDashboardStats = async (req, res) => {
  try {
    const role = req.user.role;
    let stats = {};
    let charts = {};

    // Common data: recent activity and unread notifications
    const recentActivity = await ActivityLog.find()
      .populate('userId', 'name role')
      .sort({ timestamp: -1 })
      .limit(10);

    const unreadNotifications = await Notification.countDocuments({
      userId: req.user.id,
      isRead: false,
    });

    if (role === 'Admin') {
      const [totalUsers, totalVendors, totalRFQs, totalPOs] = await Promise.all([
        User.countDocuments(),
        Vendor.countDocuments(),
        RFQ.countDocuments(),
        PurchaseOrder.countDocuments(),
      ]);

      // Total invoiced value (sum of paid invoices)
      const paidInvoices = await Invoice.find({ status: 'Paid' });
      const totalInvoicedValue = paidInvoices.reduce((acc, inv) => acc + inv.totalAmount, 0);

      stats = { totalUsers, totalVendors, totalRFQs, totalPOs, totalInvoicedValue };

      // Charts: real spending data from invoices grouped by month
      const allInvoices = await Invoice.find();
      const monthlySpending = {};
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      allInvoices.forEach(inv => {
        const date = new Date(inv.createdAt);
        const monthKey = monthNames[date.getMonth()];
        monthlySpending[monthKey] = (monthlySpending[monthKey] || 0) + inv.totalAmount;
      });
      charts.spendingTrend = monthNames
        .filter(m => monthlySpending[m] !== undefined)
        .map(month => ({ month, amount: Math.round(monthlySpending[month]) }));
      if (charts.spendingTrend.length === 0) {
        charts.spendingTrend = [{ month: monthNames[new Date().getMonth()], amount: 0 }];
      }

      // Approval stats
      const [approvedCount, rejectedCount, pendingCount] = await Promise.all([
        ApprovalRequest.countDocuments({ status: 'Approved' }),
        ApprovalRequest.countDocuments({ status: 'Rejected' }),
        ApprovalRequest.countDocuments({ status: 'Pending' }),
      ]);
      charts.approvalStats = [
        { name: 'Approved', value: approvedCount, color: '#10b981' },
        { name: 'Pending', value: pendingCount, color: '#f59e0b' },
        { name: 'Rejected', value: rejectedCount, color: '#f43f5e' },
      ].filter(item => item.value > 0);

      // Vendor ratings distribution
      const vendors = await Vendor.find();
      charts.vendorPerformance = [
        { ratingRange: '0 - 2.0', count: vendors.filter(v => v.rating >= 0 && v.rating < 2.1).length },
        { ratingRange: '2.1 - 3.5', count: vendors.filter(v => v.rating >= 2.1 && v.rating < 3.6).length },
        { ratingRange: '3.6 - 4.5', count: vendors.filter(v => v.rating >= 3.6 && v.rating < 4.6).length },
        { ratingRange: '4.6 - 5.0', count: vendors.filter(v => v.rating >= 4.6).length },
      ];

    } else if (role === 'Procurement Officer') {
      const [myRFQs, totalQuotationsReceived, pendingApprovals, myPOs] = await Promise.all([
        RFQ.countDocuments({ createdBy: req.user.id }),
        Quotation.countDocuments(),
        ApprovalRequest.countDocuments({ requestedBy: req.user.id, status: 'Pending' }),
        PurchaseOrder.countDocuments(),
      ]);

      const recentRFQs = await RFQ.find({ createdBy: req.user.id })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('title status createdAt deadline');

      stats = { myRFQs, totalQuotationsReceived, pendingApprovals, myPOs, recentRFQs };

    } else if (role === 'Manager') {
      const [pendingApprovals, approvedCount, rejectedCount, activeRFQs] = await Promise.all([
        ApprovalRequest.countDocuments({ status: 'Pending' }),
        ApprovalRequest.countDocuments({ status: 'Approved', approvedBy: req.user.id }),
        ApprovalRequest.countDocuments({ status: 'Rejected', approvedBy: req.user.id }),
        RFQ.countDocuments({ status: 'Pending Approval' }),
      ]);

      stats = { pendingApprovals, approvedCount, rejectedCount, activeRFQs };

    } else if (role === 'Vendor') {
      if (!req.user.vendorId) {
        stats = { assignedRFQs: 0, submittedQuotations: 0, myPOs: 0, myInvoices: 0 };
      } else {
        const [assignedRFQs, submittedQuotations, myPOs, myInvoices] = await Promise.all([
          RFQ.countDocuments({ assignedVendors: req.user.vendorId, status: { $ne: 'Draft' } }),
          Quotation.countDocuments({ vendor: req.user.vendorId }),
          PurchaseOrder.countDocuments({ vendorId: req.user.vendorId }),
          Invoice.countDocuments({ vendorId: req.user.vendorId }),
        ]);

        stats = { assignedRFQs, submittedQuotations, myPOs, myInvoices };
      }
    }

    res.json({
      success: true,
      stats,
      charts,
      recentActivity,
      unreadNotifications,
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error', error: error.message });
  }
};
