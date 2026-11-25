import { useEffect, useState } from 'react';
import Icon from '../components/Icon';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const formatMontant = (valeur) =>
  Number(valeur || 0).toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + ' MAD';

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

  const cartes = stats
    ? [
        { label: 'Fournisseurs', valeur: stats.total_fournisseurs, icon: 'fournisseurs', couleur: 'c1' },
        { label: 'Commandes', valeur: stats.total_commandes, icon: 'commandes', couleur: 'c2' },
        { label: 'Réceptions', valeur: stats.total_receptions, icon: 'receptions', couleur: 'c3' },
        { label: 'Factures', valeur: stats.total_factures, icon: 'factures', couleur: 'c4' },
      ]
    : [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Bonjour, {user?.name}</h1>
          <p>Voici un aperçu de votre activité d'achats.</p>
        </div>
      </div>

      {error && <div className="error-msg">{error}</div>}
      {!stats && !error && <p className="muted">Chargement...</p>}

      {stats && (
        <>
          <div className="stats-grid">
            {cartes.map((carte) => (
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

          <div className="hero-card">
            <div>
              <span>Montant impayé</span>
              <strong>{formatMontant(stats.montant_impaye)}</strong>
            </div>
            <div className="hero-icon">
              <Icon name="wallet" size={32} />
            </div>
          </div>

          <div className="panel">
            <h2>Top fournisseurs</h2>
            {stats.top_fournisseurs.length === 0 ? (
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
    </div>
  );
}