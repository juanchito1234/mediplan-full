import React, { useState, useEffect } from 'react';
import { Card, CardBody, Button, Input } from '../../ui';
import { getUserFromToken, isTokenExpired, formatTimeRemaining, getTimeUntilExpiration } from '../../../utils/jwtUtils';
import Icons from '../../ui/Icons';
import './PerfilEnfermero.css';

const PerfilEnfermero = () => {
  const [activeTab, setActiveTab] = useState('personal');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState(0);
  
  // Datos del perfil del enfermero obtenidos solo del token JWT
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
      shift: 'No asignado',
      experience_years: 0,
      certifications: [],
      licenseExpiration: ''
    },
    security: {
      lastLogin: '',
      tokenExpiration: '',
      activeSessions: 1
    },
    preferences: {
      notifications: {
        shifts: true,
        emergencies: true,
        assignments: true,
        updates: true
      },
      language: 'es',
      timezone: 'America/Mexico_City'
    }
  });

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

      // Obtener datos del token únicamente (sin API call)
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

      // Actualizar datos del perfil con información del token únicamente
      setProfileData(prev => ({
        ...prev,
        personal: {
          id: userFromToken.id || 'N/A',
          fullname: userFromToken.fullname || 'No especificado',
          email: userFromToken.email || 'No especificado',
          phone: userFromToken.phone || 'No especificado',
          date_of_birth: userFromToken.date_of_birth || '',
          license_number: userFromToken.license_number || 'No especificada',
          status: userFromToken.status || 'UNKNOWN',
          createdAt: userFromToken.createdAt || '',
          role: userFromToken.role || 'ENFERMERO'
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

    } catch (error) {
      console.error('Error al cargar perfil:', error);
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const updateTimeRemaining = () => {
    const token = localStorage.getItem('userToken');
    if (token) {
      const remaining = getTimeUntilExpiration(token);
      setTimeRemaining(remaining);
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

  const handleNotificationChange = (key) => {
    setProfileData(prev => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        notifications: {
          ...prev.preferences.notifications,
          [key]: !prev.preferences.notifications[key]
        }
      }
    }));
    
    // Guardar las preferencias en localStorage
    localStorage.setItem('nursePreferences', JSON.stringify({
      ...profileData.preferences,
      notifications: {
        ...profileData.preferences.notifications,
        [key]: !profileData.preferences.notifications[key]
      }
    }));
  };

  const renderPersonalInfo = () => (
    <Card className="profile-section-card">
      <CardBody>
        <div className="profile-section-header">
          <h3>Información Personal</h3>
          <div className="info-notice">
            <Icons.InfoIcon size={16} />
            <span>Para actualizar su información personal, contacte con recursos humanos</span>
          </div>
        </div>

        <div className="profile-info-grid">
          <div className="profile-info-item">
            <label className="profile-label">ID de Empleado</label>
            <span className="profile-value">{profileData.personal.id}</span>
          </div>

          <div className="profile-info-item">
            <label className="profile-label">Nombre Completo</label>
            <span className="profile-value">{profileData.personal.fullname}</span>
          </div>

          <div className="profile-info-item">
            <label className="profile-label">Email Corporativo</label>
            <span className="profile-value">{profileData.personal.email}</span>
          </div>

          <div className="profile-info-item">
            <label className="profile-label">Teléfono</label>
            <span className="profile-value">{profileData.personal.phone}</span>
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
            <label className="profile-label">Licencia de Enfermería</label>
            <span className="profile-value">{profileData.personal.license_number}</span>
          </div>

          <div className="profile-info-item">
            <label className="profile-label">Estado Laboral</label>
            <span 
              className="profile-status"
              style={{ color: getStatusColor(profileData.personal.status) }}
            >
              {getStatusText(profileData.personal.status)}
            </span>
          </div>

          <div className="profile-info-item">
            <label className="profile-label">Fecha de Ingreso</label>
            <span className="profile-value">
              {profileData.personal.createdAt 
                ? new Date(profileData.personal.createdAt).toLocaleDateString('es-ES')
                : 'No disponible'
              }
            </span>
          </div>
        </div>
      </CardBody>
    </Card>
  );

  const renderProfessionalInfo = () => (
    <Card className="profile-section-card">
      <CardBody>
        <div className="profile-section-header">
          <h3>Información Profesional</h3>
          <div className="info-notice">
            <Icons.InfoIcon size={16} />
            <span>La información de turnos y asignaciones es gestionada por supervisión</span>
          </div>
        </div>

        <div className="professional-info-section">
          <div className="professional-item">
            <div className="professional-icon">
              <Icons.HospitalIcon size={24} />
            </div>
            <div className="professional-content">
              <h4>Rol</h4>
              <p>{profileData.personal.role}</p>
            </div>
          </div>

          <div className="professional-item">
            <div className="professional-icon">
              <Icons.BuildingIcon size={24} />
            </div>
            <div className="professional-content">
              <h4>Departamento</h4>
              <p>{profileData.professional.department?.name || 'No asignado'}</p>
            </div>
          </div>

          <div className="professional-item">
            <div className="professional-icon">
              <Icons.HeartIcon size={24} />
            </div>
            <div className="professional-content">
              <h4>Especialidad</h4>
              <p>{profileData.professional.specialty?.name || 'Enfermería General'}</p>
            </div>
          </div>

          <div className="professional-item">
            <div className="professional-icon">
              <Icons.ClockIcon size={24} />
            </div>
            <div className="professional-content">
              <h4>Turno Actual</h4>
              <p>{profileData.professional.shift}</p>
            </div>
          </div>

          <div className="professional-item">
            <div className="professional-icon">
              <Icons.CertificateIcon size={24} />
            </div>
            <div className="professional-content">
              <h4>Licencia de Enfermería</h4>
              <p>{profileData.personal.license_number}</p>
              {profileData.professional.licenseExpiration && (
                <small>Vence: {new Date(profileData.professional.licenseExpiration).toLocaleDateString('es-ES')}</small>
              )}
            </div>
          </div>

          <div className="professional-item">
            <div className="professional-icon">
              <Icons.TrendingUpIcon size={24} />
            </div>
            <div className="professional-content">
              <h4>Años de Experiencia</h4>
              <p>{profileData.professional.experience_years} años</p>
            </div>
          </div>
        </div>

        <div className="certifications-section">
          <h4>Certificaciones Adicionales</h4>
          <div className="certifications-list">
            {profileData.professional.certifications.length > 0 ? (
              profileData.professional.certifications.map((cert, index) => (
                <div key={index} className="certification-item">
                  <Icons.CertificateIcon size={16} />
                  <span>{cert}</span>
                </div>
              ))
            ) : (
              <div className="no-certifications">
                <Icons.InfoIcon size={16} />
                <span>Sin certificaciones adicionales registradas</span>
              </div>
            )}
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
              <Icons.AlertIcon size={20} />
              Su sesión expirará pronto. Guarde cualquier trabajo en progreso.
            </div>
          )}

          {timeRemaining <= 0 && (
            <div className="security-alert danger">
              <Icons.AlertIcon size={20} />
              Su sesión ha expirado. Por favor, inicie sesión nuevamente.
            </div>
          )}
        </div>
      </CardBody>
    </Card>
  );

  const renderPreferences = () => (
    <Card className="profile-section-card">
      <CardBody>
        <div className="profile-section-header">
          <h3>Preferencias de Notificación</h3>
        </div>

        <div className="notification-options">
          <div className="notification-item">
            <div className="notification-info">
              <Icons.ClockIcon size={20} />
              <div>
                <strong>Notificaciones de Turnos</strong>
                <p>Recordatorios sobre cambios de turno y horarios</p>
              </div>
            </div>
            <label className="toggle-switch">
              <input 
                type="checkbox" 
                checked={profileData.preferences.notifications.shifts}
                onChange={() => handleNotificationChange('shifts')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>

          <div className="notification-item">
            <div className="notification-info">
              <Icons.AlertIcon size={20} />
              <div>
                <strong>Emergencias Médicas</strong>
                <p>Alertas críticas y llamadas de emergencia</p>
              </div>
            </div>
            <label className="toggle-switch">
              <input 
                type="checkbox" 
                checked={profileData.preferences.notifications.emergencies}
                onChange={() => handleNotificationChange('emergencies')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>

          <div className="notification-item">
            <div className="notification-info">
              <Icons.AssignmentIcon size={20} />
              <div>
                <strong>Asignaciones de Pacientes</strong>
                <p>Notificaciones sobre nuevas asignaciones y cambios</p>
              </div>
            </div>
            <label className="toggle-switch">
              <input 
                type="checkbox" 
                checked={profileData.preferences.notifications.assignments}
                onChange={() => handleNotificationChange('assignments')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>

          <div className="notification-item">
            <div className="notification-info">
              <Icons.UpdateIcon size={20} />
              <div>
                <strong>Actualizaciones del Sistema</strong>
                <p>Información sobre actualizaciones y mantenimiento</p>
              </div>
            </div>
            <label className="toggle-switch">
              <input 
                type="checkbox" 
                checked={profileData.preferences.notifications.updates}
                onChange={() => handleNotificationChange('updates')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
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
    <div className="perfil-enfermero">
      <div className="profile-header">
        <div className="profile-header-content">
          <div className="profile-avatar">
            <span className="profile-initials">
              {profileData.personal.fullname?.split(' ').map(n => n[0]).join('') || 'E'}
            </span>
            <div className={`profile-status-indicator ${profileData.personal.status?.toLowerCase()}`}></div>
          </div>
          <div className="profile-header-info">
            <h1>Mi Perfil Profesional</h1>
            <p>Enf. {profileData.personal.fullname}</p>
            <div className="profile-meta">
              <span className="profile-role">
                Enfermero/a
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
          <Icons.AlertIcon size={20} />
          {error}
        </div>
      )}

      <div className="profile-tabs">
        <button 
          className={`profile-tab ${activeTab === 'personal' ? 'active' : ''}`}
          onClick={() => setActiveTab('personal')}
        >
          <Icons.ProfileIcon size={20} />
          Personal
        </button>
        <button 
          className={`profile-tab ${activeTab === 'professional' ? 'active' : ''}`}
          onClick={() => setActiveTab('professional')}
        >
          <Icons.HospitalIcon size={20} />
          Profesional
        </button>
        <button 
          className={`profile-tab ${activeTab === 'security' ? 'active' : ''}`}
          onClick={() => setActiveTab('security')}
        >
          <Icons.LockIcon size={20} />
          Seguridad
        </button>
        <button 
          className={`profile-tab ${activeTab === 'preferences' ? 'active' : ''}`}
          onClick={() => setActiveTab('preferences')}
        >
          <Icons.SettingsIcon size={20} />
          Preferencias
        </button>
      </div>

      <div className="profile-content">
        {activeTab === 'personal' && renderPersonalInfo()}
        {activeTab === 'professional' && renderProfessionalInfo()}
        {activeTab === 'security' && renderSecurityInfo()}
        {activeTab === 'preferences' && renderPreferences()}
      </div>
    </div>
  );
};

export default PerfilEnfermero;