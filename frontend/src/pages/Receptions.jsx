import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import receptionService from '../services/receptionService';
import { peutGerer } from '../utils/roles';

const STATUTS = {
  partielle: { label: 'Partielle', classe: 'warning' },
  complete: { label: 'Complète', classe: 'success' },
  refusee: { label: 'Refusée', classe: 'danger' },
};

const ETATS_LIGNE = {
  conforme: 'Conforme',
  partielle: 'Partielle',
  endommagee: 'Endommagée',
  manquante: 'Manquante',
};

const formulaireVide = {
  commande_id: '',
  date_reception: new Date().toISOString().slice(0, 10),
  statut: 'complete',
  remarques: '',
};

const formatDate = (valeur) =>
  valeur ? new Date(valeur).toLocaleDateString('fr-FR') : '-';

export default function Receptions() {
  const { user } = useAuth();
  const canManage = peutGerer(user?.role, 'receptions');
  const [liste, setListe] = useState([]);
  const [commandes, setCommandes] = useState([]);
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
  const [lignes, setLignes] = useState([]);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!canManage) return;

    receptionService
      .listerCommandes()
      .then(setCommandes)
      .catch(() => setError('Impossible de charger les commandes.'));
  }, [refresh, canManage]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      receptionService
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
        .catch(() => setError('Impossible de charger les réceptions.'))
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
    setLignes([]);
    setFormError('');
    setModalOuvert(true);
  };

  const ouvrirModification = (reception) => {
    setEditId(reception.id);
    setForm({
      commande_id: reception.commande_id,
      date_reception: reception.date_reception?.slice(0, 10) || '',
      statut: reception.statut,
      remarques: reception.remarques || '',
    });

    const cmd = commandes.find((c) => String(c.id) === String(reception.commande_id));
    if (reception.lignes && reception.lignes.length > 0) {
      setLignes(
        reception.lignes.map((l) => ({
          ligne_commande_id: l.ligne_commande_id,
          produit_nom: l.ligne_commande?.produit?.designation || 'Produit',
          quantite_commandee: l.ligne_commande?.quantite ?? 0,
          quantite_recue: l.quantite_recue,
          etat: l.etat || 'conforme',
        }))
      );
    } else if (cmd?.lignes?.length > 0) {
      setLignes(
        cmd.lignes.map((l) => ({
          ligne_commande_id: l.id,
          produit_nom: l.produit?.designation || 'Produit',
          quantite_commandee: l.quantite,
          quantite_recue: l.quantite,
          etat: 'conforme',
        }))
      );
    } else {
      setLignes([]);
    }

    setFormError('');
    setModalOuvert(true);
  };

  const changerChamp = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const changerCommande = (e) => {
    const id = e.target.value;
    setForm({ ...form, commande_id: id });

    const cmd = commandes.find((c) => String(c.id) === String(id));
    if (cmd?.lignes?.length > 0) {
      setLignes(
        cmd.lignes.map((l) => ({
          ligne_commande_id: l.id,
          produit_nom: l.produit?.designation || 'Produit',
          quantite_commandee: l.quantite,
          quantite_recue: l.quantite,
          etat: 'conforme',
        }))
      );
    } else {
      setLignes([]);
    }
  };

  const changerLigne = (index, champ, valeur) => {
    setLignes((prev) =>
      prev.map((l, i) => (i === index ? { ...l, [champ]: valeur } : l))
    );
  };

  const enregistrer = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);

    const payload = {
      ...form,
      remarques: form.remarques || null,
      lignes: lignes.map((l) => ({
        ligne_commande_id: Number(l.ligne_commande_id),
        quantite_recue: Number(l.quantite_recue || 0),
        etat: l.etat || 'conforme',
      })),
    };

    try {
      if (editId) {
        await receptionService.modifier(editId, payload);
      } else {
        await receptionService.creer(payload);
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

  const supprimer = async (reception) => {
    const confirme = window.confirm(`Supprimer la réception ${reception.numero} ?`);
    if (!confirme) return;

    try {
      await receptionService.supprimer(reception.id);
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
          <h1>Réceptions</h1>
          <p>{meta.total} réception(s) enregistrée(s)</p>
        </div>
        {canManage ? (
          <button className="btn btn-inline" onClick={ouvrirCreation}>
            + Nouvelle réception
          </button>
        ) : (
          <span className="badge info">Suivi des réceptions (lecture seule)</span>
        )}
      </div>

      <div className="panel">
        <div className="toolbar">
          <input
            className="search-input"
            type="text"
            placeholder="Rechercher par numéro de réception ou de commande..."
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
                <th>Commande</th>
                <th>Fournisseur</th>
                <th>Produits reçus</th>
                <th>Date</th>
                <th>Statut</th>
                {canManage && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={canManage ? 7 : 6} className="muted">
                    Chargement...
                  </td>
                </tr>
              )}

              {!loading && liste.length === 0 && (
                <tr>
                  <td colSpan={canManage ? 7 : 6} className="muted">
                    Aucune réception trouvée.
                  </td>
                </tr>
              )}

              {!loading &&
                liste.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.numero}</strong>
                    </td>
                    <td>{r.commande?.numero || '-'}</td>
                    <td>{r.commande?.fournisseur?.nom || '-'}</td>
                    <td>
                      {r.lignes && r.lignes.length > 0 ? (
                        <div className="product-chips">
                          {r.lignes.slice(0, 2).map((l) => (
                            <span className="product-chip" key={l.id}>
                              {l.quantite_recue}/{l.ligne_commande?.quantite ?? '-'}{' '}
                              {l.ligne_commande?.produit?.designation}
                            </span>
                          ))}
                          {r.lignes.length > 2 && (
                            <small className="muted">+ {r.lignes.length - 2} autre(s)</small>
                          )}
                        </div>
                      ) : (
                        <span className="muted">-</span>
                      )}
                    </td>
                    <td>{formatDate(r.date_reception)}</td>
                    <td>
                      <span className={'badge ' + (STATUTS[r.statut]?.classe || 'info')}>
                        {STATUTS[r.statut]?.label || r.statut}
                      </span>
                    </td>
                    {canManage && (
                      <td>
                        <div className="actions">
                          <button className="btn-sm edit" onClick={() => ouvrirModification(r)}>
                            Modifier
                          </button>
                          <button className="btn-sm delete" onClick={() => supprimer(r)}>
                            Supprimer
                          </button>
                        </div>
                      </td>
                    )}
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
          <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
            <h2>{editId ? 'Modifier la réception' : 'Nouvelle réception'}</h2>

            {formError && <div className="error-msg">{formError}</div>}

            <form onSubmit={enregistrer}>
              <div className="form-grid">
                <div className="form-group full">
                  <label htmlFor="commande_id">Commande</label>
                  <select
                    id="commande_id"
                    name="commande_id"
                    value={form.commande_id}
                    onChange={changerCommande}
                    required
                  >
                    <option value="">Choisir une commande</option>
                    {commandes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.numero} - {c.fournisseur?.nom}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="date_reception">Date de réception</label>
                  <input
                    id="date_reception"
                    name="date_reception"
                    type="date"
                    value={form.date_reception}
                    onChange={changerChamp}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="statut">Statut</label>
                  <select id="statut" name="statut" value={form.statut} onChange={changerChamp}>
                    {Object.entries(STATUTS).map(([cle, s]) => (
                      <option key={cle} value={cle}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {lignes.length > 0 && (
                <div className="order-lines-box">
                  <div className="order-lines-header">
                    <strong>Contrôle des produits reçus</strong>
                  </div>
                  {lignes.map((l, idx) => {
                    const ecart = Number(l.quantite_commandee) - Number(l.quantite_recue || 0);
                    return (
                      <div className="order-line-row" key={l.ligne_commande_id}>
                        <input value={`${l.produit_nom} (Cmd: ${l.quantite_commandee})`} readOnly />
                        <input
                          type="number"
                          min="0"
                          value={l.quantite_recue}
                          onChange={(e) => changerLigne(idx, 'quantite_recue', e.target.value)}
                          title="Quantité reçue"
                          required
                        />
                        <select
                          value={l.etat}
                          onChange={(e) => changerLigne(idx, 'etat', e.target.value)}
                        >
                          {Object.entries(ETATS_LIGNE).map(([cle, label]) => (
                            <option key={cle} value={cle}>
                              {label}
                            </option>
                          ))}
                        </select>
                        <span className="order-line-subtotal">
                          Écart : {ecart}
                        </span>
                        <span />
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="form-grid">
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
