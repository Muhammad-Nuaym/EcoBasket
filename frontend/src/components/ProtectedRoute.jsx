import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, adminOnly = false }) => {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container page-section" style={{ textAlign: 'center' }}>
        <p style={{ color: 'var(--color-charcoal-muted)' }}>Verifying session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (adminOnly && !isAdmin) {
    return (
      <div className="container page-section">
        <div className="card" style={{ padding: '2rem', maxWidth: '520px', margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ marginBottom: '0.5rem' }}>Admin Access Required</h2>
          <p style={{ color: 'var(--color-charcoal-muted)' }}>
            This section is restricted to EcoBasket administrator accounts.
          </p>
        </div>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
