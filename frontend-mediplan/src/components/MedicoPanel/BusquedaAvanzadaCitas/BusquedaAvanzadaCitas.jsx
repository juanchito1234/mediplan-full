import React, { useState } from 'react';
import { Card, CardHeader, CardBody, Button, Input } from '../../ui';
import Icons from '../../ui/Icons';
import './BusquedaAvanzadaCitas.css';

const BusquedaAvanzadaCitas = () => {
    const [searchParams, setSearchParams] = useState({
        status: '',
        patientId: '',
        dateFrom: '',
        dateTo: '',
    });

    const [isSearching, setIsSearching] = useState(false);
    const [searchResults, setSearchResults] = useState([]);
    const [totalResults, setTotalResults] = useState(0);
    const [showResults, setShowResults] = useState(false);
    const [error, setError] = useState(null);

    // <- ADD: estado para controlar grupos expandidos
    const [expandedPatients, setExpandedPatients] = useState({});

    // Función para manejar cambios en los parámetros de búsqueda
  const handleInputChange = (field, value) => {
    setSearchParams(prev => ({
      ...prev,
      [field]: value
    }));
    setError(null);
  };

  // Función para limpiar filtros
  const clearFilters = () => {
    setSearchParams({
        status: '',
        patientId: '',
        dateFrom: '',
        dateTo: '',

    });
    setSearchResults([]);
    setTotalResults(0);
    setShowResults(false);
    setError(null);
  };

  // Función para construir query params
  const buildQueryParams = () => {
    const params = new URLSearchParams();
    
    // Normalizar status a los valores esperados por backend
    const statusMap = {
      'scheduled': 'SCHEDULED',
      'confirmed': 'CONFIRMED',
      'completed': 'COMPLETED',
      'cancelled': 'CANCELLED',
      'canceled': 'CANCELLED',
      'no-show': 'NO_SHOW',
      'no_show': 'NO_SHOW',
      'no_show_upper': 'NO_SHOW',
      'NO_SHOW': 'NO_SHOW',
      'SCHEDULED': 'SCHEDULED'
    };

    const rawStatus = (searchParams.status || '').toString().trim();
    if (rawStatus) {
      const normalized = statusMap[rawStatus] || statusMap[rawStatus.toLowerCase()] || rawStatus;
      params.append('status', normalized);
    }

    const patientId = (searchParams.patientId || '').toString().trim();
    if (patientId) {
      // Enviar varias claves comunes por compatibilidad con distintas implementaciones backend
      params.append('patientId', patientId);
      params.append('patient', patientId);
      params.append('patient_id', patientId);
    }

    const dateFrom = (searchParams.dateFrom || '').toString().trim();
    if (dateFrom) {
      params.append('dateFrom', dateFrom);
    }
    const dateTo = (searchParams.dateTo || '').toString().trim();
    if (dateTo) {
      params.append('dateTo', dateTo);
    }
    
    return params.toString();
  };

  // <- ADD: helper para obtener doctorId de forma segura
const getDoctorId = () => {
  const userDataStr = localStorage.getItem('userData');
  if (!userDataStr) return null;
  try {
    const userData = JSON.parse(userDataStr);
    return userData.userId || userData.id || userData._id || null;
  } catch (e) {
    console.warn('No se pudo parsear userData desde localStorage', e);
    return null;
  }
};

// <- ADD: normalizar la respuesta del servidor
const parseAppointmentsResponse = (data) => {
  if (Array.isArray(data)) return { appointments: data, total: data.length };
  if (data && Array.isArray(data.appointments)) return { appointments: data.appointments, total: data.total || data.appointments.length };
  if (data && Array.isArray(data.data)) return { appointments: data.data, total: data.total || data.data.length };
  return { appointments: [], total: data?.total || 0 };
};

  // Función para realizar la búsqueda

  const handleSearch = async () => {
    // Validar que al menos un campo esté lleno
    const hasSearchCriteria = Object.values(searchParams).some(value => value.trim() !== '');
    
    if (!hasSearchCriteria) {
      setError('Por favor, ingresa al menos un criterio de búsqueda.');
      return;
    }

    setIsSearching(true);
    setError(null);
    setShowResults(false);

    try {
      const token = localStorage.getItem('userToken');
      if (!token) throw new Error('Token de autenticación no encontrado. Por favor, inicia sesión nuevamente.');

      const doctorId = getDoctorId();
      if (!doctorId) throw new Error('ID del doctor no encontrado. Por favor, inicia sesión nuevamente.');

      // Construir URL y realizar búsqueda
      const queryParams = buildQueryParams();
      const url = `http://localhost:3000/api/v1/diagnostics/appointments/filteredData/${doctorId}${queryParams ? `?${queryParams}` : ''}`;

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (!response.ok) {
        // Mensaje del backend si lo provee
        throw new Error(data?.message || `Error ${response.status}: ${response.statusText}`);
      }

      const { appointments, total } = parseAppointmentsResponse(data);

      setSearchResults(appointments);
      setTotalResults(total);
      setShowResults(true);

      if (!appointments || appointments.length === 0) {
        setError('No se encontraron citas que coincidan con los criterios de búsqueda.');
      }
    } catch (err) {
      console.error('Error en búsqueda avanzada:', err);
      setError(err.message || 'Error de conexión al servidor.');
      setSearchResults([]);
      setTotalResults(0);
      setShowResults(false);
    } finally {
      setIsSearching(false);
    }
  };

  // Función para ver detalles de la cita
  const handleViewPatient = (appointmentId) => {
    console.log('Ver detalles de la cita:', appointmentId);
    // Aquí se podría navegar a la vista de detalles de la cita
  };

  // Función para formatear la fecha
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-CO', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="busqueda-avanzada">
      <Card className="busqueda-avanzada__card">
        <CardHeader className="busqueda-avanzada__header">
          <h2 className="busqueda-avanzada__title">
            Búsqueda Avanzada de Citas
          </h2>
          <p className="busqueda-avanzada__description">
            Utiliza filtros específicos para encontrar citas
          </p>
        </CardHeader>

        <CardBody className="busqueda-avanzada__body">
          {/* Formulario de búsqueda */}
          <div className="search-form">
            <div className="search-form__section">
              <h4 className="search-form__section-title">Criterios médicos</h4>
              
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">
                    <Icons.SearchIcon size={16} />
                    Status
                  </label>
                  <select
                    className="form-select"
                    value={searchParams.status}
                    onChange={(e) => handleInputChange('status', e.target.value)}
                    disabled={isSearching}                  
                  > 
                    <option value="">-- Selecciona un estado --</option>
                    <option value="SCHEDULED">Programada</option>
                    <option value="CONFIRMED">Confirmada</option>
                    <option value="COMPLETED">Completada</option>
                    <option value="CANCELLED">Cancelada</option>
                    <option value="NO_SHOW">No asistió</option>
                  </select>              
                </div>
              </div>
            </div>

            <div className="search-form__section">
              <h4 className="search-form__section-title">Datos del paciente</h4>
              
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">
                    <Icons.ProfileIcon size={16} />
                    Id del paciente
                  </label>
                  <Input
                    type="text"
                    placeholder="Ej: 6911fa703ddbed61d0b2bf75"
                    value={searchParams.patientId}
                    onChange={(e) => handleInputChange('patientId', e.target.value)}
                    disabled={isSearching}
                  >
                  </Input>
                </div>
              </div>
              </div>

            <div className="search-form__section">
              <h4 className="search-form__section-title">Rango de Fechas</h4>
              
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">
                    <Icons.CalendarIcon size={16} />
                    Desde
                  </label>
                  <Input
                    type="date"
                    value={searchParams.dateFrom}
                    onChange={(e) => handleInputChange('dateFrom', e.target.value)}
                    disabled={isSearching}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">
                    <Icons.CalendarIcon size={16} />
                    Hasta
                  </label>
                  <Input
                    type="date"
                    value={searchParams.dateTo}
                    onChange={(e) => handleInputChange('dateTo', e.target.value)}
                    disabled={isSearching}
                  />
                </div>
              </div>
            </div>

            {/* Mensajes de error */}
            {error && (
              <div className="search-message search-message--error">
                <div className="search-message__icon">❌</div>
                <div className="search-message__text">{error}</div>
              </div>
            )}

            {/* Botones de acción */}
            <div className="search-actions">
              <Button
                variant="primary"
                size="large"
                onClick={handleSearch}
                disabled={isSearching}
                className="search-button"
              >
                {isSearching ? (
                  <>
                    <div className="loading-spinner"></div>
                    Buscando...
                  </>
                ) : (
                  <>
                    <Icons.SearchIcon size={18} />
                    Buscar Citas
                  </>
                )}
              </Button>

              <Button
                variant="outline"
                size="large"
                onClick={clearFilters}
                disabled={isSearching}
              >
                <Icons.RefreshIcon size={18} />
                Limpiar Filtros
              </Button>
            </div>
          </div>

          {/* Resultados de búsqueda */}
          {showResults && (
            <div className="search-results">
              <div className="search-results__header">
                <h4 className="search-results__title">
                  Resultados de la Búsqueda
                </h4>
                <span className="search-results__count">
                  Total: {totalResults} {totalResults === 1 ? 'cita encontrada' : 'citas encontradas'}
                  {searchResults.length !== totalResults && (
                    <span className="results-pagination"> • Mostrando {searchResults.length}</span>
                  )}
                </span>
              </div>

              {/* --- RENDER POR GRUPOS (PACIENTE) --- */}
              {searchResults.length > 0 ? (
                (() => {
                  // Agrupar por patientId
                  const groups = searchResults.reduce((acc, appt) => {
                    const pid = appt.patientId || appt.patient?._id || 'unknown';
                    if (!acc[pid]) acc[pid] = [];
                    acc[pid].push(appt);
                    return acc;
                  }, {});

                  return (
                    <div className="patients-groups" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {Object.entries(groups).map(([patientId, appts]) => {
                        const first = appts[0] || {};
                        const patientLabel = first.patientName || first.patient?.fullName || `Paciente ${patientId}`;
                        const isExpanded = !!expandedPatients[patientId];

                        return (
                          <div key={patientId} className="patient-group-card" style={{ borderRadius: 8, border: '1px solid #e6e6e6', padding: 12, background: '#fff' }}>
                            <div className="patient-group-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <div className="patient-avatar-small" style={{ width: 48, height: 48, borderRadius: 8, background: '#f5f8fb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                  <Icons.ProfileIcon size={24} />
                                </div>
                                <div>
                                  <div style={{ fontWeight: 600 }}>{patientLabel}</div>
                                  <div style={{ fontSize: 12, color: '#666' }}>{appts.length} cita{appts.length !== 1 ? 's' : ''}</div>
                                </div>
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <button
                                  type="button"
                                  onClick={() => setExpandedPatients(prev => ({ ...prev, [patientId]: !prev[patientId] }))}
                                  className="btn-toggle-group"
                                  style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#0b5fff', fontWeight: 600 }}
                                >
                                  {isExpanded ? 'Ocultar' : 'Ver'} ({appts.length})
                                </button>
                              </div>
                            </div>

                            {/* Citas del paciente (colapsable) */}
                            {isExpanded && (
                              <div className="patient-appointments-list" style={{ marginTop: 12, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                                {appts.map((appointment, idx) => (
                                  <div key={appointment.id || appointment._id || idx} className="appointment-compact-card" style={{ padding: 10, borderRadius: 6, border: '1px solid #f0f0f0', background: '#fbfcff' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                                      <div style={{ fontSize: 13, fontWeight: 600 }}>
                                        {appointment.reason || appointment.title || 'Consulta'}
                                      </div>
                                      <span className={`status-badge ${appointment.status?.toLowerCase() || 'scheduled'}`} style={{ fontSize: 12, padding: '4px 8px', borderRadius: 12, background: '#eaf7ff' }}>
                                        {appointment.status || 'SCHEDULED'}
                                      </span>
                                    </div>

                                    <div style={{ marginTop: 8, fontSize: 12, color: '#444' }}>
                                      <div>
                                        <Icons.CalendarIcon size={12} /> {' '}
                                        {formatDate(appointment.appointmentDate)}
                                      </div>
                                      {appointment.scheduleInfo?.startTime && (
                                        <div>
                                          <Icons.ClockIcon size={12} /> {' '}
                                          {new Date(appointment.scheduleInfo.startTime).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
                                        </div>
                                      )}
                                      <div style={{ marginTop: 8 }}>
                                        <Button variant="outline" size="small" onClick={() => handleViewPatient(appointment.id)}>Ver</Button>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })()
              ) : (
                <div className="no-results">
                  <div className="no-results__icon">
                    <Icons.SearchIcon size={64} />
                  </div>
                  <h4>No se encontraron Citas</h4>
                  <p>Intenta ajustar los criterios de búsqueda para obtener resultados.</p>
                </div>
              )}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
};

export default BusquedaAvanzadaCitas;
