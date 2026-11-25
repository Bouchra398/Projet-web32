import api from './api';

const receptionService = {
  async lister({ search = '', statut = '', page = 1 } = {}) {
    const params = { page };
    if (search) params.search = search;
    if (statut) params.statut = statut;

    const { data } = await api.get('/receptions', { params });
    return data;
  },

  async creer(payload) {
    const { data } = await api.post('/receptions', payload);
    return data;
  },

  async modifier(id, payload) {
    const { data } = await api.put(`/receptions/${id}`, payload);
    return data;
  },

  async supprimer(id) {
    await api.delete(`/receptions/${id}`);
  },

  async listerCommandes() {
    const { data } = await api.get('/commandes', {
      params: { per_page: 100 },
    });
    return data.data;
  },
};

export default receptionService;