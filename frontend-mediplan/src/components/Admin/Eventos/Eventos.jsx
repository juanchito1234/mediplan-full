import React, { useState } from 'react';
import './Eventos.css';
import * as Icons from '../../ui/Icons';

const Eventos = () => {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [viewMode, setViewMode] = useState('calendar'); // calendar, list
  const [filterType, setFilterType] = useState('todos');

  // Datos de ejemplo para eventos
  const [eventos] = useState([
    {
      id: 1,
      titulo: "Capacitación en Nuevos Protocolos",
      descripcion: "Entrenamiento para el personal médico sobre nuevos protocolos de atención",
      fechaInicio: "2024-01-20",
      horaInicio: "09:00",
      fechaFin: "2024-01-20",
      horaFin: "17:00",
      tipo: "capacitacion",
      ubicacion: "Auditorio Principal",
      organizador: "Dr. García",
      participantes: 25,
      estado: "confirmado",
      color: "#1565c0"
    },
    {
      id: 2,
      titulo: "Mantenimiento Sistema Central",
      descripcion: "Actualización y mantenimiento del sistema central de gestión",
      fechaInicio: "2024-01-22",
      horaInicio: "02:00",
      fechaFin: "2024-01-22",
      horaFin: "06:00",
      tipo: "mantenimiento",
      ubicacion: "Sala de Servidores",
      organizador: "IT Support",
      participantes: 3,
      estado: "programado",
      color: "#ffc107"
    },
    {
      id: 3,
      titulo: "Reunión Junta Médica",
      descripcion: "Reunión mensual para revisión de casos y políticas",
      fechaInicio: "2024-01-25",
      horaInicio: "14:00",
      fechaFin: "2024-01-25",
      horaFin: "16:00",
      tipo: "reunion",
      ubicacion: "Sala de Juntas",
      organizador: "Dra. López",
      participantes: 12,
      estado: "confirmado",
      color: "#28a745"
    },
    {
      id: 4,
      titulo: "Jornada de Vacunación",
      descripcion: "Campaña de vacunación para personal y pacientes",
      fechaInicio: "2024-01-30",
      horaInicio: "08:00",
      fechaFin: "2024-01-30",
      horaFin: "18:00",
      tipo: "evento",
      ubicacion: "Hall Principal",
      organizador: "Enf. Martínez",
      participantes: 150,
      estado: "confirmado",
      color: "#dc3545"
    }
  ]);

  const [tiposEvento] = useState({
    capacitacion: "Capacitación",
    mantenimiento: "Mantenimiento",
    reunion: "Reunión",
    evento: "Evento Especial"
  });

  const [estadisticas] = useState({
    totalEventos: 24,
    eventosHoy: 3,
    proximosEventos: 8,
    participantesTotales: 420
  });

  const filteredEventos = eventos.filter(evento => {
    if (filterType === 'todos') return true;
    return evento.tipo === filterType;
  });

  const getEventosDelDia = (fecha) => {
    return eventos.filter(evento => evento.fechaInicio === fecha);
  };

  const handleCreateEvent = () => {
    console.log('Crear nuevo evento');
    // Aquí implementarías la lógica para crear evento
  };

  const handleEditEvent = (eventoId) => {
    console.log(`Editar evento ${eventoId}`);
    // Aquí implementarías la lógica para editar
  };

  const handleDeleteEvent = (eventoId) => {
    console.log(`Eliminar evento ${eventoId}`);
    // Aquí implementarías la lógica para eliminar
  };

  const handleExportCalendar = () => {
    console.log('Exportar calendario');
    // Aquí implementarías la lógica para exportar
  };

  const getStatusColor = (estado) => {
    switch (estado) {
      case 'confirmado': return '#28a745';
      case 'programado': return '#ffc107';
      case 'cancelado': return '#dc3545';
      case 'completado': return '#6c757d';
      default: return '#6c757d';
    }
  };

  const getStatusText = (estado) => {
    switch (estado) {
      case 'confirmado': return 'Confirmado';
      case 'programado': return 'Programado';
      case 'cancelado': return 'Cancelado';
      case 'completado': return 'Completado';
      default: return estado;
    }
  };

  // Generar calendario simple
  const generateCalendarDays = () => {
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const daysInMonth = lastDay.getDate();
    
    const days = [];
    for (let i = 1; i <= daysInMonth; i++) {
      const date = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      const eventosDelDia = getEventosDelDia(date);
      days.push({
        day: i,
        date: date,
        events: eventosDelDia,
        isToday: date === today.toISOString().split('T')[0]
      });
    }
    return days;
  };

  return (
    <div className="eventos">
      <div className="admin-header">
        <div className="header-content">
          <h1>Gestión de Eventos</h1>
          <p>Programación y seguimiento de actividades</p>
        </div>
        <div className="header-actions">
          <button className="btn-secondary" onClick={handleExportCalendar}>
            Exportar
          </button>
          <div className="view-toggle">
            <button 
              className={`toggle-btn ${viewMode === 'calendar' ? 'active' : ''}`}
              onClick={() => setViewMode('calendar')}
            >
              <Icons.CalendarIcon size={18} />
            </button>
            <button 
              className={`toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              <Icons.ClipboardIcon size={18} />
            </button>
          </div>
          <button className="btn-primary" onClick={handleCreateEvent}>
            <Icons.PlusIcon size={16} style={{ marginRight: 8 }} /> Nuevo Evento
          </button>
        </div>
      </div>

      {/* Estadísticas de eventos */}
      <div className="events-overview">
        <div className="events-card total">
            <div className="card-header">
            <span className="card-icon"><Icons.CalendarIcon size={20} /></span>
            <h3>Total Eventos</h3>
          </div>
          <div className="card-content">
            <div className="count">{estadisticas.totalEventos}</div>
            <div className="period">Este mes</div>
          </div>
        </div>

        <div className="events-card today">
          <div className="card-header">
            <span className="card-icon"><Icons.ClockIcon size={20} /></span>
            <h3>Eventos Hoy</h3>
          </div>
          <div className="card-content">
            <div className="count">{estadisticas.eventosHoy}</div>
            <div className="period">{new Date().toLocaleDateString('es-ES')}</div>
          </div>
        </div>

        <div className="events-card upcoming">
          <div className="card-header">
            <span className="card-icon"><Icons.ClockIcon size={20} /></span>
            <h3>Próximos Eventos</h3>
          </div>
          <div className="card-content">
            <div className="count">{estadisticas.proximosEventos}</div>
            <div className="period">Próximos 7 días</div>
          </div>
        </div>

        <div className="events-card participants">
          <div className="card-header">
            <span className="card-icon"><Icons.PatientsIcon size={20} /></span>
            <h3>Participantes</h3>
          </div>
          <div className="card-content">
            <div className="count">{estadisticas.participantesTotales}</div>
            <div className="period">Total registrados</div>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="filters-section">
        <div className="filter-group">
          <label>Tipo de Evento:</label>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="filter-select"
          >
            <option value="todos">Todos los tipos</option>
            {Object.entries(tiposEvento).map(([key, value]) => (
              <option key={key} value={key}>{value}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Vista de Calendario */}
      {viewMode === 'calendar' && (
        <div className="calendar-section">
          <div className="calendar-header">
            <h3>Calendario de Eventos - {new Date().toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}</h3>
          </div>
          <div className="calendar-grid">
            <div className="calendar-weekdays">
              <div className="weekday">Dom</div>
              <div className="weekday">Lun</div>
              <div className="weekday">Mar</div>
              <div className="weekday">Mié</div>
              <div className="weekday">Jue</div>
              <div className="weekday">Vie</div>
              <div className="weekday">Sáb</div>
            </div>
            <div className="calendar-days">
              {generateCalendarDays().map(day => (
                <div 
                  key={day.date} 
                  className={`calendar-day ${day.isToday ? 'today' : ''} ${day.events.length > 0 ? 'has-events' : ''}`}
                >
                  <div className="day-number">{day.day}</div>
                  <div className="day-events">
                    {day.events.slice(0, 3).map(evento => (
                      <div 
                        key={evento.id} 
                        className="mini-event"
                        style={{ backgroundColor: evento.color }}
                        title={evento.titulo}
                      >
                        {evento.titulo.substring(0, 15)}...
                      </div>
                    ))}
                    {day.events.length > 3 && (
                      <div className="more-events">+{day.events.length - 3} más</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Vista de Lista */}
      {viewMode === 'list' && (
        <div className="events-list-section">
          <div className="section-header">
            <h3>Lista de Eventos</h3>
            <span className="results-count">
              {filteredEventos.length} evento(s) encontrado(s)
            </span>
          </div>

          <div className="events-list">
            {filteredEventos.map(evento => (
              <div key={evento.id} className="event-card">
                <div className="event-indicator" style={{ backgroundColor: evento.color }}></div>
                <div className="event-content">
                  <div className="event-main">
                    <div className="event-header">
                      <h4>{evento.titulo}</h4>
                      <span 
                        className="event-status"
                        style={{ backgroundColor: getStatusColor(evento.estado) }}
                      >
                        {getStatusText(evento.estado)}
                      </span>
                    </div>
                    <p className="event-description">{evento.descripcion}</p>
                    <div className="event-details">
                      <div className="detail-item">
                        <span className="detail-icon"><Icons.CalendarIcon size={14} /></span>
                        <span>{new Date(evento.fechaInicio).toLocaleDateString('es-ES')}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-icon"><Icons.ClockIcon size={14} /></span>
                        <span>{evento.horaInicio} - {evento.horaFin}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-icon"><Icons.LocationIcon size={14} /></span>
                        <span>{evento.ubicacion}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-icon"><Icons.ProfileIcon size={14} /></span>
                        <span>{evento.organizador}</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-icon"><Icons.PatientsIcon size={14} /></span>
                        <span>{evento.participantes} participantes</span>
                      </div>
                    </div>
                  </div>
                  <div className="event-actions">
                    <button 
                      className="btn-action edit"
                      onClick={() => handleEditEvent(evento.id)}
                      title="Editar evento"
                    >
                      <Icons.EditIcon size={16} />
                    </button>
                    <button 
                      className="btn-action delete"
                      onClick={() => handleDeleteEvent(evento.id)}
                      title="Eliminar evento"
                    >
                      <Icons.CloseIcon size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Acciones rápidas */}
      <div className="quick-actions">
        <h3>Acciones Rápidas</h3>
        <div className="actions-grid">
          <div className="action-card">
            <div className="action-icon"><Icons.ClipboardIcon size={24} /></div>
            <h4>Plantillas de Eventos</h4>
            <p>Crear eventos usando plantillas predefinidas</p>
            <button className="btn-action-card">Ver Plantillas</button>
          </div>
          <div className="action-card">
            <div className="action-icon"><Icons.EmailIcon size={24} /></div>
            <h4>Notificaciones</h4>
            <p>Enviar recordatorios a participantes</p>
            <button className="btn-action-card">Gestionar</button>
          </div>
          <div className="action-card">
            <div className="action-icon"><Icons.ReportsIcon size={24} /></div>
            <h4>Reportes de Asistencia</h4>
            <p>Generar reportes de participación</p>
            <button className="btn-action-card">Generar</button>
          </div>
          <div className="action-card">
            <div className="action-icon"><Icons.RefreshIcon size={24} /></div>
            <h4>Eventos Recurrentes</h4>
            <p>Configurar eventos que se repiten</p>
            <button className="btn-action-card">Configurar</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Eventos;