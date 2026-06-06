import api from './api';

const poService = {
  // Get all POs
  getAll: async () => {
    const response = await api.get('/purchase-orders');
    return response.data;
  },

  // Generate PO from approved quotation
  generatePO: async (quotationId) => {
    const response = await api.post('/purchase-orders', { quotationId });
    return response.data;
  },

  // Update PO status (e.g., Acknowledged, Completed)
  updateStatus: async (poId, status) => {
    const response = await api.patch(`/purchase-orders/${poId}/status`, { status });
    return response.data;
  }
};

export default poService;
