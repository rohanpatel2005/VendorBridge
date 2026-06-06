import api from './api.js';

const rfqService = {
  // Get all RFQs (optional query params: search, status, page, limit)
  getAll: async (params = {}) => {
    const res = await api.get('/rfqs', { params });
    return res.data;
  },

  // Get single RFQ by ID
  getById: async (id) => {
    const res = await api.get(`/rfqs/${id}`);
    return res.data;
  },

  // Create a new RFQ
  create: async (data) => {
    const res = await api.post('/rfqs', data);
    return res.data;
  },

  // Update an existing RFQ
  update: async (id, data) => {
    const res = await api.put(`/rfqs/${id}`, data);
    return res.data;
  },

  // Delete an RFQ
  delete: async (id) => {
    const res = await api.delete(`/rfqs/${id}`);
    return res.data;
  },

  // Assign vendors to an RFQ
  assignVendors: async (rfqId, vendorIds) => {
    const res = await api.post(`/rfqs/${rfqId}/assign-vendors`, { vendorIds });
    return res.data;
  },

  // Publish an RFQ (make it visible to assigned vendors)
  publishRFQ: async (rfqId) => {
    const res = await api.post(`/rfqs/${rfqId}/publish`);
    return res.data;
  },
};

export default rfqService;
