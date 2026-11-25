import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';

const liens = [
  { to: '/', label: 'Tableau de bord', icon: 'dashboard' },
  { to: '/fournisseurs', label: 'Fournisseurs', icon: 'fournisseurs' },
  { to: '/commandes', label: 'Commandes', icon: 'commandes' },
  { to: '/receptions', label: 'Réceptions', icon: 'receptions' },
  { to: '/factures', label: 'Factures', icon: 'factures' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const initiale = user?.name?.charAt(0).toUpperCase() || '?';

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
          {liens.map((lien) => (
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
          <div className="avatar">{initiale}</div>
          <div className="user-info">
            <strong>{user?.name}</strong>
            <small>{user?.role}</small>
          </div>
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