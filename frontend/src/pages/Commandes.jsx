import { useEffect, useState } from 'react';
import commandeService from '../services/commandeService';

const STATUTS = {
  brouillon: { label: 'Brouillon', classe: 'info' },
  envoyee: { label: 'Envoyée', classe: 'warning' },
  recue: { label: 'Reçue', classe: 'success' },
  annulee: { label: 'Annulée', classe: 'danger' },
};

const formulaireVide = {
  fournisseur_id: '',
  date_commande: new Date().toISOString().slice(0, 10),
  date_livraison_prevue: '',
  statut: 'brouillon',
  montant_total: '',
  remarques: '',
};

const formatMontant = (valeur) =>
  Number(valeur || 0).toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + ' MAD';

const formatDate = (valeur) =>
  valeur ? new Date(valeur).toLocaleDateString('fr-FR') : '-';

export default function Commandes() {
  const [liste, setListe] = useState([]);
  const [fournisseurs, setFournisseurs] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [statut, setStatut] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);

  const [modalOuvert, setModalOuvert] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(formulaireVide);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    commandeService
      .listerFournisseurs()
      .then(setFournisseurs)
      .catch(() => setError('Impossible de charger les fournisseurs.'));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      commandeService
        .lister({ search, statut, page })
        .then((data) => {
          setListe(data.data);
          setMeta({
            current_page: data.current_page,
            last_page: data.last_page,
            total: data.total,
          });
          setError('');
        })
        .catch(() => setError('Impossible de charger les commandes.'))
        .finally(() => setLoading(false));
    }, 300);

    return () => clearTimeout(timer);
  }, [search, statut, page, refresh]);

  const changerRecherche = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const changerStatut = (e) => {
    setStatut(e.target.value);
    setPage(1);
  };

  const ouvrirCreation = () => {
    setEditId(null);
    setForm(formulaireVide);
    setFormError('');
    setModalOuvert(true);
  };

  const ouvrirModification = (commande) => {
    setEditId(commande.id);
    setForm({
      fournisseur_id: commande.fournisseur_id,
      date_commande: commande.date_commande?.slice(0, 10) || '',
      date_livraison_prevue: commande.date_livraison_prevue?.slice(0, 10) || '',
      statut: commande.statut,
      montant_total: commande.montant_total,
      remarques: commande.remarques || '',
    });
    setFormError('');
    setModalOuvert(true);
  };

  const changerChamp = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const enregistrer = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);

    const payload = {
      ...form,
      date_livraison_prevue: form.date_livraison_prevue || null,
      remarques: form.remarques || null,
    };

    try {
      if (editId) {
        await commandeService.modifier(editId, payload);
      } else {
        await commandeService.creer(payload);
      }
      setModalOuvert(false);
      setRefresh((n) => n + 1);
    } catch (err) {
      const erreurs = err.response?.data?.errors;
      setFormError(
        erreurs
          ? Object.values(erreurs).flat()[0]
          : err.response?.data?.message || 'Enregistrement impossible.'
      );
    } finally {
      setSaving(false);
    }
  };

  const supprimer = async (commande) => {
    const confirme = window.confirm(`Supprimer la commande ${commande.numero} ?`);
    if (!confirme) return;

    try {
      await commandeService.supprimer(commande.id);
      if (liste.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        setRefresh((n) => n + 1);
      }
    } catch {
      setError('Suppression impossible.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Commandes</h1>
          <p>{meta.total} commande(s) enregistrée(s)</p>
        </div>
        <button className="btn btn-inline" onClick={ouvrirCreation}>
          + Nouvelle commande
        </button>
      </div>

      <div className="panel">
        <div className="toolbar">
          <input
            className="search-input"
            type="text"
            placeholder="Rechercher par numéro ou fournisseur..."
            value={search}
            onChange={changerRecherche}
          />
          <select className="select" value={statut} onChange={changerStatut}>
            <option value="">Tous les statuts</option>
            {Object.entries(STATUTS).map(([cle, s]) => (
              <option key={cle} value={cle}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        {error && <div className="error-msg">{error}</div>}

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Numéro</th>
                <th>Fournisseur</th>
                <th>Date</th>
                <th>Livraison prévue</th>
                <th>Montant</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan="7" className="muted">
                    Chargement...
                  </td>
                </tr>
              )}

              {!loading && liste.length === 0 && (
                <tr>
                  <td colSpan="7" className="muted">
                    Aucune commande trouvée.
                  </td>
                </tr>
              )}

              {!loading &&
                liste.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.numero}</strong>
                    </td>
                    <td>{c.fournisseur?.nom || '-'}</td>
                    <td>{formatDate(c.date_commande)}</td>
                    <td>{formatDate(c.date_livraison_prevue)}</td>
                    <td>{formatMontant(c.montant_total)}</td>
                    <td>
                      <span className={'badge ' + (STATUTS[c.statut]?.classe || 'info')}>
                        {STATUTS[c.statut]?.label || c.statut}
                      </span>
                    </td>
                    <td>
                      <div className="actions">
                        <button
                          className="btn-sm edit"
                          onClick={() => ouvrirModification(c)}
                        >
                          Modifier
                        </button>
                        <button
                          className="btn-sm delete"
                          onClick={() => supprimer(c)}
                        >
                          Supprimer
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <div className="pagination">
          <button
            className="page-btn"
            disabled={meta.current_page <= 1}
            onClick={() => setPage(page - 1)}
          >
            Précédent
          </button>
          <span>
            Page {meta.current_page} sur {meta.last_page}
          </span>
          <button
            className="page-btn"
            disabled={meta.current_page >= meta.last_page}
            onClick={() => setPage(page + 1)}
          >
            Suivant
          </button>
        </div>
      </div>

      {modalOuvert && (
        <div className="modal-overlay" onClick={() => setModalOuvert(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editId ? 'Modifier la commande' : 'Nouvelle commande'}</h2>

            {formError && <div className="error-msg">{formError}</div>}

            <form onSubmit={enregistrer}>
              <div className="form-grid">
                <div className="form-group full">
                  <label htmlFor="fournisseur_id">Fournisseur</label>
                  <select
                    id="fournisseur_id"
                    name="fournisseur_id"
                    value={form.fournisseur_id}
                    onChange={changerChamp}
                    required
                  >
                    <option value="">Choisir un fournisseur</option>
                    {fournisseurs.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.nom}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="date_commande">Date de commande</label>
                  <input
                    id="date_commande"
                    name="date_commande"
                    type="date"
                    value={form.date_commande}
                    onChange={changerChamp}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="date_livraison_prevue">Livraison prévue</label>
                  <input
                    id="date_livraison_prevue"
                    name="date_livraison_prevue"
                    type="date"
                    value={form.date_livraison_prevue}
                    onChange={changerChamp}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="montant_total">Montant total (MAD)</label>
                  <input
                    id="montant_total"
                    name="montant_total"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.montant_total}
                    onChange={changerChamp}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="statut">Statut</label>
                  <select
                    id="statut"
                    name="statut"
                    value={form.statut}
                    onChange={changerChamp}
                  >
                    {Object.entries(STATUTS).map(([cle, s]) => (
                      <option key={cle} value={cle}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group full">
                  <label htmlFor="remarques">Remarques</label>
                  <input
                    id="remarques"
                    name="remarques"
                    value={form.remarques}
                    onChange={changerChamp}
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-sm cancel"
                  onClick={() => setModalOuvert(false)}
                >
                  Annuler
                </button>
                <button className="btn btn-inline" type="submit" disabled={saving}>
                  {saving ? 'Enregistrement...' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}