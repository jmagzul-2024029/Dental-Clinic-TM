import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Protege rutas según autenticación y rol.
 * - Si no hay sesión, redirige a /login guardando la ruta de origen.
 * - Si hay sesión pero el rol no está permitido, redirige al panel correspondiente.
 */
export default function ProtectedRoute({ children, roles }) {
  const { currentUser } = useAuth();
  const location = useLocation();

  if (!currentUser) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (roles && !roles.includes(currentUser.role)) {
    const fallback =
      currentUser.role === 'super_admin'
        ? '/panel/super'
        : currentUser.role === 'admin'
          ? '/panel/admin'
          : '/panel/mis-citas';
    return <Navigate to={fallback} replace />;
  }

  return children;
}
