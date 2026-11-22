import React, { useState, useEffect } from 'react';
import { Card, CardBody, Button } from './index';
import './UserDetailModal.css';

const UserDetailModal = ({
  isOpen,
  onClose,
  user,
  userRole,
  isLoading,
  onEdit // Callback para abrir el modal de edición
}) => {
  const [detailedUser, setDetailedUser] = useState(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [error, setError] = useState(null);

  // Cargar detalles del usuario cuando se abre el modal
  useEffect(() => {
    if (isOpen && user && user.id && user.role) {
      loadUserDetails();
    }
  }, [isOpen, user]);

  const loadUserDetails = async () => {
    setIsLoadingDetails(true);
    setError(null);
    
    try {
      const token = localStorage.getItem('userToken');
      
      if (!token) {
        setError('No se encontró el token de autenticación');
        return;
      }

      const response = await fetch(`http://localhost:3000/api/v1/users/id/${user.role}/${user.id}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const userData = await response.json();
        setDetailedUser(userData);
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Error al cargar los detalles del usuario');
      }
    } catch (error) {
      console.error('Error al cargar detalles del usuario:', error);
      setError('Error de conexión al servidor');
    } finally {
      setIsLoadingDetails(false);
    }
  };

  if (!isOpen || !user) return null;

  // Usar los datos detallados si están disponibles, sino usar los datos básicos
  const displayUser = detailedUser || user;

  const getStatusText = (status) => {
    switch(status) {
      case 'ACTIVE': return 'activo';
      case 'PENDING': return 'pendiente';
      case 'INACTIVE': return 'inactivo';
      default: return status?.toLowerCase() || 'desconocido';
    }
  };

  const getUserTypeTitle = (type) => {
    switch(type) {
      case 'PACIENTE': return 'Paciente';
      case 'MEDICO': return 'Médico';
      case 'ENFERMERO': return 'Enfermero';
      case 'ADMIN': return 'Administrador';
      default: return 'Usuario';
    }
  };


  const renderPersonalInfo = () => (
    <div className="detail-section">
      <h4 className="detail-section__title">Información Personal</h4>
      <div className="detail-info-grid">
        <div className="detail-info-item">
          <span className="detail-label">Email</span>
          <span className="detail-value">{displayUser.email}</span>
        </div>
        
        {displayUser.age && (
          <div className="detail-info-item">
            <span className="detail-label">Edad</span>
            <span className="detail-value">{displayUser.age} años</span>
          </div>
        )}
        
        <div className="detail-info-item">
          <span className="detail-label">Teléfono</span>
          <span className="detail-value">{displayUser.phone || 'No especificado'}</span>
        </div>
        
        <div className="detail-info-item">
          <span className="detail-label">Fecha de Nacimiento</span>
          <span className="detail-value">
            {displayUser.date_of_birth 
              ? new Date(displayUser.date_of_birth).toLocaleDateString()
              : 'No especificada'
            }
          </span>
        </div>
        
        {displayUser.license_number && (
          <div className="detail-info-item">
            <span className="detail-label">Número de Licencia</span>
            <span className="detail-value">{displayUser.license_number}</span>
          </div>
        )}
      </div>
    </div>
  );

  const renderProfessionalInfo = () => {
    if (userRole === 'PACIENTE') return null;
    
    return (
      <div className="detail-section">
        <h4 className="detail-section__title">Información Profesional</h4>
        <div className="detail-info-grid">
          {displayUser.department && (
            <div className="detail-info-item">
              <span className="detail-label">Departamento</span>
              <span className="detail-value">{displayUser.department.name}</span>
            </div>
          )}
          
          {displayUser.specialty && (
            <div className="detail-info-item">
              <span className="detail-label">Especialidad</span>
              <span className="detail-value">{displayUser.specialty.name}</span>
            </div>
          )}
          
          <div className="detail-info-item">
            <span className="detail-label">Rol</span>
            <span className="detail-value">{displayUser.role}</span>
          </div>
        </div>
      </div>
    );
  };

  const renderSystemInfo = () => (
    <div className="detail-section">
      <h4 className="detail-section__title">Información del Sistema</h4>
      <div className="detail-info-grid">
        <div className="detail-info-item">
          <span className="detail-label">ID del Usuario</span>
          <span className="detail-value">{displayUser.id}</span>
        </div>
        
        <div className="detail-info-item">
          <span className="detail-label">Estado de Verificación</span>
          <span className="detail-value">
            {displayUser.verificationCode ? 'Pendiente de verificación' : 'Verificado'}
          </span>
        </div>
        
        <div className="detail-info-item">
          <span className="detail-label">Intentos Fallidos</span>
          <span className="detail-value">{displayUser.failedAttempts || 0}</span>
        </div>
        
        <div className="detail-info-item">
          <span className="detail-label">Fecha de Registro</span>
          <span className="detail-value">
            {new Date(displayUser.createdAt).toLocaleDateString()} a las{' '}
            {new Date(displayUser.createdAt).toLocaleTimeString()}
          </span>
        </div>
        
        <div className="detail-info-item">
          <span className="detail-label">Última Actualización</span>
          <span className="detail-value">
            {new Date(displayUser.updatedAt).toLocaleDateString()} a las{' '}
            {new Date(displayUser.updatedAt).toLocaleTimeString()}
          </span>
        </div>
      </div>
    </div>
  );

return (
  <div className="modal-overlay" onClick={onClose}>
    <div className="detail-modal" onClick={(e) => e.stopPropagation()}>
      <div className="detail-modal__header">
        <h2 className="detail-modal__title">
          Detalle del {getUserTypeTitle(userRole)}
        </h2>
        <button className="detail-modal__close" onClick={onClose}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <line x1="18" y1="6" x2="6" y2="18" stroke="currentColor" strokeWidth="2" />
            <line x1="6" y1="6" x2="18" y2="18" stroke="currentColor" strokeWidth="2" />
          </svg>
        </button>
      </div>

      <div className="detail-modal__body">
        {isLoading || isLoadingDetails ? (
          <div className="detail-loading">
            <div className="loading-spinner"></div>
            <span>Cargando información del usuario...</span>
          </div>
        ) : error ? (
          <div className="detail-error">
            <p>Error: {error}</p>
            <Button onClick={loadUserDetails} variant="outline">
              Reintentar
            </Button>
          </div>
        ) : (
          <Card className="detail-card">
            <CardBody className="detail-card__body">
              {/* Vista de detalle */}
              <div className="detail-header">
                <div className="detail-avatar">
                  <span className="detail-initials">
                    {displayUser.fullname?.split(' ').map(n => n[0]).join('') || 'N/A'}
                  </span>
                  <div className={`detail-status detail-status--${getStatusText(displayUser.status)}`}>
                    <div className="status-dot"></div>
                  </div>
                </div>
                <div className="detail-main-info">
                  <h3 className="detail-name">{displayUser.fullname || 'Sin nombre'}</h3>
                  <span className={`detail-status-badge detail-status-badge--${getStatusText(displayUser.status)}`}>
                    {getStatusText(displayUser.status).toUpperCase()}
                  </span>
                </div>
              </div>

              <div className="detail-content">
                {renderPersonalInfo()}
                {renderProfessionalInfo()}
                {renderSystemInfo()}
              </div>

              <div className="detail-actions mt-4 flex gap-2">
                <Button
                  variant="primary"
                  size="medium"
                  onClick={() => onEdit(displayUser)}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M11 4H4C3.46957 4 2.96086 4.21071 2.58579 4.58579C2.21071 4.96086 2 5.46957 2 6V20C2 20.5304 2.21071 21.0391 2.58579 21.4142C2.96086 21.7893 3.46957 22 4 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V13"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                    <path
                      d="M18.5 2.50023C18.8978 2.1024 19.4374 1.87891 20 1.87891C20.5626 1.87891 21.1022 2.1024 21.5 2.50023C21.8978 2.89805 22.1213 3.43762 22.1213 4.00023C22.1213 4.56284 21.8978 5.1024 21.5 5.50023L12 15.0002L8 16.0002L9 12.0002L18.5 2.50023Z"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                  </svg>
                  Editar {getUserTypeTitle(userRole)}
                </Button>

                <Button variant="outline" size="medium" onClick={onClose}>
                  Cerrar
                </Button>
              </div>
            </CardBody>
          </Card>
        )}
      </div>
    </div>
  </div>
);

};

export default UserDetailModal;