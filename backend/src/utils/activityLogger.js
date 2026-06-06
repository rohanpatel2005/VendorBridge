import ActivityLog from '../models/ActivityLog.js';

export const logActivity = async ({ userId, action, entityType, entityId }) => {
  try {
    await ActivityLog.create({ userId, action, entityType, entityId });
  } catch (error) {
    console.error('Activity log error:', error.message);
  }
};
