import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import './AccessDenied.css';
import * as Icons from '../ui/Icons';

const AccessDenied = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleGoBack = () => {
    // Redirigir según el rol del usuario
    if (user?.role) {
      switch (user.role) {
        case 'ADMIN':
          navigate('/admin');
          break;
        case 'MEDICO':
          navigate('/medico');
          break;
        case 'ENFERMERO':
          navigate('/enfermero');
          break;
        case 'PACIENTE':
          navigate('/paciente');
          break;
        default:
          navigate('/');
      }
    } else {
      navigate('/');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/sign-in');
  };

  return (
    <div className="access-denied-container">
      <div className="access-denied-content">
        <div className="access-denied-icon">
          <Icons.AlertIcon size={48} />
        </div>
        
        <h1>Acceso Denegado</h1>
        
        <p className="access-denied-message">
          No tienes permisos para acceder a esta página
        </p>
        
        {user && (
          <div className="user-info">
            <p>
              <strong>Usuario actual:</strong> {user.role}
            </p>
            <p className="access-denied-explanation">
              Tu rol actual no tiene los permisos necesarios para ver este contenido.
            </p>
          </div>
        )}
        
        <div className="access-denied-actions">
          <button 
            onClick={handleGoBack}
            className="btn-primary"
          >
             Ir a mi panel
          </button>
          
          <button 
            onClick={handleLogout}
            className="btn-secondary"
          >
             Cerrar sesión
          </button>
        </div>
        
        <div className="contact-info">
          <p className="help-text">
            Si crees que esto es un error, contacta al administrador del sistema.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AccessDenied;