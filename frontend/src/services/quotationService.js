import api from './api';

const quotationService = {
  getQuotations: (params) => api.get('/quotations', { params }),
  getQuotationById: (id) => api.get(`/quotations/${id}`),
  submitQuotation: (data) => api.post('/quotations', data),
  updateQuotation: (id, data) => api.put(`/quotations/${id}`, data),
  compareQuotations: (rfqId) => api.get(`/quotations/rfq/${rfqId}/compare`),
  recommendQuotation: (id) => api.post(`/quotations/${id}/recommend`),
};
export default quotationService;
