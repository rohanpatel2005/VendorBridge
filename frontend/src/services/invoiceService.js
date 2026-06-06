import api from './api';

const invoiceService = {
  // Get all Invoices
  getAll: async () => {
    const response = await api.get('/invoices');
    return response.data;
  },

  // Generate Invoice from PO
  generateInvoice: async (poId) => {
    const response = await api.post('/invoices', { poId });
    return response.data;
  },

  // Update Invoice status (e.g., Paid)
  updateStatus: async (invoiceId, status) => {
    const response = await api.patch(`/invoices/${invoiceId}/status`, { status });
    return response.data;
  }
};

export default invoiceService;
