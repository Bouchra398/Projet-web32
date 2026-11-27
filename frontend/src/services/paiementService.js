import api from './api';

const paiementService = {
  async lister({ search = '', mode_paiement = '', statut = '', page = 1 } = {}) {
    const params = { page };
    if (search) params.search = search;
    if (mode_paiement) params.mode_paiement = mode_paiement;
    if (statut) params.statut = statut;

    const { data } = await api.get('/paiements', { params });
    return data;
  },

  async creer(payload) {
    const { data } = await api.post('/paiements', payload);
    return data;
  },

  async modifier(id, payload) {
    const { data } = await api.put(`/paiements/${id}`, payload);
    return data;
  },

  async supprimer(id) {
    await api.delete(`/paiements/${id}`);
  },

  async annuler(id) {
    const { data } = await api.post(`/paiements/${id}/annuler`);
    return data;
  },

  async listerFactures() {
    const { data } = await api.get('/factures', {
      params: { per_page: 100 },
    });
    return data.data;
  },
};

export default paiementService;
