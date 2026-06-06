import api from './api';

const authService = {
  // Register a new user
  register: async (name, email, password, role) => {
    const response = await api.post('/auth/register', { name, email, password, role });
    return response.data;
  },

  // Login existing user
  login: async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },

  // Logout current user
  logout: async () => {
    const response = await api.post('/auth/logout');
    return response.data;
  },

  // Verify current access token and fetch current user basic details
  getCurrentUser: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },
};

export default authService;
