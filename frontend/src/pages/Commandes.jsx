import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import commandeService from '../services/commandeService';
import { peutGerer } from '../utils/roles';
import { exporterCommandePDF, exporterListeCommandesPDF } from '../utils/pdfExport';
import Icon from '../components/Icon';

const STATUTS = {
  brouillon: { label: 'Brouillon', classe: 'info' },
  envoyee: { label: 'Envoyée', classe: 'warning' },
  recue: { label: 'Reçue', classe: 'success' },
  annulee: { label: 'Annulée', classe: 'danger' },
};

const ligneVide = () => ({
  produit_id: '',
  quantite: 1,
  prix_unitaire: '',
});

const formulaireVide = () => ({
  fournisseur_id: '',
  date_commande: new Date().toISOString().slice(0, 10),
  date_livraison_prevue: '',
  statut: 'brouillon',
  montant_total: '',
  remarques: '',
});

const formatMontant = (valeur) =>
  Number(valeur || 0).toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + ' MAD';

const formatDate = (valeur) =>
  valeur ? new Date(valeur).toLocaleDateString('fr-FR') : '-';

export default function Commandes() {
  const { user } = useAuth();
  const canManage = peutGerer(user?.role, 'commandes');
  const showMontant = user?.role !== 'magasinier';
  const [liste, setListe] = useState([]);
  const [fournisseurs, setFournisseurs] = useState([]);
  const [produits, setProduits] = useState([]);
  const [typesProduits, setTypesProduits] = useState([]);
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
  const [lignes, setLignes] = useState([ligneVide()]);
  const [typeProduitFiltre, setTypeProduitFiltre] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!canManage) return;

    Promise.all([
      commandeService.listerFournisseurs(),
      commandeService.listerProduits(),
      commandeService.listerTypesProduits(),
    ])
      .then(([listeFournisseurs, listeProduits, listeTypes]) => {
        setFournisseurs(listeFournisseurs);
        setProduits(listeProduits);
        setTypesProduits(listeTypes);
      })
      .catch(() => setError('Impossible de charger les fournisseurs ou produits.'));
  }, [refresh, canManage]);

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
    setForm(formulaireVide());
    setLignes([ligneVide()]);
    setTypeProduitFiltre('');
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
    setLignes(
      commande.lignes?.length > 0
        ? commande.lignes.map((l) => ({
            produit_id: String(l.produit_id),
            quantite: l.quantite,
            prix_unitaire: l.prix_unitaire,
          }))
        : []
    );
    setTypeProduitFiltre('');
    setFormError('');
    setModalOuvert(true);
  };

  const changerChamp = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const ajouterLigne = () => {
    setLignes((prev) => [...prev, ligneVide()]);
  };

  const supprimerLigne = (index) => {
    setLignes((prev) => prev.filter((_, i) => i !== index));
  };

  const changerLigne = (index, champ, valeur) => {
    setLignes((prev) =>
      prev.map((ligne, i) => {
        if (i !== index) return ligne;
        if (champ === 'produit_id') {
          const produit = produits.find((p) => String(p.id) === String(valeur));
          return {
            ...ligne,
            produit_id: valeur,
            prix_unitaire: produit ? produit.prix_reference : '',
          };
        }
        return { ...ligne, [champ]: valeur };
      })
    );
  };

  const lignesValides = lignes.filter((l) => l.produit_id);
  const totalCalcule = lignesValides.reduce(
    (acc, l) => acc + Number(l.quantite || 0) * Number(l.prix_unitaire || 0),
    0
  );

  const produitsDisponiblesPourLigne = (produitActuelId) => {
    return produits.filter((p) => {
      if (String(p.id) === String(produitActuelId)) return true;
      if (typeProduitFiltre && String(p.type_produit_id) !== String(typeProduitFiltre)) {
        return false;
      }
      return true;
    });
  };

  const enregistrer = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!editId && lignesValides.length === 0 && !form.montant_total) {
      setFormError('Veuillez choisir au moins un produit pour la commande.');
      return;
    }

    setSaving(true);

    const payload = {
      ...form,
      date_livraison_prevue: form.date_livraison_prevue || null,
      remarques: form.remarques || null,
      montant_total: lignesValides.length > 0 ? totalCalcule : form.montant_total,
    };

    if (lignesValides.length > 0 || editId) {
      payload.lignes = lignesValides.map((l) => ({
        produit_id: Number(l.produit_id),
        quantite: Number(l.quantite || 1),
        prix_unitaire: l.prix_unitaire !== '' ? Number(l.prix_unitaire) : null,
      }));
    }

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
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <button
            className="btn btn-secondary"
            onClick={() => exporterListeCommandesPDF(liste)}
            title="Exporter la liste en PDF"
          >
            <Icon name="download" size={16} /> Export PDF
          </button>
          {canManage ? (
            <button className="btn btn-inline" onClick={ouvrirCreation}>
              + Nouvelle commande
            </button>
          ) : (
            <span className="badge info">Consultation (lecture seule)</span>
          )}
        </div>
      </div>

      <div className="panel">
        <div className="toolbar">
          <input
            className="search-input"
            type="text"
            placeholder="Rechercher par numéro, fournisseur ou produit..."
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
                <th>Produits choisis</th>
                <th>Date</th>
                <th>Livraison prévue</th>
                {showMontant && <th>Montant</th>}
                <th>Statut</th>
                {canManage && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={6 + (showMontant ? 1 : 0) + (canManage ? 1 : 0)} className="muted">
                    Chargement...
                  </td>
                </tr>
              )}

              {!loading && liste.length === 0 && (
                <tr>
                  <td colSpan={6 + (showMontant ? 1 : 0) + (canManage ? 1 : 0)} className="muted">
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
                    <td>
                      {c.lignes && c.lignes.length > 0 ? (
                        <div className="product-chips">
                          {c.lignes.slice(0, 2).map((l) => (
                            <span className="product-chip" key={l.id}>
                              <span>
                                {l.quantite}× {l.produit?.designation}
                              </span>
                              {l.produit?.type_produit?.nom && (
                                <span className="type-tag">{l.produit.type_produit.nom}</span>
                              )}
                            </span>
                          ))}
                          {c.lignes.length > 2 && (
                            <small className="muted">
                              + {c.lignes.length - 2} autre(s) produit(s)
                            </small>
                          )}
                        </div>
                      ) : (
                        <span className="muted">-</span>
                      )}
                    </td>
                    <td>{formatDate(c.date_commande)}</td>
                    <td>{formatDate(c.date_livraison_prevue)}</td>
                    {showMontant && <td>{formatMontant(c.montant_total)}</td>}
                    <td>
                      <span className={'badge ' + (STATUTS[c.statut]?.classe || 'info')}>
                        {STATUTS[c.statut]?.label || c.statut}
                      </span>
                    </td>
                    {canManage && (
                      <td>
                        <div className="actions">
                          <button className="btn-sm edit" onClick={() => ouvrirModification(c)}>
                            Modifier
                          </button>
                          <button
                            className="btn-sm"
                            style={{ background: '#6366f1', color: '#fff' }}
                            onClick={() => exporterCommandePDF(c)}
                            title="Télécharger PDF"
                          >
                            PDF
                          </button>
                          <button className="btn-sm delete" onClick={() => supprimer(c)}>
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
            <h2>{editId ? 'Modifier la commande' : 'Nouvelle commande'}</h2>

            {formError && <div className="error-msg">{formError}</div>}

            <form onSubmit={enregistrer}>
              <div className="form-grid">
                <div className="form-group">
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
                    min={form.date_commande || undefined}
                  />
                </div>
              </div>

              <div className="order-lines-box">
                <div className="order-lines-header">
                  <strong>Produits souhaités par l'acheteur</strong>
                  <div className="order-lines-tools">
                    <select
                      className="select-sm"
                      value={typeProduitFiltre}
                      onChange={(e) => setTypeProduitFiltre(e.target.value)}
                      title="Filtrer les produits par type"
                    >
                      <option value="">Tous les types de produit</option>
                      {typesProduits.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.nom}
                        </option>
                      ))}
                    </select>
                    <button type="button" className="btn-sm edit" onClick={ajouterLigne}>
                      + Ajouter un produit
                    </button>
                  </div>
                </div>

                {produits.length === 0 ? (
                  <p className="muted" style={{ margin: '6px 0', fontSize: 13 }}>
                    Aucun produit actif enregistré. Ajoutez d'abord des produits dans l'onglet
                    Produits.
                  </p>
                ) : lignes.length === 0 ? (
                  <p className="muted" style={{ margin: '6px 0', fontSize: 13 }}>
                    Aucun produit sélectionné. Cliquez sur « + Ajouter un produit ».
                  </p>
                ) : (
                  lignes.map((ligne, index) => {
                    const sousTotal =
                      Number(ligne.quantite || 0) * Number(ligne.prix_unitaire || 0);
                    const options = produitsDisponiblesPourLigne(ligne.produit_id);

                    return (
                      <div className="order-line-row" key={index}>
                        <select
                          value={ligne.produit_id}
                          onChange={(e) => changerLigne(index, 'produit_id', e.target.value)}
                          required
                        >
                          <option value="">Choisir un produit...</option>
                          {options.map((p) => (
                            <option key={p.id} value={p.id}>
                              [{p.type_produit?.nom || 'Sans type'}] {p.designation} (
                              {Number(p.prix_reference).toFixed(2)} MAD / {p.unite})
                            </option>
                          ))}
                        </select>

                        <input
                          type="number"
                          min="1"
                          value={ligne.quantite}
                          onChange={(e) => changerLigne(index, 'quantite', e.target.value)}
                          title="Quantité"
                          required
                        />

                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={ligne.prix_unitaire}
                          onChange={(e) => changerLigne(index, 'prix_unitaire', e.target.value)}
                          placeholder="Prix unit."
                          title="Prix unitaire (MAD)"
                          required
                        />

                        <span className="order-line-subtotal">{formatMontant(sousTotal)}</span>

                        <button
                          type="button"
                          className="order-line-remove"
                          onClick={() => supprimerLigne(index)}
                          title="Retirer cette ligne"
                        >
                          ✕
                        </button>
                      </div>
                    );
                  })
                )}

                <div className="order-total-bar">
                  <span>Montant total calculé</span>
                  <strong>
                    {formatMontant(lignesValides.length > 0 ? totalCalcule : form.montant_total)}
                  </strong>
                </div>
              </div>

              <div className="form-grid">
                {lignesValides.length === 0 && (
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
                )}

                <div className={'form-group' + (lignesValides.length > 0 ? ' full' : '')}>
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
