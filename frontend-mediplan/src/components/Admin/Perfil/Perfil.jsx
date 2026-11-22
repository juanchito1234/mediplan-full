import React, { useState } from 'react';
import './Perfil.css';

const Perfil = () => {
  const [activeTab, setActiveTab] = useState('personal');
  const [isEditing, setIsEditing] = useState(false);

  // Datos del perfil del administrador
  const [perfilData, setPerfilData] = useState({
    personal: {
      nombre: "Carlos",
      apellidos: "García López",
      email: "carlos.garcia@mediplan.com",
      telefono: "+34 600 123 456",
      fechaNacimiento: "1985-03-15",
      cedula: "12345678A",
      cargo: "Administrador General",
      departamento: "Administración",
      fechaIngreso: "2020-01-15",
      direccion: "Calle Mayor 123, Madrid"
    },
    seguridad: {
      ultimoAcceso: "2024-01-15 14:30",
      dispositivosActivos: 3,
      autenticacionDosFactor: true,
      cambioPasswordRequerido: false,
      intentosFallidos: 0,
      sesionesActivas: 2
    },
    notificaciones: {
      emailNotificaciones: true,
      smsNotificaciones: false,
      notificacionesSistema: true,
      notificacionesEventos: true,
      notificacionesInventario: true,
      reportesSemanales: true,
      alertasSeguridad: true
    },
    actividad: {
      totalSesiones: 1247,
      tiempoPromedio: "4.5 horas",
      ultimasAcciones: [
        { fecha: "2024-01-15 14:30", accion: "Modificó permisos del usuario Dr. López", modulo: "Permisos" },
        { fecha: "2024-01-15 11:20", accion: "Generó reporte financiero mensual", modulo: "Finanzas" },
        { fecha: "2024-01-14 16:45", accion: "Creó nuevo evento de capacitación", modulo: "Eventos" },
        { fecha: "2024-01-14 09:15", accion: "Actualizó inventario de medicamentos", modulo: "Inventario" }
      ]
    }
  });

  const handleSaveProfile = () => {
    setIsEditing(false);
    console.log('Guardar perfil', perfilData);
    // Aquí implementarías la lógica para guardar
  };

  const handleChangePassword = () => {
    console.log('Cambiar contraseña');
    // Aquí implementarías la lógica para cambiar contraseña
  };

  const handleToggle2FA = () => {
    setPerfilData(prev => ({
      ...prev,
      seguridad: {
        ...prev.seguridad,
        autenticacionDosFactor: !prev.seguridad.autenticacionDosFactor
      }
    }));
  };

  const handleNotificationChange = (key) => {
    setPerfilData(prev => ({
      ...prev,
      notificaciones: {
        ...prev.notificaciones,
        [key]: !prev.notificaciones[key]
      }
    }));
  };

  const handleExportData = () => {
    console.log('Exportar datos del perfil');
    // Aquí implementarías la lógica para exportar
  };

  const renderPersonalInfo = () => (
    <div className="profile-section">
      <div className="section-header">
        <h3>Información Personal</h3>
        <button 
          className={`btn-edit ${isEditing ? 'editing' : ''}`}
          onClick={() => setIsEditing(!isEditing)}
        >
          {isEditing ? 'Guardar' : 'Editar'}
        </button>
      </div>

      <div className="profile-avatar-section">
        <div className="profile-avatar">
          <div className="avatar-placeholder">
            {perfilData.personal.nombre.charAt(0)}{perfilData.personal.apellidos.charAt(0)}
          </div>
          <button className="btn-avatar-change">📸 Cambiar Foto</button>
        </div>
      </div>

      <div className="profile-form">
        <div className="form-grid">
          <div className="form-group">
            <label>Nombre</label>
            <input 
              type="text" 
              value={perfilData.personal.nombre}
              disabled={!isEditing}
              onChange={(e) => setPerfilData(prev => ({
                ...prev,
                personal: { ...prev.personal, nombre: e.target.value }
              }))}
            />
          </div>
          <div className="form-group">
            <label>Apellidos</label>
            <input 
              type="text" 
              value={perfilData.personal.apellidos}
              disabled={!isEditing}
              onChange={(e) => setPerfilData(prev => ({
                ...prev,
                personal: { ...prev.personal, apellidos: e.target.value }
              }))}
            />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input 
              type="email" 
              value={perfilData.personal.email}
              disabled={!isEditing}
              onChange={(e) => setPerfilData(prev => ({
                ...prev,
                personal: { ...prev.personal, email: e.target.value }
              }))}
            />
          </div>
          <div className="form-group">
            <label>Teléfono</label>
            <input 
              type="tel" 
              value={perfilData.personal.telefono}
              disabled={!isEditing}
              onChange={(e) => setPerfilData(prev => ({
                ...prev,
                personal: { ...prev.personal, telefono: e.target.value }
              }))}
            />
          </div>
          <div className="form-group">
            <label>Fecha de Nacimiento</label>
            <input 
              type="date" 
              value={perfilData.personal.fechaNacimiento}
              disabled={!isEditing}
              onChange={(e) => setPerfilData(prev => ({
                ...prev,
                personal: { ...prev.personal, fechaNacimiento: e.target.value }
              }))}
            />
          </div>
          <div className="form-group">
            <label>Cédula/DNI</label>
            <input 
              type="text" 
              value={perfilData.personal.cedula}
              disabled={!isEditing}
              onChange={(e) => setPerfilData(prev => ({
                ...prev,
                personal: { ...prev.personal, cedula: e.target.value }
              }))}
            />
          </div>
          <div className="form-group">
            <label>Cargo</label>
            <input 
              type="text" 
              value={perfilData.personal.cargo}
              disabled={true}
            />
          </div>
          <div className="form-group">
            <label>Departamento</label>
            <input 
              type="text" 
              value={perfilData.personal.departamento}
              disabled={true}
            />
          </div>
          <div className="form-group full-width">
            <label>Dirección</label>
            <input 
              type="text" 
              value={perfilData.personal.direccion}
              disabled={!isEditing}
              onChange={(e) => setPerfilData(prev => ({
                ...prev,
                personal: { ...prev.personal, direccion: e.target.value }
              }))}
            />
          </div>
        </div>
      </div>
    </div>
  );

  const renderSecuritySettings = () => (
    <div className="profile-section">
      <div className="section-header">
        <h3>Configuración de Seguridad</h3>
      </div>

      <div className="security-overview">
        <div className="security-card">
          <div className="card-icon">🔐</div>
          <div className="card-content">
            <h4>Último Acceso</h4>
            <p>{perfilData.seguridad.ultimoAcceso}</p>
          </div>
        </div>
        <div className="security-card">
          <div className="card-icon">📱</div>
          <div className="card-content">
            <h4>Dispositivos Activos</h4>
            <p>{perfilData.seguridad.dispositivosActivos} dispositivos</p>
          </div>
        </div>
        <div className="security-card">
          <div className="card-icon">🔄</div>
          <div className="card-content">
            <h4>Sesiones Activas</h4>
            <p>{perfilData.seguridad.sesionesActivas} sesiones</p>
          </div>
        </div>
      </div>

      <div className="security-options">
        <div className="security-option">
          <div className="option-info">
            <h4>Contraseña</h4>
            <p>Última actualización hace 45 días</p>
          </div>
          <button className="btn-security" onClick={handleChangePassword}>
            Cambiar Contraseña
          </button>
        </div>

        <div className="security-option">
          <div className="option-info">
            <h4>Autenticación de Dos Factores</h4>
            <p>Añade una capa extra de seguridad a tu cuenta</p>
          </div>
          <label className="toggle-switch">
            <input 
              type="checkbox" 
              checked={perfilData.seguridad.autenticacionDosFactor}
              onChange={handleToggle2FA}
            />
            <span className="toggle-slider"></span>
          </label>
        </div>

        <div className="security-option">
          <div className="option-info">
            <h4>Cerrar Todas las Sesiones</h4>
            <p>Cierra todas las sesiones activas en otros dispositivos</p>
          </div>
          <button className="btn-security danger">
            Cerrar Sesiones
          </button>
        </div>
      </div>
    </div>
  );

  const renderNotificationSettings = () => (
    <div className="profile-section">
      <div className="section-header">
        <h3>Preferencias de Notificación</h3>
      </div>

      <div className="notification-options">
        <div className="notification-category">
          <h4>Notificaciones Generales</h4>
          <div className="notification-item">
            <div className="notification-info">
              <strong>Notificaciones por Email</strong>
              <p>Recibir notificaciones importantes por correo electrónico</p>
            </div>
            <label className="toggle-switch">
              <input 
                type="checkbox" 
                checked={perfilData.notificaciones.emailNotificaciones}
                onChange={() => handleNotificationChange('emailNotificaciones')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
          <div className="notification-item">
            <div className="notification-info">
              <strong>Notificaciones por SMS</strong>
              <p>Recibir alertas críticas por mensaje de texto</p>
            </div>
            <label className="toggle-switch">
              <input 
                type="checkbox" 
                checked={perfilData.notificaciones.smsNotificaciones}
                onChange={() => handleNotificationChange('smsNotificaciones')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>

        <div className="notification-category">
          <h4>Notificaciones del Sistema</h4>
          <div className="notification-item">
            <div className="notification-info">
              <strong>Alertas del Sistema</strong>
              <p>Notificaciones sobre el estado del sistema</p>
            </div>
            <label className="toggle-switch">
              <input 
                type="checkbox" 
                checked={perfilData.notificaciones.notificacionesSistema}
                onChange={() => handleNotificationChange('notificacionesSistema')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
          <div className="notification-item">
            <div className="notification-info">
              <strong>Eventos y Calendario</strong>
              <p>Recordatorios de eventos y citas programadas</p>
            </div>
            <label className="toggle-switch">
              <input 
                type="checkbox" 
                checked={perfilData.notificaciones.notificacionesEventos}
                onChange={() => handleNotificationChange('notificacionesEventos')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
          <div className="notification-item">
            <div className="notification-info">
              <strong>Alertas de Inventario</strong>
              <p>Notificaciones sobre stock bajo y vencimientos</p>
            </div>
            <label className="toggle-switch">
              <input 
                type="checkbox" 
                checked={perfilData.notificaciones.notificacionesInventario}
                onChange={() => handleNotificationChange('notificacionesInventario')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>

        <div className="notification-category">
          <h4>Reportes y Análisis</h4>
          <div className="notification-item">
            <div className="notification-info">
              <strong>Reportes Semanales</strong>
              <p>Resumen semanal de actividad y estadísticas</p>
            </div>
            <label className="toggle-switch">
              <input 
                type="checkbox" 
                checked={perfilData.notificaciones.reportesSemanales}
                onChange={() => handleNotificationChange('reportesSemanales')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
          <div className="notification-item">
            <div className="notification-info">
              <strong>Alertas de Seguridad</strong>
              <p>Notificaciones sobre accesos y actividad sospechosa</p>
            </div>
            <label className="toggle-switch">
              <input 
                type="checkbox" 
                checked={perfilData.notificaciones.alertasSeguridad}
                onChange={() => handleNotificationChange('alertasSeguridad')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );

  const renderActivityLog = () => (
    <div className="profile-section">
      <div className="section-header">
        <h3>Actividad Reciente</h3>
        <button className="btn-export" onClick={handleExportData}>
          Exportar Actividad
        </button>
      </div>

      <div className="activity-stats">
        <div className="stat-card">
          <div className="stat-icon">📊</div>
          <div className="stat-content">
            <h4>Total Sesiones</h4>
            <p>{perfilData.actividad.totalSesiones}</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">⏱️</div>
          <div className="stat-content">
            <h4>Tiempo Promedio</h4>
            <p>{perfilData.actividad.tiempoPromedio}</p>
          </div>
        </div>
      </div>

      <div className="activity-log">
        <h4>Últimas Acciones</h4>
        <div className="activity-list">
          {perfilData.actividad.ultimasAcciones.map((accion, index) => (
            <div key={index} className="activity-item">
              <div className="activity-time">{accion.fecha}</div>
              <div className="activity-details">
                <div className="activity-action">{accion.accion}</div>
                <div className="activity-module">Módulo: {accion.modulo}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="perfil">
      <div className="admin-header">
        <div className="header-content">
          <h1>Mi Perfil</h1>
          <p>Gestiona tu información personal y configuraciones</p>
        </div>
      </div>

      <div className="profile-tabs">
        <button 
          className={`tab-button ${activeTab === 'personal' ? 'active' : ''}`}
          onClick={() => setActiveTab('personal')}
        >
          Personal
        </button>
        <button 
          className={`tab-button ${activeTab === 'seguridad' ? 'active' : ''}`}
          onClick={() => setActiveTab('seguridad')}
        >
          🔒 Seguridad
        </button>
        <button 
          className={`tab-button ${activeTab === 'notificaciones' ? 'active' : ''}`}
          onClick={() => setActiveTab('notificaciones')}
        >
          Notificaciones
        </button>
        <button 
          className={`tab-button ${activeTab === 'actividad' ? 'active' : ''}`}
          onClick={() => setActiveTab('actividad')}
        >
          Actividad
        </button>
      </div>

      <div className="profile-content">
        {activeTab === 'personal' && renderPersonalInfo()}
        {activeTab === 'seguridad' && renderSecuritySettings()}
        {activeTab === 'notificaciones' && renderNotificationSettings()}
        {activeTab === 'actividad' && renderActivityLog()}
      </div>
    </div>
  );
};

export default Perfil;