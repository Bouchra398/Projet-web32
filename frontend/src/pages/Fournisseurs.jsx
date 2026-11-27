import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import fournisseurService from '../services/fournisseurService';
import { peutGerer } from '../utils/roles';

const formulaireVide = {
  nom: '',
  email: '',
  telephone: '',
  adresse: '',
  ville: '',
  statut: 'actif',
};

export default function Fournisseurs() {
  const { user } = useAuth();
  const canManage = peutGerer(user?.role, 'fournisseurs');
  const [liste, setListe] = useState([]);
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
    const timer = setTimeout(() => {
      setLoading(true);
      fournisseurService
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
        .catch(() => setError('Impossible de charger les fournisseurs.'))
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

  const ouvrirModification = (fournisseur) => {
    setEditId(fournisseur.id);
    setForm({
      nom: fournisseur.nom || '',
      email: fournisseur.email || '',
      telephone: fournisseur.telephone || '',
      adresse: fournisseur.adresse || '',
      ville: fournisseur.ville || '',
      statut: fournisseur.statut || 'actif',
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

    try {
      if (editId) {
        await fournisseurService.modifier(editId, form);
      } else {
        await fournisseurService.creer(form);
      }
      setModalOuvert(false);
      setRefresh((n) => n + 1);
    } catch (err) {
      const erreurs = err.response?.data?.errors;
      setFormError(
        erreurs
          ? Object.values(erreurs).flat()[0]
          : "Enregistrement impossible. Vérifiez que le serveur est lancé."
      );
    } finally {
      setSaving(false);
    }
  };

  const supprimer = async (fournisseur) => {
    const confirme = window.confirm(
      `Supprimer "${fournisseur.nom}" ?\nSes commandes et factures seront aussi supprimées.`
    );
    if (!confirme) return;

    try {
      await fournisseurService.supprimer(fournisseur.id);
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
          <h1>Fournisseurs</h1>
          <p>{meta.total} fournisseur(s) enregistré(s)</p>
        </div>
        {canManage ? (
          <button className="btn btn-inline" onClick={ouvrirCreation}>
            + Nouveau fournisseur
          </button>
        ) : (
          <span className="badge info">Consultation (lecture seule)</span>
        )}
      </div>

      <div className="panel">
        <div className="toolbar">
          <input
            className="search-input"
            type="text"
            placeholder="Rechercher par nom, email ou ville..."
            value={search}
            onChange={changerRecherche}
          />
          <select className="select" value={statut} onChange={changerStatut}>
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
                <th>Nom</th>
                <th>Email</th>
                <th>Téléphone</th>
                <th>Ville</th>
                <th>Statut</th>
                {canManage && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={canManage ? 6 : 5} className="muted">
                    Chargement...
                  </td>
                </tr>
              )}

              {!loading && liste.length === 0 && (
                <tr>
                  <td colSpan={canManage ? 6 : 5} className="muted">
                    Aucun fournisseur trouvé.
                  </td>
                </tr>
              )}

              {!loading &&
                liste.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <strong>{f.nom}</strong>
                    </td>
                    <td>{f.email}</td>
                    <td>{f.telephone || '-'}</td>
                    <td>{f.ville || '-'}</td>
                    <td>
                      <span
                        className={
                          'badge ' + (f.statut === 'actif' ? 'success' : 'danger')
                        }
                      >
                        {f.statut}
                      </span>
                    </td>
                    {canManage && (
                      <td>
                        <div className="actions">
                          <button
                            className="btn-sm edit"
                            onClick={() => ouvrirModification(f)}
                          >
                            Modifier
                          </button>
                          <button
                            className="btn-sm delete"
                            onClick={() => supprimer(f)}
                          >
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
            <h2>{editId ? 'Modifier le fournisseur' : 'Nouveau fournisseur'}</h2>

            {formError && <div className="error-msg">{formError}</div>}

            <form onSubmit={enregistrer}>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="nom">Nom</label>
                  <input
                    id="nom"
                    name="nom"
                    value={form.nom}
                    onChange={changerChamp}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="email">Email</label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={changerChamp}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="telephone">Téléphone</label>
                  <input
                    id="telephone"
                    name="telephone"
                    value={form.telephone}
                    onChange={changerChamp}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="ville">Ville</label>
                  <input
                    id="ville"
                    name="ville"
                    value={form.ville}
                    onChange={changerChamp}
                  />
                </div>

                <div className="form-group full">
                  <label htmlFor="adresse">Adresse</label>
                  <input
                    id="adresse"
                    name="adresse"
                    value={form.adresse}
                    onChange={changerChamp}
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
                    <option value="actif">Actif</option>
                    <option value="inactif">Inactif</option>
                  </select>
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