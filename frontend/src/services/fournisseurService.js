import api from './api';

const fournisseurService = {
  async lister({ search = '', statut = '', page = 1 } = {}) {
    const params = { page };
    if (search) params.search = search;
    if (statut) params.statut = statut;

    const { data } = await api.get('/fournisseurs', { params });
    return data;
  },

  async creer(payload) {
    const { data } = await api.post('/fournisseurs', payload);
    return data;
  },

  async modifier(id, payload) {
    const { data } = await api.put(`/fournisseurs/${id}`, payload);
    return data;
  },

  async supprimer(id) {
    await api.delete(`/fournisseurs/${id}`);
  },
};

export default fournisseurService;