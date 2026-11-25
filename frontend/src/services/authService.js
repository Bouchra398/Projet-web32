import api from './api';

const authService = {
  async login(email, password) {
    const { data } = await api.post('/login', { email, password });
    return data;
  },

  async register(payload) {
    const { data } = await api.post('/register', payload);
    return data;
  },

  async logout() {
    await api.post('/logout');
  },
};

export default authService;