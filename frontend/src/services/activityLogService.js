import api from './api';

const activityLogService = {
  getActivityLogs: (params) => api.get('/activity-logs', { params }),
};
export default activityLogService;
