import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function Profil() {
  const { user, setUser } = useAuth();

  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    current_password: '',
    password: '',
    password_confirmation: '',
  });
  const [succès, setSuccès] = useState('');
  const [erreur, setErreur] = useState('');
  const [chargement, setChargement] = useState(false);
  const [changerMdp, setChangerMdp] = useState(false);

  const initiale = user?.name?.charAt(0).toUpperCase() || '?';

  const changerChamp = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setSuccès('');
    setErreur('');
  };

  const soumettre = async (e) => {
    e.preventDefault();
    setChargement(true);
    setSuccès('');
    setErreur('');

    const payload = { name: form.name, email: form.email };
    if (changerMdp) {
      if (!form.current_password) {
        setErreur('Veuillez entrer votre mot de passe actuel.');
        setChargement(false);
        return;
      }
      if (form.password !== form.password_confirmation) {
        setErreur('Les mots de passe ne correspondent pas.');
        setChargement(false);
        return;
      }
      if (form.password.length < 6) {
        setErreur('Le nouveau mot de passe doit contenir au moins 6 caractères.');
        setChargement(false);
        return;
      }
      payload.current_password = form.current_password;
      payload.password = form.password;
      payload.password_confirmation = form.password_confirmation;
    }

    try {
      const res = await api.put('/profile', payload);
      setSuccès('Profil mis à jour avec succès !');
      if (setUser) setUser(res.data.user);
      setForm((f) => ({ ...f, current_password: '', password: '', password_confirmation: '' }));
      setChangerMdp(false);
    } catch (err) {
      const msg = err.response?.data?.message
        || Object.values(err.response?.data?.errors || {})[0]?.[0]
        || 'Une erreur est survenue.';
      setErreur(msg);
    } finally {
      setChargement(false);
    }
  };

  const couleurRole = { acheteur: '#6366f1', magasinier: '#06b6d4', comptable: '#10b981' };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Mon Profil</h1>
          <p>Modifier vos informations personnelles et votre mot de passe.</p>
        </div>
      </div>

      <div className="profil-layout">
        {/* Carte identité */}
        <div className="profil-card">
          <div
            className="profil-avatar"
            style={{ background: couleurRole[user?.role] || '#6366f1' }}
          >
            {initiale}
          </div>
          <h2>{user?.name}</h2>
          <p className="muted">{user?.email}</p>
          <span
            className="role-badge"
            style={{ background: couleurRole[user?.role] || '#6366f1' }}
          >
            {user?.role?.charAt(0).toUpperCase() + user?.role?.slice(1)}
          </span>
        </div>

        {/* Formulaire */}
        <div className="panel profil-form-panel">
          <h2>Informations personnelles</h2>

          {succès && <div className="success-msg">✅ {succès}</div>}
          {erreur && <div className="error-msg">⚠️ {erreur}</div>}

          <form onSubmit={soumettre}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="name">Nom complet</label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  value={form.name}
                  onChange={changerChamp}
                  required
                  placeholder="Votre nom"
                />
              </div>
              <div className="form-group">
                <label htmlFor="email">Adresse e-mail</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={changerChamp}
                  required
                  placeholder="votre@email.com"
                />
              </div>
            </div>

            <div className="form-group">
              <label>Rôle</label>
              <input
                type="text"
                value={user?.role?.charAt(0).toUpperCase() + user?.role?.slice(1)}
                disabled
                style={{ opacity: 0.6, cursor: 'not-allowed' }}
              />
              <small className="muted">Le rôle ne peut pas être modifié.</small>
            </div>

            <hr className="separator" />

            <div className="toggle-mdp">
              <label>
                <input
                  type="checkbox"
                  checked={changerMdp}
                  onChange={() => {
                    setChangerMdp((v) => !v);
                    setForm((f) => ({ ...f, current_password: '', password: '', password_confirmation: '' }));
                  }}
                />
                &nbsp;Changer mon mot de passe
              </label>
            </div>

            {changerMdp && (
              <div className="mdp-section">
                <div className="form-group">
                  <label htmlFor="current_password">Mot de passe actuel</label>
                  <input
                    id="current_password"
                    name="current_password"
                    type="password"
                    value={form.current_password}
                    onChange={changerChamp}
                    placeholder="••••••••"
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="password">Nouveau mot de passe</label>
                    <input
                      id="password"
                      name="password"
                      type="password"
                      value={form.password}
                      onChange={changerChamp}
                      placeholder="••••••••"
                      minLength={6}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="password_confirmation">Confirmer</label>
                    <input
                      id="password_confirmation"
                      name="password_confirmation"
                      type="password"
                      value={form.password_confirmation}
                      onChange={changerChamp}
                      placeholder="••••••••"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={chargement}>
                {chargement ? 'Enregistrement...' : 'Enregistrer les modifications'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
