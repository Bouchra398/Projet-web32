import api from './api';

export const lireProfile = () => api.get('/me').then((r) => r.data);

export const mettreAJourProfile = (data) =>
  api.put('/profile', data).then((r) => r.data);
