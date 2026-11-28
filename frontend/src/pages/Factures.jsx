import { useEffect, useState } from 'react';
import factureService from '../services/factureService';
import paiementService from '../services/paiementService';
import { exporterFacturePDF, exporterListeFacturesPDF } from '../utils/pdfExport';
import Icon from '../components/Icon';

const STATUTS = {
  en_attente: { label: 'En attente', classe: 'warning' },
  payee: { label: 'Payée', classe: 'success' },
  en_retard: { label: 'En retard', classe: 'danger' },
  annulee: { label: 'Annulée', classe: 'info' },
};

const MODES_PAIEMENT = {
  virement: 'Virement bancaire',
  cheque: 'Chèque',
  especes: 'Espèces',
  carte: 'Carte bancaire',
};

const formulaireVide = {
  commande_id: '',
  reception_id: '',
  fournisseur_id: '',
  date_facture: new Date().toISOString().slice(0, 10),
  date_echeance: '',
  montant_ht: '',
  tva: 20,
  statut: 'en_attente',
};

const formatMontant = (valeur) =>
  Number(valeur || 0).toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + ' MAD';

const formatDate = (valeur) =>
  valeur ? new Date(valeur).toLocaleDateString('fr-FR') : '-';

export default function Factures() {
  const [liste, setListe] = useState([]);
  const [commandes, setCommandes] = useState([]);
  const [receptions, setReceptions] = useState([]);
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

  const [factureAPayer, setFactureAPayer] = useState(null);
  const [paiementForm, setPaiementForm] = useState(() => ({
    date_paiement: new Date().toISOString().slice(0, 10),
    montant: '',
    mode_paiement: 'virement',
    reference: '',
    remarques: '',
  }));
  const [paiementError, setPaiementError] = useState('');
  const [savingPaiement, setSavingPaiement] = useState(false);

  useEffect(() => {
    Promise.all([factureService.listerCommandes(), factureService.listerReceptions()])
      .then(([cmds, recs]) => {
        setCommandes(cmds);
        setReceptions(recs);
      })
      .catch(() => setError('Impossible de charger les commandes et réceptions.'));
  }, [refresh]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      factureService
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
        .catch(() => setError('Impossible de charger les factures.'))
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

  const ouvrirModification = (facture) => {
    setEditId(facture.id);
    setForm({
      commande_id: facture.commande_id,
      reception_id: facture.reception_id || '',
      fournisseur_id: facture.fournisseur_id,
      date_facture: facture.date_facture?.slice(0, 10) || '',
      date_echeance: facture.date_echeance?.slice(0, 10) || '',
      montant_ht: facture.montant_ht,
      tva: facture.tva,
      statut: facture.statut,
    });
    setFormError('');
    setModalOuvert(true);
  };

  const ouvrirPaiement = (facture) => {
    const paye = Number(facture.montant_paye || 0);
    const reste = Math.max(0, Number(facture.montant_ttc || 0) - paye);
    setFactureAPayer(facture);
    setPaiementForm({
      date_paiement: new Date().toISOString().slice(0, 10),
      montant: reste.toFixed(2),
      mode_paiement: 'virement',
      reference: '',
      remarques: '',
    });
    setPaiementError('');
  };

  const changerChamp = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const changerCommande = (e) => {
    const id = e.target.value;
    const commande = commandes.find((c) => String(c.id) === id);
    setForm({
      ...form,
      commande_id: id,
      reception_id: '',
      fournisseur_id: commande ? commande.fournisseur_id : '',
      montant_ht: !editId && commande ? commande.montant_total : form.montant_ht,
    });
  };

  const receptionsDeLaCommande = receptions.filter(
    (r) => String(r.commande_id) === String(form.commande_id)
  );

  const apercuTtc =
    Number(form.montant_ht || 0) * (1 + Number(form.tva || 0) / 100);

  const enregistrer = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);

    const payload = {
      ...form,
      reception_id: form.reception_id || null,
      date_echeance: form.date_echeance || null,
    };

    try {
      if (editId) {
        await factureService.modifier(editId, payload);
      } else {
        await factureService.creer(payload);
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

  const enregistrerPaiement = async (e) => {
    e.preventDefault();
    setPaiementError('');
    setSavingPaiement(true);

    try {
      await paiementService.creer({
        facture_id: factureAPayer.id,
        date_paiement: paiementForm.date_paiement,
        montant: paiementForm.montant,
        mode_paiement: paiementForm.mode_paiement,
        reference: paiementForm.reference || null,
        remarques: paiementForm.remarques || null,
        statut: 'valide',
      });
      setFactureAPayer(null);
      setRefresh((n) => n + 1);
    } catch (err) {
      const erreurs = err.response?.data?.errors;
      setPaiementError(
        erreurs
          ? Object.values(erreurs).flat()[0]
          : err.response?.data?.message || 'Paiement impossible.'
      );
    } finally {
      setSavingPaiement(false);
    }
  };

  const supprimer = async (facture) => {
    const confirme = window.confirm(`Supprimer la facture ${facture.numero} ?`);
    if (!confirme) return;

    try {
      await factureService.supprimer(facture.id);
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
          <h1>Factures</h1>
          <p>{meta.total} facture(s) enregistrée(s)</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn btn-secondary"
            onClick={() => exporterListeFacturesPDF(liste)}
            title="Exporter toute la liste en PDF"
          >
            <Icon name="download" size={16} /> Export PDF
          </button>
          <button className="btn btn-inline" onClick={ouvrirCreation}>
            + Nouvelle facture
          </button>
        </div>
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
                <th>Commande</th>
                <th>Date</th>
                <th>Échéance</th>
                <th>Total TTC</th>
                <th>Payé / Reste</th>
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
                    Aucune facture trouvée.
                  </td>
                </tr>
              )}

              {!loading &&
                liste.map((f) => {
                  const paye = Number(f.montant_paye || 0);
                  const reste = Math.max(0, Number(f.montant_ttc || 0) - paye);

                  return (
                    <tr key={f.id}>
                      <td>
                        <strong>{f.numero}</strong>
                      </td>
                      <td>{f.fournisseur?.nom || '-'}</td>
                      <td>{f.commande?.numero || '-'}</td>
                      <td>{formatDate(f.date_facture)}</td>
                      <td>{formatDate(f.date_echeance)}</td>
                      <td>{formatMontant(f.montant_ttc)}</td>
                      <td>
                        <div>{formatMontant(paye)}</div>
                        {reste > 0 && (
                          <small className="muted">Reste : {formatMontant(reste)}</small>
                        )}
                      </td>
                      <td>
                        <span className={'badge ' + (STATUTS[f.statut]?.classe || 'info')}>
                          {STATUTS[f.statut]?.label || f.statut}
                        </span>
                      </td>
                      <td>
                        <div className="actions">
                          {f.statut !== 'payee' && f.statut !== 'annulee' && (
                            <button className="btn-sm pay" onClick={() => ouvrirPaiement(f)}>
                              Payer
                            </button>
                          )}
                          <button className="btn-sm edit" onClick={() => ouvrirModification(f)}>
                            Modifier
                          </button>
                          <button
                            className="btn-sm"
                            style={{ background: '#6366f1', color: '#fff' }}
                            onClick={() => exporterFacturePDF(f)}
                            title="Télécharger PDF"
                          >
                            PDF
                          </button>
                          <button className="btn-sm delete" onClick={() => supprimer(f)}>
                            Supprimer
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
            <h2>{editId ? 'Modifier la facture' : 'Nouvelle facture'}</h2>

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
                        {c.numero} - {c.fournisseur?.nom} ({formatMontant(c.montant_total)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group full">
                  <label htmlFor="reception_id">Réception (facultatif)</label>
                  <select
                    id="reception_id"
                    name="reception_id"
                    value={form.reception_id}
                    onChange={changerChamp}
                    disabled={!form.commande_id}
                  >
                    <option value="">Aucune</option>
                    {receptionsDeLaCommande.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.numero}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="date_facture">Date de facture</label>
                  <input
                    id="date_facture"
                    name="date_facture"
                    type="date"
                    value={form.date_facture}
                    onChange={changerChamp}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="date_echeance">Date d'échéance</label>
                  <input
                    id="date_echeance"
                    name="date_echeance"
                    type="date"
                    value={form.date_echeance}
                    onChange={changerChamp}
                    min={form.date_facture || undefined}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="montant_ht">Montant HT (MAD)</label>
                  <input
                    id="montant_ht"
                    name="montant_ht"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.montant_ht}
                    onChange={changerChamp}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="tva">TVA (%)</label>
                  <input
                    id="tva"
                    name="tva"
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={form.tva}
                    onChange={changerChamp}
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

                <div className="form-group">
                  <label>Total TTC (aperçu)</label>
                  <input value={formatMontant(apercuTtc)} readOnly />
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

      {factureAPayer && (
        <div className="modal-overlay" onClick={() => setFactureAPayer(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Payer la facture {factureAPayer.numero}</h2>

            <div className="summary-box">
              <div>
                <span>Fournisseur</span>
                <strong>{factureAPayer.fournisseur?.nom || '-'}</strong>
              </div>
              <div>
                <span>Total TTC</span>
                <strong>{formatMontant(factureAPayer.montant_ttc)}</strong>
              </div>
              <div>
                <span>Reste à payer</span>
                <strong>
                  {formatMontant(
                    Math.max(
                      0,
                      Number(factureAPayer.montant_ttc || 0) -
                        Number(factureAPayer.montant_paye || 0)
                    )
                  )}
                </strong>
              </div>
            </div>

            {paiementError && <div className="error-msg">{paiementError}</div>}

            <form onSubmit={enregistrerPaiement}>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="p_date">Date de paiement</label>
                  <input
                    id="p_date"
                    type="date"
                    value={paiementForm.date_paiement}
                    onChange={(e) =>
                      setPaiementForm({ ...paiementForm, date_paiement: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="p_montant">Montant (MAD)</label>
                  <input
                    id="p_montant"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={paiementForm.montant}
                    onChange={(e) =>
                      setPaiementForm({ ...paiementForm, montant: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="p_mode">Mode de paiement</label>
                  <select
                    id="p_mode"
                    value={paiementForm.mode_paiement}
                    onChange={(e) =>
                      setPaiementForm({ ...paiementForm, mode_paiement: e.target.value })
                    }
                  >
                    {Object.entries(MODES_PAIEMENT).map(([cle, label]) => (
                      <option key={cle} value={cle}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="p_ref">Référence (n° chèque / virement)</label>
                  <input
                    id="p_ref"
                    value={paiementForm.reference}
                    onChange={(e) =>
                      setPaiementForm({ ...paiementForm, reference: e.target.value })
                    }
                  />
                </div>

                <div className="form-group full">
                  <label htmlFor="p_remarques">Remarques</label>
                  <input
                    id="p_remarques"
                    value={paiementForm.remarques}
                    onChange={(e) =>
                      setPaiementForm({ ...paiementForm, remarques: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-sm cancel"
                  onClick={() => setFactureAPayer(null)}
                >
                  Annuler
                </button>
                <button className="btn btn-inline" type="submit" disabled={savingPaiement}>
                  {savingPaiement ? 'Validation...' : 'Confirmer le paiement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
