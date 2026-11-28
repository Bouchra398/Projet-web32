import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import PrivateRoute from './components/PrivateRoute';
import RoleRoute from './components/RoleRoute';
import Dashboard from './pages/Dashboard';
import Fournisseurs from './pages/Fournisseurs';
import Login from './pages/Login';
import Register from './pages/Register';
import Commandes from './pages/Commandes';
import Receptions from './pages/Receptions';
import Factures from './pages/Factures';
import Produits from './pages/Produits';
import Paiements from './pages/Paiements';
import Profil from './pages/Profil';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        element={
          <PrivateRoute>
            <Layout />
          </PrivateRoute>
        }
      >
        <Route path="/" element={<Dashboard />} />
        <Route path="/profil" element={<Profil />} />
        <Route
          path="/fournisseurs"
          element={
            <RoleRoute path="/fournisseurs">
              <Fournisseurs />
            </RoleRoute>
          }
        />
        <Route
          path="/produits"
          element={
            <RoleRoute path="/produits">
              <Produits />
            </RoleRoute>
          }
        />
        <Route
          path="/commandes"
          element={
            <RoleRoute path="/commandes">
              <Commandes />
            </RoleRoute>
          }
        />
        <Route
          path="/receptions"
          element={
            <RoleRoute path="/receptions">
              <Receptions />
            </RoleRoute>
          }
        />
        <Route
          path="/factures"
          element={
            <RoleRoute path="/factures">
              <Factures />
            </RoleRoute>
          }
        />
        <Route
          path="/paiements"
          element={
            <RoleRoute path="/paiements">
              <Paiements />
            </RoleRoute>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
