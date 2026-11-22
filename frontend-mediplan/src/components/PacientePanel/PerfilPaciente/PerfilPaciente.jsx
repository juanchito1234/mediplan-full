import React, { useState, useEffect } from 'react';
import { Card, CardBody, Button, Input } from '../../ui';
import { getUserFromToken, isTokenExpired, formatTimeRemaining, getTimeUntilExpiration } from '../../../utils/jwtUtils';
import Icons from '../../ui/Icons';
import './PerfilPaciente.css';

const PerfilPaciente = () => {
  const [activeTab, setActiveTab] = useState('personal');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState(0);
  
  // Datos del perfil del paciente obtenidos solo del token JWT
  const [profileData, setProfileData] = useState({
    personal: {
      id: '',
      fullname: '',
      email: '',
      phone: '',
      date_of_birth: '',
      status: '',
      createdAt: '',
      role: ''
    },
    medical: {
      bloodType: 'No especificado',
      allergies: [],
      chronicConditions: [],
      emergencyContact: {
        name: '',
        relationship: '',
        phone: ''
      }
    },
    security: {
      lastLogin: '',
      tokenExpiration: '',
      activeSessions: 1
    },
    preferences: {
      notifications: {
        appointments: true,
        reminders: true,
        results: true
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
          status: userFromToken.status || 'UNKNOWN',
          createdAt: userFromToken.createdAt || '',
          role: userFromToken.role || 'PACIENTE'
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
    
    // Aquí podrías guardar las preferencias en localStorage
    localStorage.setItem('patientPreferences', JSON.stringify({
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
            <span>Para actualizar su información personal, contacte con recepción</span>
          </div>
        </div>
        
        <div className="profile-info-grid">
          <div className="profile-info-item">
            <label className="profile-label">ID de Paciente</label>
            <span className="profile-value">{profileData.personal.id}</span>
          </div>

          <div className="profile-info-item">
            <label className="profile-label">Nombre Completo</label>
            <span className="profile-value">{profileData.personal.fullname}</span>
          </div>

          <div className="profile-info-item">
            <label className="profile-label">Email</label>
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
            <label className="profile-label">Estado</label>
            <span 
              className="profile-status"
              style={{ color: getStatusColor(profileData.personal.status) }}
            >
              {getStatusText(profileData.personal.status)}
            </span>
          </div>

          <div className="profile-info-item">
            <label className="profile-label">Paciente desde</label>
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

  const renderMedicalInfo = () => (
    <Card className="profile-section-card">
      <CardBody>
        <div className="profile-section-header">
          <h3>Información Médica Básica</h3>
          <div className="info-notice">
            <Icons.InfoIcon size={16} />
            <span>Esta información debe ser actualizada por su médico tratante</span>
          </div>
        </div>

        <div className="medical-info-section">
          <div className="medical-item">
            <div className="medical-icon">
              <Icons.HeartIcon size={24} />
            </div>
            <div className="medical-content">
              <h4>Tipo de Sangre</h4>
              <p>{profileData.medical.bloodType}</p>
            </div>
          </div>

          <div className="medical-item">
            <div className="medical-icon">
              <Icons.AlertIcon size={24} />
            </div>
            <div className="medical-content">
              <h4>Alergias</h4>
              <p>
                {profileData.medical.allergies.length > 0 
                  ? profileData.medical.allergies.join(', ')
                  : 'Sin alergias registradas'
                }
              </p>
            </div>
          </div>

          <div className="medical-item">
            <div className="medical-icon">
              <Icons.ClipboardIcon size={24} />
            </div>
            <div className="medical-content">
              <h4>Condiciones Crónicas</h4>
              <p>
                {profileData.medical.chronicConditions.length > 0 
                  ? profileData.medical.chronicConditions.join(', ')
                  : 'Sin condiciones crónicas registradas'
                }
              </p>
            </div>
          </div>
        </div>

        <div className="emergency-contact">
          <h4>Contacto de Emergencia</h4>
          <div className="contact-info">
            <div className="contact-item">
              <strong>Nombre:</strong> 
              <span>{profileData.medical.emergencyContact.name || 'No especificado'}</span>
            </div>
            <div className="contact-item">
              <strong>Relación:</strong> 
              <span>{profileData.medical.emergencyContact.relationship || 'No especificada'}</span>
            </div>
            <div className="contact-item">
              <strong>Teléfono:</strong> 
              <span>{profileData.medical.emergencyContact.phone || 'No especificado'}</span>
            </div>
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
              <Icons.CalendarIcon size={20} />
              <div>
                <strong>Recordatorios de Citas</strong>
                <p>Recibir notificaciones sobre próximas citas médicas</p>
              </div>
            </div>
            <label className="toggle-switch">
              <input 
                type="checkbox" 
                checked={profileData.preferences.notifications.appointments}
                onChange={() => handleNotificationChange('appointments')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>

          <div className="notification-item">
            <div className="notification-info">
              <Icons.BellIcon size={20} />
              <div>
                <strong>Recordatorios de Medicamentos</strong>
                <p>Alertas para tomar medicamentos prescritos</p>
              </div>
            </div>
            <label className="toggle-switch">
              <input 
                type="checkbox" 
                checked={profileData.preferences.notifications.reminders}
                onChange={() => handleNotificationChange('reminders')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>

          <div className="notification-item">
            <div className="notification-info">
              <Icons.DocumentIcon size={20} />
              <div>
                <strong>Resultados de Exámenes</strong>
                <p>Notificaciones cuando estén disponibles resultados médicos</p>
              </div>
            </div>
            <label className="toggle-switch">
              <input 
                type="checkbox" 
                checked={profileData.preferences.notifications.results}
                onChange={() => handleNotificationChange('results')}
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
    <div className="perfil-paciente">
      <div className="profile-header">
        <div className="profile-header-content">
          <div className="profile-avatar">
            <span className="profile-initials">
              {profileData.personal.fullname?.split(' ').map(n => n[0]).join('') || 'P'}
            </span>
            <div className={`profile-status-indicator ${profileData.personal.status?.toLowerCase()}`}></div>
          </div>
          <div className="profile-header-info">
            <h1>Mi Perfil</h1>
            <p>{profileData.personal.fullname}</p>
            <div className="profile-meta">
              <span className="profile-role">
                Paciente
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
          className={`profile-tab ${activeTab === 'medical' ? 'active' : ''}`}
          onClick={() => setActiveTab('medical')}
        >
          <Icons.HeartIcon size={20} />
          Médica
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
        {activeTab === 'medical' && renderMedicalInfo()}
        {activeTab === 'security' && renderSecurityInfo()}
        {activeTab === 'preferences' && renderPreferences()}
      </div>
    </div>
  );
};

export default PerfilPaciente;