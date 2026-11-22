import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import Sidebar from '../Sidebar/Sidebar';
// Componente unificado de perfil
import MiPerfil from '../ui/MiPerfil/MiPerfil';
import { 
  DashboardIcon, HospitalIcon, PillIcon, HeartIcon, BandageIcon, 
  ClockIcon, ClipboardIcon, PackageIcon, AlertIcon, BookIcon, ProfileIcon,
  CalendarIcon, PatientsIcon
} from '../ui/Icons';
import './EnfermeroPanel.css';

const EnfermeroPanel = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState('dashboard');

  // Categorías específicas para el rol de Enfermero
  const enfermeroCategories = [
    { id: 'dashboard', name: 'Dashboard Enfermería', icon: <DashboardIcon size={20} /> },
    { id: 'pacientes', name: 'Pacientes Asignados', icon: <HospitalIcon size={20} /> },
    { id: 'medicamentos', name: 'Administración de Medicamentos', icon: <PillIcon size={20} /> },
    { id: 'signos-vitales', name: 'Signos Vitales', icon: <HeartIcon size={20} /> },
    { id: 'procedimientos', name: 'Procedimientos', icon: <BandageIcon size={20} /> },
    { id: 'turnos', name: 'Gestión de Turnos', icon: <ClockIcon size={20} /> },
    { id: 'reportes', name: 'Reportes de Enfermería', icon: <ClipboardIcon size={20} /> },
    { id: 'inventario', name: 'Inventario Médico', icon: <PackageIcon size={20} /> },
    { id: 'emergencias', name: 'Protocolos de Emergencia', icon: <AlertIcon size={20} /> },
    { id: 'educacion', name: 'Educación al Paciente', icon: <BookIcon size={20} /> },
    {
      id: 'perfil',
      name: 'Mi Perfil',
      icon: <ProfileIcon size={20} />
    }
  ];

  const handleCategorySelect = (categoryId) => {
    setSelectedCategory(categoryId);
  };

  const handleLogout = () => {
    logout();
  };

  const renderContent = () => {
    switch (selectedCategory) {
      case 'dashboard':
        return (
          <div className="enfermero-content">
            <div className="enfermero-header">
              <h1>Panel de Enfermería</h1>
              <p>Bienvenido/a, Enf. [Nombre del Enfermero]</p>
            </div>
            
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon"><HospitalIcon size={40} /></div>
                <div className="stat-info">
                  <h3>Pacientes Asignados</h3>
                  <p className="stat-number">24</p>
                  <span className="stat-change neutral">Turno actual</span>
                </div>
              </div>
              
              <div className="stat-card">
                <div className="stat-icon"><PillIcon size={40} /></div>
                <div className="stat-info">
                  <h3>Medicamentos Pendientes</h3>
                  <p className="stat-number">8</p>
                  <span className="stat-change attention">Requiere atención</span>
                </div>
              </div>
              
              <div className="stat-card">
                <div className="stat-icon"><HeartIcon size={40} /></div>
                <div className="stat-info">
                  <h3>Signos Vitales Hoy</h3>
                  <p className="stat-number">45</p>
                  <span className="stat-change positive">Completados</span>
                </div>
              </div>
              
              <div className="stat-card">
                <div className="stat-icon">🩹</div>
                <div className="stat-info">
                  <h3>Procedimientos</h3>
                  <p className="stat-number">12</p>
                  <span className="stat-change positive">3 pendientes</span>
                </div>
              </div>
            </div>

            <div className="enfermero-sections">
              <div className="section-card">
                <h3><AlertIcon size={20} /> Alertas Prioritarias</h3>
                <div className="alerts-list">
                  <div className="alert-item high">
                    <div className="alert-icon"><AlertIcon size={20} /></div>
                    <div className="alert-info">
                      <strong>Medicamento vencido - Hab. 301</strong>
                      <p>Insulina - Paciente: María González</p>
                      <small>Hace 15 minutos</small>
                    </div>
                  </div>
                  
                  <div className="alert-item medium">
                    <div className="alert-icon"><AlertIcon size={20} /></div>
                    <div className="alert-info">
                      <strong>Signos vitales anómalos - Hab. 205</strong>
                      <p>Presión arterial elevada - Juan Pérez</p>
                      <small>Hace 30 minutos</small>
                    </div>
                  </div>
                  
                  <div className="alert-item low">
                    <div className="alert-icon">🔵</div>
                    <div className="alert-info">
                      <strong>Recordatorio: Cambio de turno</strong>
                      <p>Entrega de turno en 2 horas</p>
                      <small>Hace 1 hora</small>
                    </div>
                  </div>
                </div>
              </div>

              <div className="section-card">
                <h3><ClipboardIcon size={20} /> Tareas Pendientes</h3>
                <div className="tasks-list">
                  <div className="task-item">
                    <input type="checkbox" id="task1" />
                    <label htmlFor="task1">
                      <strong>Administrar medicamento</strong>
                      <p>Metformina - Carlos Rodríguez - 14:30</p>
                    </label>
                  </div>
                  
                  <div className="task-item">
                    <input type="checkbox" id="task2" />
                    <label htmlFor="task2">
                      <strong>Tomar signos vitales</strong>
                      <p>Ana Martínez - Hab. 203 - 15:00</p>
                    </label>
                  </div>
                  
                  <div className="task-item">
                    <input type="checkbox" id="task3" />
                    <label htmlFor="task3">
                      <strong>Cambio de vendaje</strong>
                      <p>Roberto García - Hab. 105 - 15:30</p>
                    </label>
                  </div>
                  
                  <div className="task-item completed">
                    <input type="checkbox" id="task4" checked readOnly />
                    <label htmlFor="task4">
                      <strong>Control de glucosa</strong>
                      <p>Laura Silva - Completado 13:45</p>
                    </label>
                  </div>
                </div>
              </div>

              <div className="section-card">
                <h3>🕐 Mi Turno</h3>
                <div className="shift-info">
                  <div className="shift-detail">
                    <strong>Turno Actual</strong>
                    <p>07:00 - 19:00</p>
                  </div>
                  <div className="shift-detail">
                    <strong>Tiempo Restante</strong>
                    <p>4h 30min</p>
                  </div>
                  <div className="shift-detail">
                    <strong>Próximo Turno</strong>
                    <p>Mañana 07:00</p>
                  </div>
                </div>
                
                <div className="quick-actions">
                  <button className="action-btn" onClick={() => setSelectedCategory('turnos')}>
                    <span className="action-icon"><CalendarIcon size={24} /></span>
                    Ver Horarios
                  </button>
                  <button className="action-btn" onClick={() => setSelectedCategory('reportes')}>
                    <span className="action-icon"><ClipboardIcon size={24} /></span>
                    Crear Reporte
                  </button>
                </div>
              </div>
            </div>

            <div className="patients-overview">
              <h3><PatientsIcon size={20} /> Pacientes de Mi Turno</h3>
              <div className="patients-grid">
                <div className="patient-summary">
                  <div className="patient-room">Hab. 101</div>
                  <div className="patient-name">Juan Pérez</div>
                  <div className="patient-status stable">Estable</div>
                  <div className="patient-actions">
                    <button className="btn-small"><ClipboardIcon size={16} /></button>
                    <button className="btn-small"><PillIcon size={16} /></button>
                  </div>
                </div>
                
                <div className="patient-summary">
                  <div className="patient-room">Hab. 102</div>
                  <div className="patient-name">María González</div>
                  <div className="patient-status attention">Atención</div>
                  <div className="patient-actions">
                    <button className="btn-small priority"><AlertIcon size={16} /></button>
                    <button className="btn-small"><ClipboardIcon size={16} /></button>
                  </div>
                </div>
                
                <div className="patient-summary">
                  <div className="patient-room">Hab. 103</div>
                  <div className="patient-name">Carlos Rodríguez</div>
                  <div className="patient-status stable">Estable</div>
                  <div className="patient-actions">
                    <button className="btn-small"><ClipboardIcon size={16} /></button>
                    <button className="btn-small"><PillIcon size={16} /></button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 'pacientes':
        return (
          <div className="enfermero-content">
            <div className="enfermero-header">
              <h1>Pacientes Asignados</h1>
              <button className="btn-primary"><ClipboardIcon size={16} /> Nuevo Reporte</button>
            </div>
            
            <div className="content-card">
              <div className="patients-table">
                <table>
                  <thead>
                    <tr>
                      <th>Habitación</th>
                      <th>Paciente</th>
                      <th>Diagnóstico</th>
                      <th>Estado</th>
                      <th>Última Revisión</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><strong>101</strong></td>
                      <td>
                        <div className="patient-info">
                          <strong>Juan Pérez</strong>
                          <small>45 años • M</small>
                        </div>
                      </td>
                      <td>Diabetes Tipo 2</td>
                      <td><span className="status-badge stable">Estable</span></td>
                      <td>Hace 2 horas</td>
                      <td>
                        <button className="btn-small"><ClipboardIcon size={16} /></button>
                        <button className="btn-small"><PillIcon size={16} /></button>
                        <button className="btn-small"><HeartIcon size={16} /></button>
                      </td>
                    </tr>
                    
                    <tr>
                      <td><strong>102</strong></td>
                      <td>
                        <div className="patient-info">
                          <strong>María González</strong>
                          <small>67 años • F</small>
                        </div>
                      </td>
                      <td>Post-operatorio</td>
                      <td><span className="status-badge attention">Atención</span></td>
                      <td>Hace 1 hora</td>
                      <td>
                        <button className="btn-small priority"><AlertIcon size={16} /></button>
                        <button className="btn-small"><ClipboardIcon size={16} /></button>
                        <button className="btn-small"><PillIcon size={16} /></button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );

      case 'medicamentos':
        return (
          <div className="enfermero-content">
            <div className="enfermero-header">
              <h1>Administración de Medicamentos</h1>
              <button className="btn-primary"><PillIcon size={16} /> Registrar Administración</button>
            </div>
            
            <div className="content-card">
              <div className="medication-schedule">
                <h3>Horario de Medicamentos - Hoy</h3>
                <div className="time-slots">
                  <div className="time-slot current">
                    <div className="time-header">
                      <strong>14:30</strong>
                      <span className="slot-status pending">3 pendientes</span>
                    </div>
                    <div className="medications-list">
                      <div className="medication-item">
                        <div className="med-info">
                          <strong>Metformina 500mg</strong>
                          <p>Carlos Rodríguez - Hab. 103</p>
                        </div>
                        <button className="btn-small">✓ Administrar</button>
                      </div>
                      <div className="medication-item">
                        <div className="med-info">
                          <strong>Insulina 10UI</strong>
                          <p>María González - Hab. 102</p>
                        </div>
                        <button className="btn-small">✓ Administrar</button>
                      </div>
                    </div>
                  </div>
                  
                  <div className="time-slot">
                    <div className="time-header">
                      <strong>18:00</strong>
                      <span className="slot-status scheduled">2 programados</span>
                    </div>
                    <div className="medications-list">
                      <div className="medication-item">
                        <div className="med-info">
                          <strong>Atorvastatina 20mg</strong>
                          <p>Juan Pérez - Hab. 101</p>
                        </div>
                        <button className="btn-small" disabled>Programado</button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 'perfil':
        return <MiPerfil />;

      default:
        return (
          <div className="enfermero-content">
            <div className="enfermero-header">
              <h1>{enfermeroCategories.find(cat => cat.id === selectedCategory)?.name || 'Sección'}</h1>
              <p>Contenido en desarrollo...</p>
            </div>
            
            <div className="content-card">
              <div className="placeholder-content">
                <div className="placeholder-icon"><ProfileIcon size={80} /></div>
                <h3>Sección en Desarrollo</h3>
                <p>Esta funcionalidad de enfermería estará disponible próximamente.</p>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="enfermero-panel">
      <Sidebar
        userRole="enfermero"
        categories={enfermeroCategories}
        selectedCategory={selectedCategory}
        onCategorySelect={handleCategorySelect}
        onLogout={handleLogout}
      />
      
      <div className="enfermero-main-content">
        {renderContent()}
      </div>
    </div>
  );
};

export default EnfermeroPanel;