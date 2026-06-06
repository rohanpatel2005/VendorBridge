import ActivityLog from '../models/ActivityLog.js';

// @desc   Get activity logs with pagination
// @route  GET /api/activity-logs
// @access Private (Admin, Procurement Officer, Manager)
export const getActivityLogs = async (req, res) => {
  try {
    const { entityType, page = 1, limit = 20 } = req.query;
    const query = {};
    if (entityType) query.module = entityType;
    const logs = await ActivityLog.find(query)
      .populate('userId', 'name email role')
      .sort({ timestamp: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    const total = await ActivityLog.countDocuments(query);
    res.json({ logs, total, page: parseInt(page), totalPages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
