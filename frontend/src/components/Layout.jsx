import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { peutVoirPage } from '../utils/roles';
import Icon from './Icon';

const liens = [
  { to: '/', label: 'Tableau de bord', icon: 'dashboard' },
  { to: '/fournisseurs', label: 'Fournisseurs', icon: 'fournisseurs' },
  { to: '/produits', label: 'Produits', icon: 'produits' },
  { to: '/commandes', label: 'Commandes', icon: 'commandes' },
  { to: '/receptions', label: 'Réceptions', icon: 'receptions' },
  { to: '/factures', label: 'Factures', icon: 'factures' },
  { to: '/paiements', label: 'Paiements', icon: 'paiements' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const initiale = user?.name?.charAt(0).toUpperCase() || '?';
  const liensVisibles = liens.filter((lien) => peutVoirPage(user?.role, lien.to));

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">G</div>
          <div className="brand-text">
            <strong>GestAchats</strong>
            <small>Fournisseurs et achats</small>
          </div>
        </div>

        <nav className="menu">
          {liensVisibles.map((lien) => (
            <NavLink
              key={lien.to}
              to={lien.to}
              end={lien.to === '/'}
              className={({ isActive }) =>
                'menu-link' + (isActive ? ' active' : '')
              }
            >
              <Icon name={lien.icon} />
              <span>{lien.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="user-card">
          <button
            className="user-card-inner"
            onClick={() => navigate('/profil')}
            title="Mon profil"
          >
            <div className="avatar">{initiale}</div>
            <div className="user-info">
              <strong>{user?.name}</strong>
              <small>{user?.role}</small>
            </div>
          </button>
          <button className="logout-btn" onClick={logout} title="Déconnexion">
            <Icon name="logout" size={18} />
          </button>
        </div>
      </aside>

      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
