export const ROLES_PAGES = {
  acheteur: ['/', '/fournisseurs', '/produits', '/commandes', '/receptions', '/profil'],
  magasinier: ['/', '/commandes', '/produits', '/receptions', '/profil'],
  comptable: ['/', '/fournisseurs', '/commandes', '/receptions', '/factures', '/paiements', '/profil'],
};

export const ROLES_GESTION = {
  acheteur: ['fournisseurs', 'produits', 'commandes'],
  magasinier: ['receptions'],
  comptable: ['factures', 'paiements'],
};

export function peutVoirPage(role, path) {
  if (!role) return false;
  return (ROLES_PAGES[role] || []).includes(path);
}

export function peutGerer(role, ressource) {
  if (!role) return false;
  return (ROLES_GESTION[role] || []).includes(ressource);
}
