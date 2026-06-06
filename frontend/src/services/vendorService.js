import api from './api.js';

const vendorService = {
  // Get all vendors (optional query params: search, status, page, limit)
  getAll: async (params = {}) => {
    const res = await api.get('/vendors', { params });
    return res.data;
  },

  // Get single vendor by ID
  getById: async (id) => {
    const res = await api.get(`/vendors/${id}`);
    return res.data;
  },

  // Create a new vendor
  create: async (data) => {
    const res = await api.post('/vendors', data);
    return res.data;
  },

  // Update an existing vendor
  update: async (id, data) => {
    const res = await api.put(`/vendors/${id}`, data);
    return res.data;
  },

  // Delete a vendor
  delete: async (id) => {
    const res = await api.delete(`/vendors/${id}`);
    return res.data;
  },
};

export default vendorService;
