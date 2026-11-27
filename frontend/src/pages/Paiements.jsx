import { useEffect, useState } from 'react';
import paiementService from '../services/paiementService';

const MODES = {
  virement: 'Virement bancaire',
  cheque: 'Chèque',
  especes: 'Espèces',
  carte: 'Carte bancaire',
};

const STATUTS = {
  valide: { label: 'Validé', classe: 'success' },
  en_attente: { label: 'En attente', classe: 'warning' },
  annule: { label: 'Annulé', classe: 'danger' },
};

const formulaireVide = () => ({
  facture_id: '',
  date_paiement: new Date().toISOString().slice(0, 10),
  montant: '',
  mode_paiement: 'virement',
  reference: '',
  statut: 'valide',
  remarques: '',
});

const formatMontant = (valeur) =>
  Number(valeur || 0).toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + ' MAD';

const formatDate = (valeur) =>
  valeur ? new Date(valeur).toLocaleDateString('fr-FR') : '-';

export default function Paiements() {
  const [liste, setListe] = useState([]);
  const [factures, setFactures] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [modeFiltre, setModeFiltre] = useState('');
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
    paiementService
      .listerFactures()
      .then(setFactures)
      .catch(() => setError('Impossible de charger les factures.'));
  }, [refresh]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      paiementService
        .lister({ search, mode_paiement: modeFiltre, statut, page })
        .then((data) => {
          setListe(data.data);
          setMeta({
            current_page: data.current_page,
            last_page: data.last_page,
            total: data.total,
          });
          setError('');
        })
        .catch(() => setError('Impossible de charger les paiements.'))
        .finally(() => setLoading(false));
    }, 300);

    return () => clearTimeout(timer);
  }, [search, modeFiltre, statut, page, refresh]);

  const ouvrirCreation = () => {
    setEditId(null);
    setForm(formulaireVide());
    setFormError('');
    setModalOuvert(true);
  };

  const ouvrirModification = (paiement) => {
    setEditId(paiement.id);
    setForm({
      facture_id: String(paiement.facture_id),
      date_paiement: paiement.date_paiement?.slice(0, 10) || '',
      montant: paiement.montant,
      mode_paiement: paiement.mode_paiement,
      reference: paiement.reference || '',
      statut: paiement.statut,
      remarques: paiement.remarques || '',
    });
    setFormError('');
    setModalOuvert(true);
  };

  const changerChamp = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const changerFacture = (e) => {
    const id = e.target.value;
    const facture = factures.find((f) => String(f.id) === id);
    const paye = Number(facture?.montant_paye || 0);
    const reste = facture ? Math.max(0, Number(facture.montant_ttc || 0) - paye) : '';

    setForm({
      ...form,
      facture_id: id,
      montant: !editId && reste !== '' ? reste.toFixed(2) : form.montant,
    });
  };

  const factureSelectionnee = factures.find((f) => String(f.id) === String(form.facture_id));
  const dejaPaye = Number(factureSelectionnee?.montant_paye || 0);
  const resteAPayer = factureSelectionnee
    ? Math.max(0, Number(factureSelectionnee.montant_ttc || 0) - dejaPaye)
    : 0;

  const enregistrer = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);

    const payload = {
      ...form,
      reference: form.reference.trim() || null,
      remarques: form.remarques.trim() || null,
    };

    try {
      if (editId) {
        await paiementService.modifier(editId, payload);
      } else {
        await paiementService.creer(payload);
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

  const supprimer = async (paiement) => {
    const confirme = window.confirm(`Supprimer le paiement ${paiement.numero} ?`);
    if (!confirme) return;

    try {
      await paiementService.supprimer(paiement.id);
      if (liste.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        setRefresh((n) => n + 1);
      }
    } catch {
      setError('Suppression impossible.');
    }
  };

  const annuler = async (paiement) => {
    const confirme = window.confirm(`Annuler le paiement ${paiement.numero} ?`);
    if (!confirme) return;

    try {
      await paiementService.annuler(paiement.id);
      setRefresh((n) => n + 1);
    } catch {
      setError('Annulation impossible.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Paiements</h1>
          <p>{meta.total} paiement(s) enregistré(s)</p>
        </div>
        <button className="btn btn-inline" onClick={ouvrirCreation}>
          + Nouveau paiement
        </button>
      </div>

      <div className="panel">
        <div className="toolbar">
          <input
            className="search-input"
            type="text"
            placeholder="Rechercher par numéro, référence, facture ou fournisseur..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <select
            className="select"
            value={modeFiltre}
            onChange={(e) => {
              setModeFiltre(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Tous les modes</option>
            {Object.entries(MODES).map(([cle, label]) => (
              <option key={cle} value={cle}>
                {label}
              </option>
            ))}
          </select>
          <select
            className="select"
            value={statut}
            onChange={(e) => {
              setStatut(e.target.value);
              setPage(1);
            }}
          >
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
                <th>Facture</th>
                <th>Fournisseur</th>
                <th>Date</th>
                <th>Mode</th>
                <th>Référence</th>
                <th>Montant</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan="9" className="muted">
                    Chargement...
                  </td>
                </tr>
              )}

              {!loading && liste.length === 0 && (
                <tr>
                  <td colSpan="9" className="muted">
                    Aucun paiement trouvé.
                  </td>
                </tr>
              )}

              {!loading &&
                liste.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.numero}</strong>
                    </td>
                    <td>{p.facture?.numero || '-'}</td>
                    <td>{p.facture?.fournisseur?.nom || '-'}</td>
                    <td>{formatDate(p.date_paiement)}</td>
                    <td>{MODES[p.mode_paiement] || p.mode_paiement}</td>
                    <td>{p.reference || '-'}</td>
                    <td>
                      <strong>{formatMontant(p.montant)}</strong>
                    </td>
                    <td>
                      <span className={'badge ' + (STATUTS[p.statut]?.classe || 'info')}>
                        {STATUTS[p.statut]?.label || p.statut}
                      </span>
                    </td>
                    <td>
                      <div className="actions">
                        <button className="btn-sm edit" onClick={() => ouvrirModification(p)}>
                          Modifier
                        </button>
                        {p.statut !== 'annule' && (
                          <button className="btn-sm cancel" onClick={() => annuler(p)}>
                            Annuler
                          </button>
                        )}
                        <button className="btn-sm delete" onClick={() => supprimer(p)}>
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
            <h2>{editId ? 'Modifier le paiement' : 'Nouveau paiement'}</h2>

            {formError && <div className="error-msg">{formError}</div>}

            <form onSubmit={enregistrer}>
              <div className="form-grid">
                <div className="form-group full">
                  <label htmlFor="facture_id">Facture à régler</label>
                  <select
                    id="facture_id"
                    name="facture_id"
                    value={form.facture_id}
                    onChange={changerFacture}
                    required
                  >
                    <option value="">Choisir une facture</option>
                    {factures
                      .filter((f) => f.statut !== 'annulee')
                      .map((f) => {
                        const reste = Math.max(
                          0,
                          Number(f.montant_ttc || 0) - Number(f.montant_paye || 0)
                        );
                        return (
                          <option key={f.id} value={f.id}>
                            {f.numero} - {f.fournisseur?.nom} (Reste : {formatMontant(reste)})
                          </option>
                        );
                      })}
                  </select>
                </div>
              </div>

              {factureSelectionnee && (
                <div className="summary-box">
                  <div>
                    <span>Total TTC</span>
                    <strong>{formatMontant(factureSelectionnee.montant_ttc)}</strong>
                  </div>
                  <div>
                    <span>Déjà payé</span>
                    <strong>{formatMontant(dejaPaye)}</strong>
                  </div>
                  <div>
                    <span>Reste à payer</span>
                    <strong>{formatMontant(resteAPayer)}</strong>
                  </div>
                </div>
              )}

              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="date_paiement">Date de paiement</label>
                  <input
                    id="date_paiement"
                    name="date_paiement"
                    type="date"
                    value={form.date_paiement}
                    onChange={changerChamp}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="montant">Montant (MAD)</label>
                  <input
                    id="montant"
                    name="montant"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.montant}
                    onChange={changerChamp}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="mode_paiement">Mode de paiement</label>
                  <select
                    id="mode_paiement"
                    name="mode_paiement"
                    value={form.mode_paiement}
                    onChange={changerChamp}
                  >
                    {Object.entries(MODES).map(([cle, label]) => (
                      <option key={cle} value={cle}>
                        {label}
                      </option>
                    ))}
                  </select>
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

                <div className="form-group">
                  <label htmlFor="reference">Référence (chèque / virement)</label>
                  <input
                    id="reference"
                    name="reference"
                    value={form.reference}
                    onChange={changerChamp}
                  />
                </div>

                <div className="form-group">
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
