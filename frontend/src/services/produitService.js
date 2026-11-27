import api from './api';

const produitService = {
  async lister({ search = '', type_produit_id = '', statut = '', page = 1, per_page = 10 } = {}) {
    const params = { page, per_page };
    if (search) params.search = search;
    if (type_produit_id) params.type_produit_id = type_produit_id;
    if (statut) params.statut = statut;

    const { data } = await api.get('/produits', { params });
    return data;
  },

  async creer(payload) {
    const { data } = await api.post('/produits', payload);
    return data;
  },

  async modifier(id, payload) {
    const { data } = await api.put(`/produits/${id}`, payload);
    return data;
  },

  async supprimer(id) {
    await api.delete(`/produits/${id}`);
  },

  async listerTypes() {
    const { data } = await api.get('/types-produits');
    return data;
  },

  async creerType(payload) {
    const { data } = await api.post('/types-produits', payload);
    return data;
  },

  async supprimerType(id) {
    await api.delete(`/types-produits/${id}`);
  },

  async listerFournisseurs() {
    const { data } = await api.get('/fournisseurs', {
      params: { per_page: 100, statut: 'actif' },
    });
    return data.data;
  },
};

export default produitService;
