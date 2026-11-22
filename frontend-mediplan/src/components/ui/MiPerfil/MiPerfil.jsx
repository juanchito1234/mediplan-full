import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { getUserFromToken, decodeJWT } from '../../../utils/jwtUtils';
import './MiPerfil.css';

const MiPerfil = ({ completePatientProfile }) => {
  const { user, token } = useAuth();
  const [profileData, setProfileData] = useState(null);
  const [patientData, setPatientData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  // Función para obtener el token de autenticación
  const getAuthToken = () => {
    return localStorage.getItem('authToken') || localStorage.getItem('userToken') || localStorage.getItem('token');
  };

  // Función para decodificar el JWT y obtener el userId
  const getUserIdFromToken = () => {
    try {
      const token = getAuthToken();
      if (!token) return null;
      
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.userId || payload.id || payload.sub;
    } catch (error) {
      console.error('Error decoding token:', error);
      return null;
    }
  };

  // Función para obtener datos específicos del paciente
  const fetchPatientSpecificData = async (userId) => {
    if (!userId) return null;
    
    try {
      const token = getAuthToken();
      const response = await fetch(`http://localhost:3000/api/v1/patients/user/${userId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const patientInfo = await response.json();
        console.log('Patient specific data:', patientInfo);
        setPatientData(patientInfo);
        return patientInfo;
      } else {
        console.error('Error fetching patient data:', response.status);
        return null;
      }
    } catch (error) {
      console.error('Error fetching patient data:', error);
      return null;
    }
  };

  useEffect(() => {
    // Si ya tenemos el perfil completo, úsalo directamente
    if (completePatientProfile) {
      setProfileData(completePatientProfile);
      setPatientData(completePatientProfile);
      setLoading(false);
    } else {
      fetchProfileData();
    }
  }, [user, token, completePatientProfile]);

  const fetchProfileData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Intentar obtener datos del usuario desde múltiples fuentes
      let userData = null;
      
      // SIEMPRE usar el token directamente desde localStorage (mismo que funciona en Postman)
      let userToken = localStorage.getItem('userToken');
      
      console.log('Token desde localStorage:', userToken);
      console.log('Token desde contexto:', token);

      // Opción 1: Usar datos del contexto si están disponibles
      if (user && user.id) {
        userData = user;
      } else {
        // Opción 2: Obtener datos desde el token JWT
        const tokenData = getUserFromToken();
        
        if (tokenData && tokenData.id) {
          userData = tokenData;
        } else {
          // Opción 3: Fallback - revisar localStorage directamente
          const storedUserData = localStorage.getItem('userData');
          
          if (storedUserData) {
            try {
              userData = JSON.parse(storedUserData);
            } catch (parseError) {
              console.error('Error parsing stored user data:', parseError);
            }
          }
        }
      }

      if (!userData) {
        setError('No se pudo obtener información del usuario');
        setLoading(false);
        return;
      }

      if (!userToken) {
        console.error('No se encontró token en localStorage');
        setError('Token de autenticación no encontrado');
        setLoading(false);
        return;
      }

      // Para pacientes, obtener datos específicos del endpoint de pacientes
      if (userData?.role === 'PACIENTE') {
        const userId = getUserIdFromToken();
        if (userId) {
          const patientInfo = await fetchPatientSpecificData(userId);
          if (patientInfo) {
            // Combinar datos del usuario con datos específicos del paciente
            setProfileData({
              ...userData,
              ...patientInfo,
              patientHistory: patientInfo.patientHistory
            });
          } else {
            setProfileData(userData);
          }
        } else {
          setProfileData(userData);
        }
        setLoading(false);
        return;
      }

      // Para médicos, administradores y enfermeros, intentar obtener datos completos del API
      if (userData?.role === 'MEDICO' || userData?.role === 'ADMIN' || userData?.role === 'ENFERMERO') {
        try {
          // Verificar que tenemos un ID válido
          const userId = userData.id;
          
          if (!userId) {
            console.warn('No se encontró ID de usuario, usando datos disponibles');
            setProfileData(userData);
            setLoading(false);
            return;
          }

          const requestHeaders = {
            'Authorization': `Bearer ${userToken}`,
            'Content-Type': 'application/json'
          };

          console.log('Request details:');
          console.log('  URL:', `http://localhost:3000/api/v1/users/id/${userData.role}/${userId}`);
          console.log('  Headers:', requestHeaders);
          console.log('  Token length:', userToken?.length);

          const response = await fetch(`http://localhost:3000/api/v1/users/id/${userData.role}/${userId}`, {
            method: 'GET',
            headers: requestHeaders
          });

          if (response.ok) {
            const apiData = await response.json();
            console.log('API response data:', apiData);
            setProfileData(apiData);
          } else {
            console.log('Response details:');
            console.log('  Status:', response.status);
            console.log('  Status Text:', response.statusText);
            console.log('  Headers:', Object.fromEntries(response.headers.entries()));
            
            // Intentar leer el cuerpo de la respuesta para más detalles
            try {
              const errorBody = await response.text();
              console.log('  Error Body:', errorBody);
            } catch (e) {
              console.log('  No se pudo leer el cuerpo del error');
            }

            // Si la API falla, usar los datos disponibles (esto es normal para algunos usuarios)
            if (response.status === 403) {
              console.warn('403 Forbidden: Usuario sin permisos para endpoint detallado, usando datos del token');
            } else {
              console.warn(`API response error: ${response.status}, usando datos del token`);
            }
            setProfileData(userData);
          }
        } catch (apiError) {
          console.warn('Error fetching detailed profile, using available data:', apiError);
          setProfileData(userData);
        }
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      setError('Error al cargar el perfil');
      setProfileData(user); // Fallback a datos del token
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'No especificado';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatRole = (role) => {
    const roles = {
      'ADMIN': 'Administrador',
      'MEDICO': 'Médico',
      'ENFERMERO': 'Enfermero',
      'PACIENTE': 'Paciente'
    };
    return roles[role] || role;
  };

  const formatStatus = (status) => {
    const statuses = {
      'ACTIVE': 'Activo',
      'INACTIVE': 'Inactivo',
      'PENDING': 'Pendiente'
    };
    return statuses[status] || status;
  };

  const getInitials = (fullname) => {
    if (!fullname) return 'U';
    return fullname
      .split(' ')
      .map(name => name.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'ADMIN':
        return 'var(--color-primary)';
      case 'MEDICO':
        return 'var(--color-primary)';
      case 'ENFERMERO':
        return 'var(--color-primary)';
      case 'PACIENTE':
        return 'var(--color-primary)';
      default:
        return 'var(--color-gray-500)';
    }
  };

  if (loading) {
    return (
      <div className="mi-perfil">
        <div className="mi-perfil__container">
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p>Cargando perfil...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mi-perfil">
        <div className="mi-perfil__container">
          <div className="error-state">
            <div className="error-icon">⚠️</div>
            <h3>Error al cargar el perfil</h3>
            <p>{error}</p>
            <button 
              className="btn btn--primary"
              onClick={fetchProfileData}
            >
              Reintentar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mi-perfil">
      <div className="mi-perfil__container">
        {/* Header */}
        <div className="mi-perfil__header">
          <div className="header-content">
            <div className="header-info">
              <h1 className="page-title">Mi Perfil</h1>
              <p className="page-subtitle">
                Información personal y configuración de cuenta
              </p>
            </div>
            <div className="header-actions">
              <button 
                className={`btn ${isEditing ? 'btn--secondary' : 'btn--primary'}`}
                onClick={() => setIsEditing(!isEditing)}
              >
                {isEditing ? 'Cancelar' : 'Editar Perfil'}
              </button>
            </div>
          </div>
        </div>

        {/* Profile Card */}
        <div className="profile-card">
          <div className="profile-card__header">
            <div className="profile-avatar-section">
              <div 
                className="profile-avatar"
                style={{ background: `linear-gradient(135deg, ${getRoleColor(profileData?.role)}, var(--color-primary-light))` }}
              >
                <span className="profile-initials">
                  {getInitials(profileData?.fullname)}
                </span>
                <div className={`profile-status profile-status--${profileData?.status?.toLowerCase()}`}>
                  <div className="status-dot"></div>
                </div>
              </div>
              <div className="profile-info">
                <h2 className="profile-name">{profileData?.fullname || 'Usuario'}</h2>
                <div className="profile-badges">
                  <span className="role-badge" style={{ color: getRoleColor(profileData?.role) }}>
                    {formatRole(profileData?.role)}
                  </span>
                  <span className={`status-badge status-badge--${profileData?.status?.toLowerCase()}`}>
                    {formatStatus(profileData?.status)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="profile-card__body">
            {/* Información Personal */}
            <div className="profile-section">
              <h3 className="section-title">
                <span className="section-icon">👤</span>
                Información Personal
              </h3>
              <div className="info-grid">
                <div className="info-item">
                  <label className="info-label">Nombre Completo</label>
                  <div className="info-value">{profileData?.fullname || 'No especificado'}</div>
                </div>
                <div className="info-item">
                  <label className="info-label">Correo Electrónico</label>
                  <div className="info-value">{profileData?.email || 'No especificado'}</div>
                </div>
                <div className="info-item">
                  <label className="info-label">Teléfono</label>
                  <div className="info-value">{profileData?.phone || 'No especificado'}</div>
                </div>
                <div className="info-item">
                  <label className="info-label">Fecha de Nacimiento</label>
                  <div className="info-value">{formatDate(profileData?.date_of_birth)}</div>
                </div>
                {profileData?.age && (
                  <div className="info-item">
                    <label className="info-label">Edad</label>
                    <div className="info-value">{profileData.age} años</div>
                  </div>
                )}
                {profileData?.documentNumber && (
                  <div className="info-item">
                    <label className="info-label">Número de Documento</label>
                    <div className="info-value">{profileData.documentNumber}</div>
                  </div>
                )}
                {profileData?.gender && (
                  <div className="info-item">
                    <label className="info-label">Género</label>
                    <div className="info-value">{profileData.gender}</div>
                  </div>
                )}
                {profileData?.address && (
                  <div className="info-item">
                    <label className="info-label">Dirección</label>
                    <div className="info-value">{profileData.address}</div>
                  </div>
                )}
              </div>
            </div>

            {/* Información Médica (Solo para Pacientes) */}
            {profileData?.role === 'PACIENTE' && profileData?.patientHistory && (
              <div className="profile-section">
                <h3 className="section-title">
                  <span className="section-icon">🩺</span>
                  Información Médica
                </h3>
                <div className="info-grid">
                  {profileData.patientHistory.bloodType && (
                    <div className="info-item">
                      <label className="info-label">Tipo de Sangre</label>
                      <div className="info-value">{profileData.patientHistory.bloodType}</div>
                    </div>
                  )}
                  {profileData.patientHistory.allergies && (
                    <div className="info-item">
                      <label className="info-label">Alergias</label>
                      <div className="info-value">{profileData.patientHistory.allergies}</div>
                    </div>
                  )}
                  {profileData.patientHistory.chronicDiseases && (
                    <div className="info-item">
                      <label className="info-label">Enfermedades Crónicas</label>
                      <div className="info-value">{profileData.patientHistory.chronicDiseases}</div>
                    </div>
                  )}
                  <div className="info-item">
                    <label className="info-label">Registros Médicos</label>
                    <div className="info-value">{profileData.patientHistory.medicalRecords?.length || 0} registro(s)</div>
                  </div>
                  <div className="info-item">
                    <label className="info-label">Citas Registradas</label>
                    <div className="info-value">{profileData.patientHistory.appointments?.length || 0} cita(s)</div>
                  </div>
                  <div className="info-item">
                    <label className="info-label">ID Historial Médico</label>
                    <div className="info-value info-value--code">{profileData.patientHistory.id}</div>
                  </div>
                </div>
              </div>
            )}

            {/* Información Profesional (Solo para Médicos) */}
            {profileData?.role === 'MEDICO' && (
              <div className="profile-section">
                <h3 className="section-title">
                  <span className="section-icon">🏥</span>
                  Información Profesional
                </h3>
                <div className="info-grid">
                  {profileData?.license_number && (
                    <div className="info-item">
                      <label className="info-label">Número de Licencia</label>
                      <div className="info-value">{profileData.license_number}</div>
                    </div>
                  )}
                  {profileData?.specialty && (
                    <div className="info-item">
                      <label className="info-label">Especialidad</label>
                      <div className="info-value">{profileData.specialty.name || 'No especificada'}</div>
                    </div>
                  )}
                  {profileData?.department && (
                    <div className="info-item">
                      <label className="info-label">Departamento</label>
                      <div className="info-value">{profileData.department.name || 'No especificado'}</div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Información de Cuenta */}
            <div className="profile-section">
              <h3 className="section-title">
                <span className="section-icon">⚙️</span>
                Información de Cuenta
              </h3>
              <div className="info-grid">
                <div className="info-item">
                  <label className="info-label">ID de Usuario</label>
                  <div className="info-value info-value--code">{profileData?.userId || profileData?.id}</div>
                </div>
                {profileData?.role === 'PACIENTE' && profileData?.id && profileData?.id !== profileData?.userId && (
                  <div className="info-item">
                    <label className="info-label">ID de Paciente</label>
                    <div className="info-value info-value--code">{profileData.id}</div>
                  </div>
                )}
                <div className="info-item">
                  <label className="info-label">Fecha de Creación</label>
                  <div className="info-value">{formatDate(profileData?.createdAt)}</div>
                </div>
                <div className="info-item">
                  <label className="info-label">Última Actualización</label>
                  <div className="info-value">{formatDate(profileData?.updatedAt)}</div>
                </div>
                <div className="info-item">
                  <label className="info-label">Estado</label>
                  <div className="info-value">
                    <span className={`status-badge status-badge--${profileData?.state?.toLowerCase() || profileData?.status?.toLowerCase()}`}>
                      {formatStatus(profileData?.state || profileData?.status)}
                    </span>
                  </div>
                </div>
                {profileData?.failedAttempts !== undefined && (
                  <div className="info-item">
                    <label className="info-label">Intentos Fallidos</label>
                    <div className="info-value">{profileData.failedAttempts}</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MiPerfil;