import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const ProtectedRoute = ({ 
  children, 
  requiredRoles = [], 
  requireAuth = true,
  restrictIfAuthenticated = false,
  restrictToRole = false,
  redirectTo = '/sign-in'
}) => {
  const { user, isLoading, isAuthenticated, hasPermission } = useAuth();

  // Mostrar loading mientras se verifica la autenticación
  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Verificando permisos...</p>
        </div>
      </div>
    );
  }

  // Si está autenticado pero no debería estar (evitar login infinito)
  if (restrictIfAuthenticated && isAuthenticated) {
    const userRole = user?.role;
    const roleRoutes = {
      'ADMIN': '/admin',
      'MEDICO': '/medico', 
      'ENFERMERO': '/enfermero',
      'PACIENTE': '/paciente'
    };
    return <Navigate to={roleRoutes[userRole] || '/access-denied'} replace />;
  }

  // Si requiere autenticación y no está autenticado
  if (requireAuth && !isAuthenticated) {
    return <Navigate to="/sign-in" replace />;
  }

  // Si no requiere autenticación, permitir acceso
  if (!requireAuth) {
    return children;
  }

  // Si debe restringir a rol específico
  if (restrictToRole && requiredRoles.length > 0) {
    const userRole = user?.role;
    
    // Si el usuario tiene el rol correcto, permitir acceso
    if (requiredRoles.includes(userRole)) {
      return children;
    }
    
    // Si no tiene el rol, redirigir a su panel correcto
    const roleRoutes = {
      'ADMIN': '/admin',
      'MEDICO': '/medico',
      'ENFERMERO': '/enfermero', 
      'PACIENTE': '/paciente'
    };
    
    return <Navigate to={roleRoutes[userRole] || '/access-denied'} replace />;
  }

  // Verificación de permisos normal (para casos legacy)
  if (requiredRoles.length > 0 && !hasPermission(requiredRoles)) {
    return <Navigate to="/access-denied" replace />;
  }

  return children;
};

export default ProtectedRoute;