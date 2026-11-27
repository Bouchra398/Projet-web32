import { useEffect, useState } from 'react';
import Icon from '../components/Icon';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const formatMontant = (valeur) =>
  Number(valeur || 0).toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + ' MAD';

const formatDate = (valeur) =>
  valeur ? new Date(valeur).toLocaleDateString('fr-FR') : '-';

const SOUS_TITRES = {
  acheteur: 'Suivi des fournisseurs, produits et commandes d\'achats.',
  magasinier: 'Suivi des commandes à recevoir et contrôle des réceptions.',
  comptable: 'Suivi des factures, règlements et paiements fournisseurs.',
};

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/dashboard/stats')
      .then((res) => setStats(res.data))
      .catch(() => setError('Impossible de charger les statistiques.'));
  }, []);

  const role = stats?.role || user?.role || 'acheteur';

  const cartesParRole = () => {
    if (!stats) return [];

    if (role === 'magasinier') {
      return [
        { label: 'Commandes à recevoir', valeur: stats.commandes_a_recevoir_count ?? 0, icon: 'commandes', couleur: 'c2' },
        { label: 'Total réceptions', valeur: stats.total_receptions ?? 0, icon: 'receptions', couleur: 'c3' },
        { label: 'Réceptions complètes', valeur: stats.receptions_completes ?? 0, icon: 'receptions', couleur: 'c6' },
        { label: 'Produits actifs', valeur: stats.total_produits ?? 0, icon: 'produits', couleur: 'c5' },
      ];
    }

    if (role === 'comptable') {
      return [
        { label: 'Total factures', valeur: stats.total_factures ?? 0, icon: 'factures', couleur: 'c4' },
        { label: 'Factures à régler', valeur: stats.factures_en_attente ?? 0, icon: 'factures', couleur: 'c1' },
        { label: 'Factures payées', valeur: stats.factures_payees ?? 0, icon: 'factures', couleur: 'c6' },
        { label: 'Paiements validés', valeur: stats.total_paiements ?? 0, icon: 'paiements', couleur: 'c2' },
      ];
    }

    return [
      { label: 'Fournisseurs', valeur: stats.total_fournisseurs ?? 0, icon: 'fournisseurs', couleur: 'c1' },
      { label: 'Produits', valeur: stats.total_produits ?? 0, icon: 'produits', couleur: 'c5' },
      { label: 'Commandes', valeur: stats.total_commandes ?? 0, icon: 'commandes', couleur: 'c2' },
      { label: 'Réceptions', valeur: stats.total_receptions ?? 0, icon: 'receptions', couleur: 'c3' },
    ];
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Bonjour, {user?.name}</h1>
          <p>{SOUS_TITRES[role] || SOUS_TITRES.acheteur}</p>
        </div>
      </div>

      {error && <div className="error-msg">{error}</div>}
      {!stats && !error && <p className="muted">Chargement...</p>}

      {stats && (
        <>
          <div className="stats-grid">
            {cartesParRole().map((carte) => (
              <div className="stat-card" key={carte.label}>
                <div className={`stat-icon ${carte.couleur}`}>
                  <Icon name={carte.icon} size={22} />
                </div>
                <div>
                  <span className="stat-label">{carte.label}</span>
                  <strong className="stat-value">{carte.valeur}</strong>
                </div>
              </div>
            ))}
          </div>

          {role === 'magasinier' && (
            <>
              <div className="hero-grid">
                <div className="hero-card">
                  <div>
                    <span>Commandes en attente de réception</span>
                    <strong>{stats.commandes_a_recevoir_count ?? 0}</strong>
                  </div>
                  <div className="hero-icon">
                    <Icon name="commandes" size={32} />
                  </div>
                </div>

                <div className="hero-card paid">
                  <div>
                    <span>Commandes déjà reçues</span>
                    <strong>{stats.commandes_recues ?? 0}</strong>
                  </div>
                  <div className="hero-icon">
                    <Icon name="receptions" size={32} />
                  </div>
                </div>
              </div>

              <div className="panel">
                <h2>Commandes prêtes à réceptionner</h2>
                {!stats.commandes_a_recevoir?.length ? (
                  <p className="muted">Aucune commande envoyée en attente de réception.</p>
                ) : (
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Numéro</th>
                        <th>Fournisseur</th>
                        <th>Date commande</th>
                        <th>Livraison prévue</th>
                        <th>Lignes produits</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.commandes_a_recevoir.map((c) => (
                        <tr key={c.id}>
                          <td><strong>{c.numero}</strong></td>
                          <td>{c.fournisseur?.nom || '-'}</td>
                          <td>{formatDate(c.date_commande)}</td>
                          <td>{formatDate(c.date_livraison_prevue)}</td>
                          <td>{c.lignes_count ?? 0} article(s)</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}

          {role === 'comptable' && (
            <>
              <div className="hero-grid">
                <div className="hero-card">
                  <div>
                    <span>Montant impayé</span>
                    <strong>{formatMontant(stats.montant_impaye)}</strong>
                  </div>
                  <div className="hero-icon">
                    <Icon name="wallet" size={32} />
                  </div>
                </div>

                <div className="hero-card paid">
                  <div>
                    <span>Montant payé</span>
                    <strong>{formatMontant(stats.montant_paye)}</strong>
                  </div>
                  <div className="hero-icon">
                    <Icon name="paiements" size={32} />
                  </div>
                </div>
              </div>

              <div className="panel">
                <h2>Factures en attente de règlement</h2>
                {!stats.factures_a_regler?.length ? (
                  <p className="muted">Aucune facture impayée.</p>
                ) : (
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Numéro</th>
                        <th>Fournisseur</th>
                        <th>Échéance</th>
                        <th>Total TTC</th>
                        <th>Reste à payer</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.factures_a_regler.map((f) => {
                        const reste = Math.max(
                          0,
                          Number(f.montant_ttc || 0) - Number(f.montant_paye || 0)
                        );
                        return (
                          <tr key={f.id}>
                            <td><strong>{f.numero}</strong></td>
                            <td>{f.fournisseur?.nom || '-'}</td>
                            <td>{formatDate(f.date_echeance)}</td>
                            <td>{formatMontant(f.montant_ttc)}</td>
                            <td><strong>{formatMontant(reste)}</strong></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}

          {role === 'acheteur' && (
            <>
              <div className="hero-grid">
                <div className="hero-card">
                  <div>
                    <span>Montant total des commandes</span>
                    <strong>{formatMontant(stats.montant_commandes)}</strong>
                  </div>
                  <div className="hero-icon">
                    <Icon name="commandes" size={32} />
                  </div>
                </div>

                <div className="hero-card paid">
                  <div>
                    <span>Commandes en cours (brouillon / envoyée)</span>
                    <strong>{stats.commandes_en_cours ?? 0}</strong>
                  </div>
                  <div className="hero-icon">
                    <Icon name="produits" size={32} />
                  </div>
                </div>
              </div>

              <div className="panel">
                <h2>Top fournisseurs</h2>
                {!stats.top_fournisseurs?.length ? (
                  <p className="muted">Aucune commande pour le moment.</p>
                ) : (
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Fournisseur</th>
                        <th>Commandes</th>
                        <th>Montant total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.top_fournisseurs.map((f) => (
                        <tr key={f.id}>
                          <td>{f.nom}</td>
                          <td>{f.commandes_count}</td>
                          <td>{formatMontant(f.commandes_sum_montant_total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
