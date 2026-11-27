import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { peutVoirPage } from '../utils/roles';

export default function RoleRoute({ path, children }) {
  const { user } = useAuth();

  if (!peutVoirPage(user?.role, path)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
