import api from './api';

const dashboardService = {
  // Fetch dashboard aggregates and chart metrics
  getStats: async () => {
    const response = await api.get('/dashboard/stats');
    return response.data;
  },
};

export default dashboardService;
