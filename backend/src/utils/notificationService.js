import Notification from '../models/Notification.js';
import User from '../models/User.js';

/**
 * Creates a notification for a user.
 * 
 * @param {Object} params
 * @param {ObjectId|string} params.userId - The recipient's user ID
 * @param {string} params.title - Short title of the notification
 * @param {string} params.message - Detailed message
 * @param {string} [params.type='System'] - Type of notification (RFQ, Approval, Invoice, PurchaseOrder, System)
 */
export const createNotification = async ({ userId, title, message, type = 'System' }) => {
  try {
    if (!userId || !title || !message) {
      console.warn('[NotificationService] Missing required fields (userId, title, message). Skipping.');
      return;
    }

    await Notification.create({
      userId,
      title,
      message,
      type,
      isRead: false,
    });
  } catch (error) {
    // Non-blocking
    console.error('[NotificationService] Error creating notification:', error.message);
  }
};

/**
 * Sends the same notification to all users matching the given roles.
 * 
 * @param {Object} params
 * @param {string[]} params.roles - Array of role names to notify (e.g., ['Manager', 'Admin'])
 * @param {string} params.title - Short title of the notification
 * @param {string} params.message - Detailed message
 * @param {string} [params.type='System'] - Type of notification
 */
export const notifyUsers = async ({ roles, title, message, type = 'System' }) => {
  try {
    if (!roles || !roles.length || !title || !message) {
      console.warn('[NotificationService] Missing required fields for notifyUsers. Skipping.');
      return;
    }

    const users = await User.find({ role: { $in: roles } }).select('_id');
    const notifications = users.map(user => ({
      userId: user._id,
      title,
      message,
      type,
      isRead: false,
    }));

    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
    }
  } catch (error) {
    // Non-blocking
    console.error('[NotificationService] Error notifying users:', error.message);
  }
};
