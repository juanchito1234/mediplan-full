import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardBody, Button, Input } from '../../ui';
import Icons from '../../ui/Icons';
import './SolicitarCita.css';

const SolicitarCita = () => {
  // Estados para el flujo de solicitud de cita
  const [step, setStep] = useState(1); // 1: Dept/Esp, 2: Doctores, 3: Turnos, 4: Detalles, 5: Confirmación
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [createdAppointment, setCreatedAppointment] = useState(null);

  // Estados para los datos del formulario
  const [formData, setFormData] = useState({
    departmentId: '',
    specialtyId: '',
    doctorId: '',
    scheduleId: '',
    selectedDate: '',
    reason: '',
    notes: '',
    appointmentDate: ''
  });

  // Estados para las listas de opciones
  const [departments, setDepartments] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [availableSchedules, setAvailableSchedules] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedSchedule, setSelectedSchedule] = useState(null);

  // Token de autenticación
  const getAuthToken = () => {
    return localStorage.getItem('authToken') || localStorage.getItem('userToken') || localStorage.getItem('token');
  };

  // Función para obtener departamentos
  const fetchDepartments = async () => {
    setIsLoading(true);
    setError('');
    
    try {
      const token = getAuthToken();
      const response = await fetch('http://localhost:3000/api/v1/users/departments?page=1&limit=20', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Departments API Response:', data); // Debug log
        setDepartments(data.departments || data.data || data || []);
      } else {
        throw new Error('Error al cargar departamentos');
      }
    } catch (error) {
      console.error('Error fetching departments:', error);
      setError('Error al cargar los departamentos');
    } finally {
      setIsLoading(false);
    }
  };

  // Función para obtener especialidades por departamento
  const fetchSpecialties = async (departmentId) => {
    if (!departmentId) return;
    
    setIsLoading(true);
    setError('');
    
    try {
      const token = getAuthToken();
      const response = await fetch(`http://localhost:3000/api/v1/users/specialties/departmentId/${departmentId}?page=1&limit=20`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Specialties API Response:', data); // Debug log
        setSpecialties(data.specialties || data.data || data || []);
      } else {
        throw new Error('Error al cargar especialidades');
      }
    } catch (error) {
      console.error('Error fetching specialties:', error);
      setError('Error al cargar las especialidades');
    } finally {
      setIsLoading(false);
    }
  };

  // Función para obtener doctores por especialidad
  const fetchDoctors = async (specialtyId) => {
    if (!specialtyId) return;
    
    setIsLoading(true);
    setError('');
    
    try {
      const token = getAuthToken();
      const response = await fetch(`http://localhost:3000/api/v1/users/specialty/${specialtyId}?page=1&limit=20`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const doctorsArray = await response.json();
        console.log('Doctors API Response:', doctorsArray); // Debug log
        
        // La respuesta es directamente un array de doctores
        if (Array.isArray(doctorsArray)) {
          // Filtrar solo doctores activos (opcional, puedes quitar este filtro si quieres mostrar todos)
          const availableDoctors = doctorsArray.filter(doctor => 
            doctor.status === 'ACTIVE' || doctor.status === 'PENDING' // Permite tanto ACTIVE como PENDING
          );
          
          console.log('Available doctors:', availableDoctors); // Debug log
          setDoctors(availableDoctors);
          setStep(2);
        } else {
          console.error('Unexpected response format:', doctorsArray);
          setError('Formato de respuesta inesperado del servidor');
        }
      } else {
        throw new Error('Error al cargar doctores');
      }
    } catch (error) {
      console.error('Error fetching doctors:', error);
      setError('Error al cargar los doctores');
    } finally {
      setIsLoading(false);
    }
  };

  // Función para generar turnos si no existen
  const generateSchedules = async (doctorId, date) => {
    try {
      const token = getAuthToken();
      const response = await fetch('http://localhost:3000/api/v1/schedules/generate', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          doctorId: doctorId,
          date: date
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Turnos generados exitosamente:', result);
        return true;
      } else {
        const errorData = await response.json();
        console.error('Error al generar turnos:', errorData);
        return false;
      }
    } catch (error) {
      console.error('Error generating schedules:', error);
      return false;
    }
  };

  // Función para obtener turnos disponibles
  const fetchAvailableSchedules = async (doctorId, date) => {
    if (!doctorId || !date) return;
    
    setIsLoading(true);
    setError('');
    
    try {
      const token = getAuthToken();
      const response = await fetch(`http://localhost:3000/api/v1/schedules/doctor/${doctorId}/available?date=${date}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const schedules = await response.json();
        
        // Si no hay turnos disponibles, intentar generarlos
        if (!schedules || schedules.length === 0) {
          console.log('No hay turnos disponibles, generando turnos para esta fecha...');
          const generated = await generateSchedules(doctorId, date);
          
          if (generated) {
            // Volver a consultar los turnos después de generarlos
            const retryResponse = await fetch(`http://localhost:3000/api/v1/schedules/doctor/${doctorId}/available?date=${date}`, {
              method: 'GET',
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              }
            });
            
            if (retryResponse.ok) {
              const newSchedules = await retryResponse.json();
              setAvailableSchedules(newSchedules || []);
              setStep(3);
              
              if (newSchedules && newSchedules.length > 0) {
                setSuccess('Turnos generados exitosamente para esta fecha');
                // Limpiar el mensaje de éxito después de 3 segundos
                setTimeout(() => setSuccess(''), 3000);
              }
            }
          } else {
            setError('No se pudieron generar turnos para esta fecha');
          }
        } else {
          setAvailableSchedules(schedules);
          setStep(3);
        }
      } else {
        throw new Error('Error al cargar turnos disponibles');
      }
    } catch (error) {
      console.error('Error fetching schedules:', error);
      setError('Error al cargar los turnos disponibles');
    } finally {
      setIsLoading(false);
    }
  };

  // Función para crear la cita
  const createAppointment = async () => {
    setIsLoading(true);
    setError('');
    
    try {
      const token = getAuthToken();
      const appointmentData = {
        doctorId: formData.doctorId,
        reason: formData.reason,
        notes: formData.notes,
        scheduleId: formData.scheduleId,
        appointmentDate: formData.appointmentDate
      };

      const response = await fetch('http://localhost:3000/api/v1/diagnostics/appointments', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(appointmentData)
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Appointment created:', result); // Debug log
        setCreatedAppointment(result);
        setSuccess('¡Cita solicitada exitosamente!');
        setStep(5); // Ir al paso de confirmación
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al crear la cita');
      }
    } catch (error) {
      console.error('Error creating appointment:', error);
      setError(error.message || 'Error al solicitar la cita');
    } finally {
      setIsLoading(false);
    }
  };

  // Función para manejar cambios en el formulario
  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    setError('');
  };

  // Función para seleccionar departamento
  const handleDepartmentSelect = (departmentId) => {
    handleInputChange('departmentId', departmentId);
    setSpecialties([]);
    setDoctors([]);
    setAvailableSchedules([]);
    fetchSpecialties(departmentId);
  };

  // Función para seleccionar especialidad
  const handleSpecialtySelect = (specialtyId) => {
    handleInputChange('specialtyId', specialtyId);
    setDoctors([]);
    setAvailableSchedules([]);
    fetchDoctors(specialtyId);
  };

  // Función para seleccionar doctor
  const handleDoctorSelect = (doctor) => {
    setSelectedDoctor(doctor);
    handleInputChange('doctorId', doctor.id);
    setAvailableSchedules([]);
    
    // Generar fecha mínima (mañana)
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const minDate = tomorrow.toISOString().split('T')[0];
    handleInputChange('selectedDate', minDate);
    
    // Buscar turnos para mañana por defecto
    fetchAvailableSchedules(doctor.id, minDate);
  };

  // Función para cambiar fecha seleccionada
  const handleDateChange = (date) => {
    handleInputChange('selectedDate', date);
    if (formData.doctorId) {
      fetchAvailableSchedules(formData.doctorId, date);
    }
  };

  // Función para seleccionar turno
  const handleScheduleSelect = (schedule) => {
    setSelectedSchedule(schedule);
    handleInputChange('scheduleId', schedule.id);
    handleInputChange('appointmentDate', schedule.startTime);
    setStep(4);
  };

  // Función para resetear el formulario
  const handleReset = () => {
    setStep(1);
    setFormData({
      departmentId: '',
      specialtyId: '',
      doctorId: '',
      scheduleId: '',
      selectedDate: '',
      reason: '',
      notes: '',
      appointmentDate: ''
    });
    setDepartments([]);
    setSpecialties([]);
    setDoctors([]);
    setAvailableSchedules([]);
    setSelectedDoctor(null);
    setSelectedSchedule(null);
    setCreatedAppointment(null);
    setError('');
    setSuccess('');
  };

  // Función para ir a consultar citas (se puede conectar con el componente padre)
  const handleViewAppointments = () => {
    // Esta función debería ser pasada como prop desde PacientePanel
    // Por ahora resetearemos y iremos al paso 1
    handleReset();
    // En una implementación completa, esto navegaría a la sección "consultar-citas"
    console.log('Navegando a consultar citas...');
  };

  // Función para ir al paso anterior
  const handlePreviousStep = () => {
    if (step > 1) {
      setStep(step - 1);
      setError('');
    }
  };

  // Función para formatear hora
  const formatTime = (timeString) => {
    const time = new Date(timeString);
    return time.toLocaleTimeString('es-CO', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  // Función para formatear fecha
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-CO', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Cargar departamentos al montar el componente
  useEffect(() => {
    fetchDepartments();
  }, []);

  return (
    <div className="solicitar-cita">
      <Card className="solicitar-cita-card">
        <CardHeader className="solicitar-cita-header">
          <div className="header-content">
            <div className="header-icon">
              <Icons.CalendarIcon size={28} />
            </div>
            <div className="header-text">
              <h1>Solicitar Nueva Cita</h1>
              <p>Programa tu consulta médica en unos sencillos pasos</p>
            </div>
          </div>
          
          {/* Indicador de progreso */}
          <div className="progress-indicator">
            <div className={`step ${step >= 1 ? 'active' : ''}`}>
              <span>1</span>
              <small>Especialidad</small>
            </div>
            <div className={`step ${step >= 2 ? 'active' : ''}`}>
              <span>2</span>
              <small>Doctor</small>
            </div>
            <div className={`step ${step >= 3 ? 'active' : ''}`}>
              <span>3</span>
              <small>Horario</small>
            </div>
            <div className={`step ${step >= 4 ? 'active' : ''}`}>
              <span>4</span>
              <small>Detalles</small>
            </div>
            <div className={`step ${step >= 5 ? 'active' : ''}`}>
              <span>✓</span>
              <small>Confirmado</small>
            </div>
          </div>
        </CardHeader>

        <CardBody className="solicitar-cita-body">
          {/* Mensajes de estado */}
          {error && (
            <div className="message error-message">
              <Icons.AlertIcon size={20} />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="message success-message">
              <Icons.CheckIcon size={20} />
              <span>{success}</span>
            </div>
          )}

          {/* Paso 1: Seleccionar Departamento y Especialidad */}
          {step === 1 && (
            <div className="step-content">
              <div className="step-header">
                <h3>
                  <Icons.MedicalIcon size={24} />
                  Selecciona Departamento y Especialidad
                </h3>
                <p>Elige el área médica que necesitas</p>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label>Departamento Médico</label>
                  <select
                    className="form-select"
                    value={formData.departmentId}
                    onChange={(e) => handleDepartmentSelect(e.target.value)}
                    disabled={isLoading}
                  >
                    <option value="">Selecciona un departamento</option>
                    {departments.map(dept => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name || dept.departmentName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Especialidad</label>
                  <select
                    className="form-select"
                    value={formData.specialtyId}
                    onChange={(e) => handleSpecialtySelect(e.target.value)}
                    disabled={isLoading || !formData.departmentId}
                  >
                    <option value="">Selecciona una especialidad</option>
                    {specialties.map(specialty => (
                      <option key={specialty.id} value={specialty.id}>
                        {specialty.name || specialty.specialtyName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {isLoading && (
                <div className="loading-state">
                  <Icons.LoadingIcon size={24} />
                  <span>Cargando...</span>
                </div>
              )}
            </div>
          )}

          {/* Paso 2: Seleccionar Doctor */}
          {step === 2 && (
            <div className="step-content">
              <div className="step-header">
                <h3>
                  <Icons.DoctorsIcon size={24} />
                  Selecciona tu Doctor
                </h3>
                <p>Elige el profesional de tu preferencia</p>
              </div>

              <div className="doctors-grid">
                {doctors.length > 0 ? (
                  doctors.map(doctor => (
                    <div 
                      key={doctor.id}
                      className={`doctor-card ${selectedDoctor?.id === doctor.id ? 'selected' : ''}`}
                      onClick={() => handleDoctorSelect(doctor)}
                    >
                      <div className="doctor-avatar">
                        <Icons.DoctorsIcon size={32} />
                      </div>
                      <div className="doctor-info">
                        <h4>Dr. {doctor.fullname || doctor.fullName || doctor.name || 'Nombre'}</h4>
                        <p>{doctor.specialty?.name || doctor.department?.name || 'Especialidad'}</p>
                        <div className="doctor-details">
                          <span className="doctor-license">
                            <Icons.IdCardIcon size={16} />
                            Licencia: {doctor.license_number || 'N/A'}
                          </span>
                          <span className="doctor-experience">
                            <Icons.CalendarIcon size={16} />
                            {doctor.age ? `${doctor.age} años` : 'Experiencia médica'}
                          </span>
                          <span className="doctor-department">
                            <Icons.HospitalIcon size={16} />
                            {doctor.department?.name || 'Departamento'}
                          </span>
                          {doctor.phone && (
                            <span className="doctor-phone">
                              <Icons.PhoneIcon size={16} />
                              {doctor.phone}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="doctor-status">
                        <span className={`status-badge ${doctor.status === 'ACTIVE' ? 'active' : doctor.status === 'PENDING' ? 'pending' : 'inactive'}`}>
                          {doctor.status === 'ACTIVE' ? 'Disponible' : 
                           doctor.status === 'PENDING' ? 'En verificación' : 
                           doctor.status}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="no-results">
                    <Icons.DoctorsIcon size={48} />
                    <h4>No hay doctores disponibles</h4>
                    <p>No se encontraron doctores para esta especialidad.</p>
                  </div>
                )}
              </div>

              <div className="step-actions">
                <Button
                  variant="outline"
                  onClick={handlePreviousStep}
                  disabled={isLoading}
                >
                  <Icons.ChevronLeftIcon size={16} />
                  Anterior
                </Button>
              </div>
            </div>
          )}

          {/* Paso 3: Seleccionar Horario */}
          {step === 3 && (
            <div className="step-content">
              <div className="step-header">
                <h3>
                  <Icons.CalendarIcon size={24} />
                  Selecciona Fecha y Horario
                </h3>
                <p>Elige el día y hora que más te convenga</p>
              </div>

              <div className="schedule-selection">
                <div className="date-selector">
                  <label>Selecciona la fecha</label>
                  <Input
                    type="date"
                    value={formData.selectedDate}
                    onChange={(e) => handleDateChange(e.target.value)}
                    min={new Date(Date.now() + 86400000).toISOString().split('T')[0]}
                    disabled={isLoading}
                  />
                </div>

                <div className="selected-doctor-info">
                  <h4>Doctor Seleccionado:</h4>
                  <div className="doctor-summary">
                    <Icons.DoctorsIcon size={24} />
                    <div className="doctor-summary-details">
                      <span className="doctor-name">Dr. {selectedDoctor?.fullname || selectedDoctor?.fullName}</span>
                      <span className="doctor-specialty">{selectedDoctor?.specialty?.name}</span>
                      <span className="doctor-license">Lic. {selectedDoctor?.license_number}</span>
                    </div>
                  </div>
                </div>

                <div className="available-schedules">
                  <h4>Horarios Disponibles</h4>
                  {availableSchedules.length > 0 ? (
                    <div className="schedules-grid">
                      {availableSchedules.map(schedule => (
                        <div
                          key={schedule.id}
                          className={`schedule-card ${selectedSchedule?.id === schedule.id ? 'selected' : ''}`}
                          onClick={() => handleScheduleSelect(schedule)}
                        >
                          <div className="schedule-time">
                            <Icons.ClockIcon size={20} />
                            <span>
                              {formatTime(schedule.startTime)} - {formatTime(schedule.endTime)}
                            </span>
                          </div>
                          <div className="schedule-type">
                            {schedule.scheduleType || 'Consulta General'}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="no-schedules">
                      <Icons.CalendarIcon size={48} />
                      <h4>No hay horarios disponibles</h4>
                      <p>Selecciona otra fecha para ver más opciones.</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="step-actions">
                <Button
                  variant="outline"
                  onClick={handlePreviousStep}
                  disabled={isLoading}
                >
                  <Icons.ChevronLeftIcon size={16} />
                  Anterior
                </Button>
              </div>
            </div>
          )}

          {/* Paso 4: Detalles de la Cita */}
          {step === 4 && (
            <div className="step-content">
              <div className="step-header">
                <h3>
                  <Icons.MedicalIcon size={24} />
                  Detalles de la Consulta
                </h3>
                <p>Completa la información de tu cita médica</p>
              </div>

              {/* Resumen de la cita */}
              <div className="appointment-summary">
                <h4>Resumen de tu Cita</h4>
                <div className="summary-grid">
                  <div className="summary-item">
                    <Icons.DoctorsIcon size={20} />
                    <div>
                      <small>Doctor</small>
                      <span>{selectedDoctor?.fullName || selectedDoctor?.name}</span>
                    </div>
                  </div>
                  <div className="summary-item">
                    <Icons.CalendarIcon size={20} />
                    <div>
                      <small>Fecha y Hora</small>
                      <span>
                        {formatDate(formData.selectedDate)} a las {formatTime(selectedSchedule?.startTime)}
                      </span>
                    </div>
                  </div>
                  <div className="summary-item">
                    <Icons.MedicalIcon size={20} />
                    <div>
                      <small>Duración</small>
                      <span>
                        {formatTime(selectedSchedule?.startTime)} - {formatTime(selectedSchedule?.endTime)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Formulario de detalles */}
              <div className="appointment-form">
                <div className="form-group">
                  <label>
                    <Icons.MedicalIcon size={16} />
                    Motivo de la consulta *
                  </label>
                  <textarea
                    className="form-textarea"
                    value={formData.reason}
                    onChange={(e) => handleInputChange('reason', e.target.value)}
                    placeholder="Describe brevemente el motivo de tu consulta..."
                    rows={4}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>
                    <Icons.DocumentIcon size={16} />
                    Notas adicionales (opcional)
                  </label>
                  <textarea
                    className="form-textarea"
                    value={formData.notes}
                    onChange={(e) => handleInputChange('notes', e.target.value)}
                    placeholder="Información adicional que consideres importante..."
                    rows={3}
                  />
                </div>
              </div>

              {/* Información importante */}
              <div className="important-info">
                <div className="info-card">
                  <Icons.AlertIcon size={20} />
                  <div>
                    <h5>Información Importante</h5>
                    <ul>
                      <li>Llega 15 minutos antes de tu cita</li>
                      <li>Trae tu documento de identidad y carnet de salud</li>
                      <li>Si necesitas cancelar, hazlo con 24 horas de anticipación</li>
                      <li>Recibirás una confirmación por email</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="step-actions">
                <Button
                  variant="outline"
                  onClick={handlePreviousStep}
                  disabled={isLoading}
                >
                  <Icons.ChevronLeftIcon size={16} />
                  Anterior
                </Button>
                
                <Button
                  variant="primary"
                  onClick={createAppointment}
                  disabled={isLoading || !formData.reason.trim()}
                  className="submit-button"
                >
                  {isLoading ? (
                    <>
                      <Icons.LoadingIcon size={16} />
                      Solicitando...
                    </>
                  ) : (
                    <>
                      <Icons.CalendarIcon size={16} />
                      Solicitar Cita
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}

          {/* Paso 5: Confirmación de Cita Creada */}
          {step === 5 && (
            <div className="step-content">
              <div className="confirmation-content">
                <div className="confirmation-header">
                  <div className="confirmation-icon">
                    <Icons.CheckIcon size={48} />
                  </div>
                  <h2>¡Cita Confirmada!</h2>
                  <p>Tu solicitud de cita médica ha sido procesada exitosamente</p>
                </div>

                {/* Detalles de la cita confirmada */}
                <div className="appointment-confirmation">
                  <h3>Detalles de tu Cita</h3>
                  <div className="confirmation-details">
                    <div className="detail-group">
                      <div className="detail-item">
                        <Icons.DoctorsIcon size={24} />
                        <div>
                          <strong>Doctor</strong>
                          <span>Dr. {selectedDoctor?.fullname || selectedDoctor?.fullName}</span>
                          <span className="doctor-detail">{selectedDoctor?.specialty?.name} - Lic. {selectedDoctor?.license_number}</span>
                        </div>
                      </div>
                      
                      <div className="detail-item">
                        <Icons.CalendarIcon size={24} />
                        <div>
                          <strong>Fecha y Hora</strong>
                          <span>{formatDate(formData.selectedDate)}</span>
                          <span>{formatTime(selectedSchedule?.startTime)} - {formatTime(selectedSchedule?.endTime)}</span>
                        </div>
                      </div>
                      
                      <div className="detail-item">
                        <Icons.MedicalIcon size={24} />
                        <div>
                          <strong>Motivo</strong>
                          <span>{formData.reason}</span>
                        </div>
                      </div>

                      {formData.notes && (
                        <div className="detail-item">
                          <Icons.DocumentIcon size={24} />
                          <div>
                            <strong>Notas Adicionales</strong>
                            <span>{formData.notes}</span>
                          </div>
                        </div>
                      )}

                      {createdAppointment && (
                        <div className="detail-item">
                          <Icons.IdCardIcon size={24} />
                          <div>
                            <strong>Número de Confirmación</strong>
                            <span className="confirmation-number">
                              #{createdAppointment.id || createdAppointment.appointmentId || 'CITA-' + Date.now()}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Información importante */}
                  <div className="confirmation-info">
                    <div className="info-item">
                      <Icons.AlertIcon size={20} />
                      <div>
                        <strong>Información Importante</strong>
                        <ul>
                          <li>Te enviaremos un recordatorio 24 horas antes de tu cita</li>
                          <li>Si necesitas reprogramar, hazlo con al menos 12 horas de anticipación</li>
                          <li>Llega 15 minutos antes de la hora programada</li>
                          <li>Trae tu documento de identidad y carnet de salud</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* Acciones */}
                  <div className="confirmation-actions">
                    <Button
                      variant="primary"
                      onClick={handleReset}
                      className="new-appointment-button"
                    >
                      <Icons.PlusIcon size={16} />
                      Solicitar Nueva Cita
                    </Button>
                    
                    <Button
                      variant="outline"
                      onClick={handleViewAppointments}
                      className="view-appointments-button"
                    >
                      <Icons.CalendarIcon size={16} />
                      Ver Mis Citas
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {isLoading && step > 1 && step < 5 && (
            <div className="loading-overlay">
              <div className="loading-content">
                <Icons.LoadingIcon size={32} />
                <span>Cargando...</span>
              </div>
            </div>
          )}
        </CardBody>

        {/* Botón de reiniciar */}
        {(step > 1 && step < 5) && (
          <div className="card-footer">
            <Button
              variant="ghost"
              onClick={handleReset}
              disabled={isLoading}
              className="reset-button"
            >
              <Icons.RefreshIcon size={16} />
              Comenzar de Nuevo
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
};

export default SolicitarCita;