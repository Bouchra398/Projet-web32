import api from './api';

const commandeService = {
  async lister({ search = '', statut = '', page = 1 } = {}) {
    const params = { page };
    if (search) params.search = search;
    if (statut) params.statut = statut;

    const { data } = await api.get('/commandes', { params });
    return data;
  },

  async creer(payload) {
    const { data } = await api.post('/commandes', payload);
    return data;
  },

  async modifier(id, payload) {
    const { data } = await api.put(`/commandes/${id}`, payload);
    return data;
  },

  async supprimer(id) {
    await api.delete(`/commandes/${id}`);
  },

  async listerFournisseurs() {
    const { data } = await api.get('/fournisseurs', {
      params: { per_page: 100, statut: 'actif' },
    });
    return data.data;
  },

  async listerProduits() {
    const { data } = await api.get('/produits', {
      params: { per_page: 200, statut: 'actif' },
    });
    return data.data;
  },

  async listerTypesProduits() {
    const { data } = await api.get('/types-produits');
    return data;
  },
};

export default commandeService;
