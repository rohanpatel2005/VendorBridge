import api from './api.js';

const approvalService = {
  // Get all approvals (optional ?status=Pending|Approved|Rejected)
  getAll: async (params = {}) => {
    const res = await api.get('/approvals', { params });
    return res.data;
  },

  // Seed default approval records (only runs if collection is empty)
  seed: async () => {
    const res = await api.post('/approvals/seed');
    return res.data;
  },

  // Create a new approval request
  create: async (data) => {
    const res = await api.post('/approvals', data);
    return res.data;
  },

  // Approve or reject an approval (action: 'approve' | 'reject')
  processAction: async (id, action, remarks = '') => {
    const res = await api.patch(`/approvals/${id}/action`, { action, remarks });
    return res.data;
  },

  // Delete an approval record
  delete: async (id) => {
    const res = await api.delete(`/approvals/${id}`);
    return res.data;
  },
};

export default approvalService;
