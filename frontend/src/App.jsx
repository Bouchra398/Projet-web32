import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import PrivateRoute from './components/PrivateRoute';
import Dashboard from './pages/Dashboard';
import Fournisseurs from './pages/Fournisseurs';
import Login from './pages/Login';
import Register from './pages/Register';
import Commandes from './pages/Commandes';
import Receptions from './pages/Receptions';
import Factures from './pages/Factures';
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
        <Route path="/fournisseurs" element={<Fournisseurs />} />
        <Route path="/commandes" element={<Commandes />} />
        <Route path="/receptions" element={<Receptions />} />
        <Route path="/factures" element={<Factures />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}