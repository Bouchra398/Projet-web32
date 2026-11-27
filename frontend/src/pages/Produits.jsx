import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import produitService from '../services/produitService';
import { peutGerer } from '../utils/roles';

const UNITES = ['unité', 'boîte', 'carton', 'lot', 'kg', 'litre', 'mètre'];

const formulaireVide = {
  reference: '',
  designation: '',
  type_produit_id: '',
  fournisseur_id: '',
  prix_reference: '',
  unite: 'unité',
  description: '',
  statut: 'actif',
};

const formatMontant = (valeur) =>
  Number(valeur || 0).toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + ' MAD';

export default function Produits() {
  const { user } = useAuth();
  const canManage = peutGerer(user?.role, 'produits');
  const [liste, setListe] = useState([]);
  const [types, setTypes] = useState([]);
  const [fournisseurs, setFournisseurs] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 });

  const [search, setSearch] = useState('');
  const [typeFiltre, setTypeFiltre] = useState('');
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

  const [ajoutTypeRapide, setAjoutTypeRapide] = useState(false);
  const [nouveauTypeNom, setNouveauTypeNom] = useState('');

  const [modalTypesOuvert, setModalTypesOuvert] = useState(false);
  const [typeForm, setTypeForm] = useState({ nom: '', description: '' });
  const [typeError, setTypeError] = useState('');
  const [savingType, setSavingType] = useState(false);

  useEffect(() => {
    const taches = [produitService.listerTypes()];
    if (canManage) {
      taches.push(produitService.listerFournisseurs());
    }

    Promise.all(taches)
      .then(([listeTypes, listeFournisseurs]) => {
        setTypes(listeTypes);
        if (listeFournisseurs) {
          setFournisseurs(listeFournisseurs);
        }
      })
      .catch(() => setError('Impossible de charger les types ou fournisseurs.'));
  }, [refresh, canManage]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      produitService
        .lister({ search, type_produit_id: typeFiltre, statut, page })
        .then((data) => {
          setListe(data.data);
          setMeta({
            current_page: data.current_page,
            last_page: data.last_page,
            total: data.total,
          });
          setError('');
        })
        .catch(() => setError('Impossible de charger les produits.'))
        .finally(() => setLoading(false));
    }, 300);

    return () => clearTimeout(timer);
  }, [search, typeFiltre, statut, page, refresh]);

  const ouvrirCreation = () => {
    setEditId(null);
    setForm(formulaireVide);
    setFormError('');
    setAjoutTypeRapide(false);
    setNouveauTypeNom('');
    setModalOuvert(true);
  };

  const ouvrirModification = (produit) => {
    setEditId(produit.id);
    setForm({
      reference: produit.reference || '',
      designation: produit.designation || '',
      type_produit_id: produit.type_produit_id || '',
      fournisseur_id: produit.fournisseur_id || '',
      prix_reference: produit.prix_reference ?? '',
      unite: produit.unite || 'unité',
      description: produit.description || '',
      statut: produit.statut || 'actif',
    });
    setFormError('');
    setAjoutTypeRapide(false);
    setNouveauTypeNom('');
    setModalOuvert(true);
  };

  const changerChamp = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const creerTypeRapide = async () => {
    if (!nouveauTypeNom.trim()) return;
    setFormError('');
    try {
      const cree = await produitService.creerType({ nom: nouveauTypeNom.trim() });
      setTypes((prev) => [...prev, cree].sort((a, b) => a.nom.localeCompare(b.nom)));
      setForm((prev) => ({ ...prev, type_produit_id: String(cree.id) }));
      setNouveauTypeNom('');
      setAjoutTypeRapide(false);
    } catch (err) {
      const erreurs = err.response?.data?.errors;
      setFormError(erreurs ? Object.values(erreurs).flat()[0] : 'Impossible de créer ce type.');
    }
  };

  const enregistrer = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);

    const payload = {
      ...form,
      reference: form.reference.trim() || null,
      fournisseur_id: form.fournisseur_id || null,
      description: form.description.trim() || null,
    };

    try {
      if (editId) {
        await produitService.modifier(editId, payload);
      } else {
        await produitService.creer(payload);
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

  const supprimer = async (produit) => {
    const confirme = window.confirm(`Supprimer le produit "${produit.designation}" ?`);
    if (!confirme) return;

    try {
      await produitService.supprimer(produit.id);
      if (liste.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        setRefresh((n) => n + 1);
      }
    } catch (err) {
      const erreurs = err.response?.data?.errors;
      setError(
        erreurs
          ? Object.values(erreurs).flat()[0]
          : err.response?.data?.message || 'Suppression impossible.'
      );
    }
  };

  const ajouterType = async (e) => {
    e.preventDefault();
    setTypeError('');
    setSavingType(true);
    try {
      await produitService.creerType({
        nom: typeForm.nom.trim(),
        description: typeForm.description.trim() || null,
      });
      setTypeForm({ nom: '', description: '' });
      setRefresh((n) => n + 1);
    } catch (err) {
      const erreurs = err.response?.data?.errors;
      setTypeError(erreurs ? Object.values(erreurs).flat()[0] : 'Ajout impossible.');
    } finally {
      setSavingType(false);
    }
  };

  const supprimerType = async (type) => {
    setTypeError('');
    try {
      await produitService.supprimerType(type.id);
      setRefresh((n) => n + 1);
    } catch (err) {
      const erreurs = err.response?.data?.errors;
      setTypeError(
        erreurs ? Object.values(erreurs).flat()[0] : 'Impossible de supprimer ce type.'
      );
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Produits</h1>
          <p>{meta.total} produit(s) enregistré(s)</p>
        </div>
        {canManage ? (
          <div className="header-actions">
            <button
              className="btn-secondary"
              type="button"
              onClick={() => {
                setTypeError('');
                setModalTypesOuvert(true);
              }}
            >
              Types de produits ({types.length})
            </button>
            <button className="btn btn-inline" onClick={ouvrirCreation}>
              + Nouveau produit
            </button>
          </div>
        ) : (
          <span className="badge info">Catalogue (lecture seule)</span>
        )}
      </div>

      <div className="panel">
        <div className="toolbar">
          <input
            className="search-input"
            type="text"
            placeholder="Rechercher par désignation, référence ou type..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <select
            className="select"
            value={typeFiltre}
            onChange={(e) => {
              setTypeFiltre(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Tous les types</option>
            {types.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nom}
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
            <option value="actif">Actif</option>
            <option value="inactif">Inactif</option>
          </select>
        </div>

        {error && <div className="error-msg">{error}</div>}

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Référence</th>
                <th>Désignation</th>
                <th>Type de produit</th>
                <th>Fournisseur</th>
                <th>Prix de référence</th>
                <th>Unité</th>
                <th>Statut</th>
                {canManage && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={canManage ? 8 : 7} className="muted">
                    Chargement...
                  </td>
                </tr>
              )}

              {!loading && liste.length === 0 && (
                <tr>
                  <td colSpan={canManage ? 8 : 7} className="muted">
                    Aucun produit trouvé.
                  </td>
                </tr>
              )}

              {!loading &&
                liste.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.reference}</strong>
                    </td>
                    <td>{p.designation}</td>
                    <td>
                      <span className="type-tag">{p.type_produit?.nom || '-'}</span>
                    </td>
                    <td>{p.fournisseur?.nom || '-'}</td>
                    <td>{formatMontant(p.prix_reference)}</td>
                    <td>{p.unite}</td>
                    <td>
                      <span className={'badge ' + (p.statut === 'actif' ? 'success' : 'danger')}>
                        {p.statut}
                      </span>
                    </td>
                    {canManage && (
                      <td>
                        <div className="actions">
                          <button className="btn-sm edit" onClick={() => ouvrirModification(p)}>
                            Modifier
                          </button>
                          <button className="btn-sm delete" onClick={() => supprimer(p)}>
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
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editId ? 'Modifier le produit' : 'Nouveau produit'}</h2>

            {formError && <div className="error-msg">{formError}</div>}

            <form onSubmit={enregistrer}>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="designation">Désignation du produit</label>
                  <input
                    id="designation"
                    name="designation"
                    value={form.designation}
                    onChange={changerChamp}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="reference">Référence (auto si vide)</label>
                  <input
                    id="reference"
                    name="reference"
                    placeholder="Ex: PRD-0001"
                    value={form.reference}
                    onChange={changerChamp}
                  />
                </div>

                <div className="form-group full">
                  <label htmlFor="type_produit_id">Type de produit</label>
                  <div className="inline-add-box">
                    <select
                      id="type_produit_id"
                      name="type_produit_id"
                      value={form.type_produit_id}
                      onChange={changerChamp}
                      required
                    >
                      <option value="">Choisir un type de produit</option>
                      {types.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.nom}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn-sm edit"
                      onClick={() => setAjoutTypeRapide((v) => !v)}
                    >
                      {ajoutTypeRapide ? 'Fermer' : '+ Type'}
                    </button>
                  </div>
                  {ajoutTypeRapide && (
                    <div className="inline-add-box">
                      <input
                        type="text"
                        placeholder="Nom du nouveau type..."
                        value={nouveauTypeNom}
                        onChange={(e) => setNouveauTypeNom(e.target.value)}
                      />
                      <button type="button" className="btn-sm pay" onClick={creerTypeRapide}>
                        Ajouter
                      </button>
                    </div>
                  )}
                </div>

                <div className="form-group full">
                  <label htmlFor="fournisseur_id">Fournisseur principal (facultatif)</label>
                  <select
                    id="fournisseur_id"
                    name="fournisseur_id"
                    value={form.fournisseur_id}
                    onChange={changerChamp}
                  >
                    <option value="">Tous / Non spécifié</option>
                    {fournisseurs.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.nom}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="prix_reference">Prix de référence (MAD)</label>
                  <input
                    id="prix_reference"
                    name="prix_reference"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.prix_reference}
                    onChange={changerChamp}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="unite">Unité</label>
                  <select id="unite" name="unite" value={form.unite} onChange={changerChamp}>
                    {UNITES.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="statut">Statut</label>
                  <select id="statut" name="statut" value={form.statut} onChange={changerChamp}>
                    <option value="actif">Actif</option>
                    <option value="inactif">Inactif</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="description">Description</label>
                  <input
                    id="description"
                    name="description"
                    value={form.description}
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

      {modalTypesOuvert && (
        <div className="modal-overlay" onClick={() => setModalTypesOuvert(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Types de produits</h2>

            {typeError && <div className="error-msg">{typeError}</div>}

            <div className="type-list">
              {types.map((t) => (
                <div className="type-item" key={t.id}>
                  <div>
                    <strong>{t.nom}</strong>
                    <small>{t.produits_count ?? 0} produit(s)</small>
                  </div>
                  <button
                    type="button"
                    className="btn-sm delete"
                    onClick={() => supprimerType(t)}
                  >
                    Supprimer
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={ajouterType}>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="type_nom">Nouveau type</label>
                  <input
                    id="type_nom"
                    value={typeForm.nom}
                    onChange={(e) => setTypeForm({ ...typeForm, nom: e.target.value })}
                    placeholder="Ex: Emballage"
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="type_desc">Description (facultatif)</label>
                  <input
                    id="type_desc"
                    value={typeForm.description}
                    onChange={(e) => setTypeForm({ ...typeForm, description: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-sm cancel"
                  onClick={() => setModalTypesOuvert(false)}
                >
                  Fermer
                </button>
                <button className="btn btn-inline" type="submit" disabled={savingType}>
                  {savingType ? 'Ajout...' : '+ Ajouter le type'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
