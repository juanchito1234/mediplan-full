import React, { useState, useEffect } from 'react';
import { Card, CardBody, Button, Input } from '../../ui';
import { getUserFromToken, isTokenExpired, formatTimeRemaining, getTimeUntilExpiration } from '../../../utils/jwtUtils';
import './PerfilMedico.css';

const PerfilMedico = () => {
  const [activeTab, setActiveTab] = useState('personal');
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState(0);
  
  // Datos del perfil médico obtenidos del token
  const [profileData, setProfileData] = useState({
    personal: {
      id: '',
      fullname: '',
      email: '',
      phone: '',
      date_of_birth: '',
      license_number: '',
      status: '',
      createdAt: '',
      role: ''
    },
    professional: {
      department: null,
      specialty: null,
      experience_years: 0,
      education: '',
      certifications: []
    },
    security: {
      lastLogin: '',
      tokenExpiration: '',
      activeSessions: 1,
      twoFactorEnabled: false
    },
    preferences: {
      notifications: {
        email: true,
        sms: false,
        appointments: true,
        reminders: true
      },
      language: 'es',
      timezone: 'America/Mexico_City'
    }
  });

  // Estados para edición
  const [editedData, setEditedData] = useState({});

  useEffect(() => {
    loadProfileData();
    
    // Actualizar tiempo restante cada minuto
    const interval = setInterval(updateTimeRemaining, 60000);
    
    return () => clearInterval(interval);
  }, []);

  const loadProfileData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Obtener datos del token
      const userFromToken = getUserFromToken();
      
      if (!userFromToken) {
        throw new Error('No se pudo obtener información del token');
      }

      // Verificar si el token ha expirado
      const token = localStorage.getItem('userToken');
      const expired = isTokenExpired(token);
      
      if (expired) {
        throw new Error('Su sesión ha expirado. Por favor, inicie sesión nuevamente.');
      }

      // Actualizar datos del perfil con información del token
      setProfileData(prev => ({
        ...prev,
        personal: {
          id: userFromToken.id || 'N/A',
          fullname: userFromToken.fullname || 'No especificado',
          email: userFromToken.email || 'No especificado',
          phone: userFromToken.phone || 'No especificado',
          date_of_birth: userFromToken.date_of_birth || '',
          license_number: userFromToken.license_number || 'No especificado',
          status: userFromToken.status || 'UNKNOWN',
          createdAt: userFromToken.createdAt || '',
          role: userFromToken.role || 'MEDICO'
        },
        professional: {
          ...prev.professional,
          department: userFromToken.department || null,
          specialty: userFromToken.specialty || null
        },
        security: {
          ...prev.security,
          tokenExpiration: userFromToken.exp ? new Date(userFromToken.exp * 1000).toLocaleString() : 'N/A',
          lastLogin: userFromToken.iat ? new Date(userFromToken.iat * 1000).toLocaleString() : 'N/A'
        }
      }));

      updateTimeRemaining();

      // Intentar obtener datos adicionales del servidor
      await loadAdditionalProfileData(userFromToken.id);

    } catch (error) {
      console.error('Error al cargar perfil:', error);
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const loadAdditionalProfileData = async (userId) => {
    try {
      const token = localStorage.getItem('userToken');
      
      if (!token || !userId) {
        return;
      }

  const response = await fetch(`http://localhost:3000/api/v1/users/id/MEDICO/${userId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const userData = await response.json();
        
        // Actualizar datos con información del servidor
        setProfileData(prev => ({
          ...prev,
          personal: {
            ...prev.personal,
            fullname: userData.fullname || prev.personal.fullname,
            phone: userData.phone || prev.personal.phone,
            date_of_birth: userData.date_of_birth || prev.personal.date_of_birth,
            license_number: userData.license_number || prev.personal.license_number,
            status: userData.status || prev.personal.status
          },
          professional: {
            ...prev.professional,
            department: userData.department || prev.professional.department,
            specialty: userData.specialty || prev.professional.specialty
          }
        }));
      }
    } catch (error) {
      console.warn('No se pudieron cargar datos adicionales del servidor:', error);
    }
  };

  const updateTimeRemaining = () => {
    const token = localStorage.getItem('userToken');
    if (token) {
      const remaining = getTimeUntilExpiration(token);
      setTimeRemaining(remaining);
    }
  };

  const handleEditToggle = () => {
    if (isEditing) {
      // Cancelar edición
      setEditedData({});
      setIsEditing(false);
    } else {
      // Iniciar edición
      setEditedData({
        fullname: profileData.personal.fullname,
        phone: profileData.personal.phone
      });
      setIsEditing(true);
    }
  };

  const handleInputChange = (field, value) => {
    setEditedData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSaveProfile = async () => {
    try {
      setIsLoading(true);
      setError(null);
      setSuccess(null);

      const token = localStorage.getItem('userToken');
      const userId = profileData.personal.id;

  const response = await fetch(`http://localhost:3000/api/v1/users/MEDICO/${userId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(editedData)
      });

      if (!response.ok) {
        throw new Error('Error al actualizar el perfil');
      }

      const updatedUser = await response.json();

      // Actualizar datos locales
      setProfileData(prev => ({
        ...prev,
        personal: {
          ...prev.personal,
          fullname: updatedUser.fullname || prev.personal.fullname,
          phone: updatedUser.phone || prev.personal.phone
        }
      }));

      setIsEditing(false);
      setEditedData({});
      setSuccess('Perfil actualizado correctamente');

      // Limpiar mensaje de éxito después de 3 segundos
      setTimeout(() => setSuccess(null), 3000);

    } catch (error) {
      console.error('Error al guardar perfil:', error);
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusText = (status) => {
    switch(status?.toUpperCase()) {
      case 'ACTIVE': return 'Activo';
      case 'INACTIVE': return 'Inactivo';
      case 'PENDING': return 'Pendiente';
      default: return 'Desconocido';
    }
  };

  const getStatusColor = (status) => {
    switch(status?.toUpperCase()) {
      case 'ACTIVE': return '#10b981';
      case 'INACTIVE': return '#ef4444';
      case 'PENDING': return '#f59e0b';
      default: return '#6b7280';
    }
  };

  const renderPersonalInfo = () => (
    <Card className="profile-section-card">
      <CardBody>
        <div className="profile-section-header">
          <h3>Información Personal</h3>
          <Button
            variant={isEditing ? 'secondary' : 'primary'}
            size="small"
            onClick={handleEditToggle}
            disabled={isLoading}
          >
            {isEditing ? (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
                Cancelar
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
                Editar
              </>
            )}
          </Button>
        </div>

        <div className="profile-info-grid">
          <div className="profile-info-item">
            <label className="profile-label">ID de Usuario</label>
            <span className="profile-value">{profileData.personal.id}</span>
          </div>

          <div className="profile-info-item">
            <label className="profile-label">Nombre Completo</label>
            {isEditing ? (
              <Input
                type="text"
                value={editedData.fullname || ''}
                onChange={(e) => handleInputChange('fullname', e.target.value)}
                placeholder="Ingrese su nombre completo"
              />
            ) : (
              <span className="profile-value">{profileData.personal.fullname}</span>
            )}
          </div>

          <div className="profile-info-item">
            <label className="profile-label">Email</label>
            <span className="profile-value">{profileData.personal.email}</span>
          </div>

          <div className="profile-info-item">
            <label className="profile-label">Teléfono</label>
            {isEditing ? (
              <Input
                type="tel"
                value={editedData.phone || ''}
                onChange={(e) => handleInputChange('phone', e.target.value)}
                placeholder="Ingrese su teléfono"
              />
            ) : (
              <span className="profile-value">{profileData.personal.phone}</span>
            )}
          </div>

          <div className="profile-info-item">
            <label className="profile-label">Fecha de Nacimiento</label>
            <span className="profile-value">
              {profileData.personal.date_of_birth 
                ? new Date(profileData.personal.date_of_birth).toLocaleDateString('es-ES')
                : 'No especificada'
              }
            </span>
          </div>

          <div className="profile-info-item">
            <label className="profile-label">Número de Licencia</label>
            <span className="profile-value">{profileData.personal.license_number}</span>
          </div>

          <div className="profile-info-item">
            <label className="profile-label">Estado</label>
            <span 
              className="profile-status"
              style={{ color: getStatusColor(profileData.personal.status) }}
            >
              {getStatusText(profileData.personal.status)}
            </span>
          </div>

          <div className="profile-info-item">
            <label className="profile-label">Fecha de Registro</label>
            <span className="profile-value">
              {profileData.personal.createdAt 
                ? new Date(profileData.personal.createdAt).toLocaleDateString('es-ES')
                : 'No disponible'
              }
            </span>
          </div>
        </div>

        {isEditing && (
          <div className="profile-actions">
            <Button
              variant="success"
              onClick={handleSaveProfile}
              disabled={isLoading}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="20,6 9,17 4,12"></polyline>
              </svg>
              {isLoading ? 'Guardando...' : 'Guardar Cambios'}
            </Button>
          </div>
        )}
      </CardBody>
    </Card>
  );

  const renderProfessionalInfo = () => (
    <Card className="profile-section-card">
      <CardBody>
        <div className="profile-section-header">
          <h3>Información Profesional</h3>
        </div>

        <div className="profile-info-grid">
          <div className="profile-info-item">
            <label className="profile-label">Rol</label>
            <span className="profile-value role-badge">{profileData.personal.role}</span>
          </div>

          <div className="profile-info-item">
            <label className="profile-label">Departamento</label>
            <span className="profile-value">
              {profileData.professional.department?.name || 'No asignado'}
            </span>
          </div>

          <div className="profile-info-item">
            <label className="profile-label">Especialidad</label>
            <span className="profile-value">
              {profileData.professional.specialty?.name || 'No especificada'}
            </span>
          </div>

          <div className="profile-info-item">
            <label className="profile-label">Licencia Médica</label>
            <span className="profile-value">{profileData.personal.license_number}</span>
          </div>
        </div>
      </CardBody>
    </Card>
  );

  const renderSecurityInfo = () => (
    <Card className="profile-section-card">
      <CardBody>
        <div className="profile-section-header">
          <h3>Información de Seguridad</h3>
        </div>

        <div className="profile-info-grid">
          <div className="profile-info-item">
            <label className="profile-label">Último Acceso</label>
            <span className="profile-value">{profileData.security.lastLogin}</span>
          </div>

          <div className="profile-info-item">
            <label className="profile-label">Sesión Expira</label>
            <span className="profile-value">{profileData.security.tokenExpiration}</span>
          </div>

          <div className="profile-info-item">
            <label className="profile-label">Tiempo Restante</label>
            <span className={`profile-value ${timeRemaining < 1800 ? 'session-warning' : ''}`}>
              {formatTimeRemaining(timeRemaining)}
            </span>
          </div>

          <div className="profile-info-item">
            <label className="profile-label">Sesiones Activas</label>
            <span className="profile-value">{profileData.security.activeSessions}</span>
          </div>
        </div>

        <div className="security-alerts">
          {timeRemaining < 1800 && timeRemaining > 0 && (
            <div className="security-alert warning">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                <line x1="12" y1="9" x2="12" y2="13"></line>
                <line x1="12" y1="17" x2="12.01" y2="17"></line>
              </svg>
              Su sesión expirará pronto. Guarde cualquier trabajo en progreso.
            </div>
          )}

          {timeRemaining <= 0 && (
            <div className="security-alert danger">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="15" y1="9" x2="9" y2="15"></line>
                <line x1="9" y1="9" x2="15" y2="15"></line>
              </svg>
              Su sesión ha expirado. Por favor, inicie sesión nuevamente.
            </div>
          )}
        </div>
      </CardBody>
    </Card>
  );

  if (isLoading) {
    return (
      <div className="profile-loading">
        <div className="loading-spinner"></div>
        <p>Cargando información del perfil...</p>
      </div>
    );
  }

  return (
    <div className="perfil-medico">
      <div className="profile-header">
        <div className="profile-header-content">
          <div className="profile-avatar">
            <span className="profile-initials">
              {profileData.personal.fullname?.split(' ').map(n => n[0]).join('') || 'M'}
            </span>
            <div className={`profile-status-indicator ${profileData.personal.status?.toLowerCase()}`}></div>
          </div>
          <div className="profile-header-info">
            <h1>Mi Perfil Médico</h1>
            <p>Dr. {profileData.personal.fullname}</p>
            <div className="profile-meta">
              <span className="profile-role">
                {profileData.personal.role}
              </span>
              <span className="profile-id">
                ID: {profileData.personal.id}
              </span>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="profile-alert error">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="15" y1="9" x2="9" y2="15"></line>
            <line x1="9" y1="9" x2="15" y2="15"></line>
          </svg>
          {error}
        </div>
      )}

      {success && (
        <div className="profile-alert success">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="20,6 9,17 4,12"></polyline>
          </svg>
          {success}
        </div>
      )}

      <div className="profile-tabs">
        <button 
          className={`profile-tab ${activeTab === 'personal' ? 'active' : ''}`}
          onClick={() => setActiveTab('personal')}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
          </svg>
          Personal
        </button>
        <button 
          className={`profile-tab ${activeTab === 'professional' ? 'active' : ''}`}
          onClick={() => setActiveTab('professional')}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14,2 14,8 20,8"></polyline>
            <line x1="16" y1="13" x2="8" y2="13"></line>
            <line x1="16" y1="17" x2="8" y2="17"></line>
            <polyline points="10,9 9,9 8,9"></polyline>
          </svg>
          Profesional
        </button>
        <button 
          className={`profile-tab ${activeTab === 'security' ? 'active' : ''}`}
          onClick={() => setActiveTab('security')}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
          </svg>
          Seguridad
        </button>
      </div>

      <div className="profile-content">
        {activeTab === 'personal' && renderPersonalInfo()}
        {activeTab === 'professional' && renderProfessionalInfo()}
        {activeTab === 'security' && renderSecurityInfo()}
      </div>
    </div>
  );
};

export default PerfilMedico;