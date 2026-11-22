import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardBody, Button, Input } from '../../ui';
import Icons from '../../ui/Icons';
import './ReprogramarCita.css';

// --- Función auxiliar para formatear fechas 
const formatScheduleTime = (dateString) => {
  if (!dateString) return '...'; // Guarda contra 'Invalid Date'
  const date = new Date(dateString);
  return date.toLocaleTimeString('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
};

const formatScheduleDate = (dateString) => {
  if (!dateString) return '...'; // Guarda contra 'Invalid Date'
  const date = new Date(dateString);
  return date.toLocaleDateString('es-CO', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

// Genera la fecha de mañana en formato YYYY-MM-DD
const getTomorrowDateString = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
};

const RescheduleModal = ({ isOpen, onClose, appointment, doctorData, getAuthToken, onRescheduleSuccess }) => {
  
  // 1. Estados para el flujo
  const [currentView, setCurrentView] = useState('schedules'); // 'schedules' o 'doctors'
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // 2. Estados para los datos
  const [doctors, setDoctors] = useState([]);
  const [availableSchedules, setAvailableSchedules] = useState([]);
  
  // 3. Estados para la selección
  const [selectedDoctorId, setSelectedDoctorId] = useState(null);
  const [selectedSchedule, setSelectedSchedule] = useState(null);  
  const [selectedScheduleId, setSelectedScheduleId] = useState(null);
  const [selectedDate, setSelectedDate] = useState(getTomorrowDateString());

  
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

  // -- EFECTOS --

  useEffect(() => {
    if (isOpen && appointment) {
      resetStates();
      // Carga los horarios del médico actual para mañana por defecto
      setSelectedDoctorId(appointment.doctorId);
      fetchAvailableSchedules(appointment.doctorId, selectedDate);
    }
  }, [isOpen, appointment]);

  const resetStates = () => {
    setCurrentView('schedules');
    setIsLoading(false);
    setError('');
    setAvailableSchedules([]);
    setDoctors([]);
    setSelectedScheduleId(null);
    setSelectedDate(getTomorrowDateString());
  };

  // Función para obtener turnos 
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

      if (!response.ok) {
        // Esto captura el error 500 y lo muestra
        throw new Error('Error al cargar turnos disponibles desde el servidor.');
      }
      const schedules = await response.json();
      setAvailableSchedules(schedules || []);
    } catch (err) {
      setError(err.message); 
    } finally {
      setIsLoading(false);
    }
  };


  // Función para cargar la lista de otros doctores 
  const fetchDoctors = async () => {
    setIsLoading(true);
    setError('');
    
    // Necesitamos el specialtyId del doctor actual
    // Asegúrate de que 'doctorData' y 'appointment' no sean nulos
    const currentDoctor = doctorData ? doctorData[appointment.doctorId] : null;
    let currentSpecialtyId = currentDoctor ? currentDoctor.specialtyId : null;


    if (!currentSpecialtyId) {
       // Fallback si no encontramos specialtyId, usamos el de la cita si existe
       if(appointment && appointment.specialtyId) { // Verificación extra
         currentSpecialtyId = appointment.specialtyId;
       } else {
         setError("No se pudo determinar la especialidad del doctor actual.");
         setIsLoading(false);
         return;
       }
    }

    setCurrentView('doctors'); 

    try {
      const token = getAuthToken();
      const response = await fetch(`http://localhost:3000/api/v1/users/specialty/${currentSpecialtyId}?page=1&limit=20`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
      });

      if (!response.ok) throw new Error('No se pudieron cargar los doctores.');
      
      const doctorsArray = await response.json();
      if (!Array.isArray(doctorsArray)) throw new Error('Formato de respuesta de doctores inesperado');

      const availableDoctors = doctorsArray.filter(
        doctor => (doctor.status === 'ACTIVE' || doctor.status === 'PENDING') && doctor.id !== appointment.doctorId
      );
      setDoctors(availableDoctors);

    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Función para manejar la selección de un nuevo doctor
  const handleSelectDoctor = (doctor) => {
    setSelectedDoctorId(doctor.id);
    setCurrentView('schedules'); // Vuelve a la vista de horarios
    // Busca horarios para el nuevo doctor en la fecha ya seleccionada
    fetchAvailableSchedules(doctor.id, selectedDate); 
  };

  // Función para manejar el cambio de fecha
  const handleDateChange = (newDate) => {
    setSelectedDate(newDate);
    fetchAvailableSchedules(selectedDoctorId, newDate);
  };

  //handle para guarad el id y el objeto 
  const handleScheduleSelect = (schedule) => {
    setSelectedSchedule(schedule);
    setSelectedScheduleId(schedule.id);
  };

  // Función final para enviar la reprogramación 
  const handleSubmitReschedule = async () => {
    if (!selectedScheduleId) {
      alert('Por favor, selecciona un nuevo horario.');
      return;
    }

    setIsLoading(true);
    try {
      const token = getAuthToken();
      // Endpoint de tu captura de Postman
      const response = await fetch(`http://localhost:3000/api/v1/diagnostics/appointments/${appointment.id}/reschedule`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        // Tu backend espera el ID del *nuevo* turno
        body: JSON.stringify({ newScheduleId: selectedScheduleId }) 
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.msg || 'Error al reprogramar la cita.');
      }
      
      setIsLoading(false); // Detener el spinner
      setCurrentView('success'); // Mostrar la pantalla de éxito
      onRescheduleSuccess(); // Refrescar el panel de paciente en segundo plano

    } catch (err) {
      // Reemplazo de Swal.fire
      alert(`Error: ${err.message}`);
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

  // -- RENDERIZADO --

  if (!isOpen) return null;

  const getSelectedDoctorName = () => {
    // Manejo de nulos
    if (selectedDoctorId === appointment?.doctorId) {
      return doctorData[appointment.doctorId]?.fullname || 'Doctor Original';
    }
    const newDoctor = doctors.find(doc => doc.id === selectedDoctorId);
    return newDoctor?.fullname || 'Doctor';
  };

  const CalendarIcon = Icons.CalendarIcon || 'span';
  const DoctorsIcon = Icons.DoctorsIcon || 'span';
  const ClockIcon = Icons.ClockIcon || 'span';
  const MedicalIcon = Icons.MedicalIcon || 'span'; 
  
  const currentDoctorName = doctorData && appointment ? (doctorData[appointment.doctorId]?.fullname || 'Cargando...') : 'Cargando...';
  const currentAppointmentDate = appointment ? formatScheduleDate(appointment.appointmentDate) : '';
  const currentAppointmentTime = appointment ? formatScheduleTime(appointment.appointmentDate) : '';

    return (
    <div className="reschedule-modal-overlay">
      <div className="reschedule-modal-content">
        
        {/* Encabezado */}
        <div className="reschedule-modal-header">
          <h3>Reprogramar Cita</h3>
          <button onClick={onClose} className="modal-close-btn" disabled={isLoading}>&times;</button>
        </div>

        {/* Info de la Cita Actual (Read-Only) */}
        {currentView !== 'success' && (
            <div className="current-appointment-info">
            <div className="summary-grid">
                <div className="summary-item">
                <DoctorsIcon size={20} />
                <div>
                    <small>Doctor Actual</small>
                    <span>{currentDoctorName}</span>
                </div>
                </div>
                <div className="summary-item">
                <CalendarIcon size={20} />
                <div>
                    <small>Fecha Actual</small>
                    <span>{currentAppointmentDate}</span>
                </div>
                </div>
                <div className="summary-item">
                <ClockIcon size={20} />
                <div>
                    <small>Hora Actual</small>
                    <span>{currentAppointmentTime}</span>
                </div>
                </div>
            </div>
            </div>
        )}
        {/* Contenido Principal (El Asistente) */}
        <div className="reschedule-modal-body">
          {error && <div className="error-message" style={{color: 'red'}}>{error}</div>}
        {isLoading && (
        <div className="loading-overlay">
            <div className="loading-spinner-content">
            Cargando...
            </div>
        </div>
        )}
          {/* === VISTA 1: Lista de Horarios === */}
          {currentView === 'schedules' && !isLoading && (
            <div className="schedules-view">
              <h4>
                Horarios Disponibles para: {getSelectedDoctorName()}
              </h4>
              {/* Input de Fecha */}
               <div className="date-picker-wrapper">
                <label htmlFor="scheduleDate">Seleccionar fecha:</label>
                <Input 
                  type="date" 
                  id="scheduleDate"
                  value={selectedDate} // Usa el estado 'selectedDate'
                  min={getTomorrowDateString()}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="date-input"
                />
              </div>

              <div className="schedules-grid">
                {availableSchedules.length > 0 ? (
                  availableSchedules.map(schedule => (
                    <Button
                      key={schedule.id}
                      variant={selectedSchedule?.id === schedule.id ? 'solid' : 'outline'}
                      className={`schedule-slot ${selectedSchedule?.id === schedule.id ? 'selected' : ''}`}
                      onClick={() => handleScheduleSelect(schedule)} // Llama al handler
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                        <ClockIcon size={16} />
                        <span>{formatScheduleTime(schedule.startTime)}</span>
                      </div>
                    </Button>
                  ))
                ) : (
                  <p className="no-schedules-message">
                    No hay horarios disponibles para esta fecha.
                  </p>
                )}
              </div>
              <button className="btn-secondary" onClick={fetchDoctors}>
                ¿Desea ver los horarios de otro doctor?
              </button>
            </div>
          )}
          
          {/* === VISTA 2: Lista de Doctores === */}
          {currentView === 'doctors' && !isLoading && (
            <div className="doctors-view">
              <h4>Selecciona otro Doctor (misma especialidad)</h4>
              <div className="doctors-list">
                {doctors.length > 0 ? (
                  doctors.map(doc => (
                    <button
                      key={doc.id}
                      className="doctor-slot"
                      onClick={() => handleSelectDoctor(doc)}
                    >
                      {doc.fullname}
                      <span>{doc.specialty?.name || 'Especialidad'}</span>
                    </button>
                  ))
                ) : (
                  <p>No hay otros doctores disponibles en esta especialidad.</p>
                )}
              </div>
              <button className="btn-secondary" onClick={() => {
                setCurrentView('schedules');
                if (appointment) {
                  fetchAvailableSchedules(appointment.doctorId, selectedDate);
                  setSelectedDoctorId(appointment.doctorId);
                }
              }}>
                Volver a los horarios de {currentDoctorName}
              </button>
            </div>
          )}

        {/* --- PANTALLA DE ÉXITO --- */}
          {currentView === 'success' && !isLoading && (
            <div className="success-view-content">
              <Icons.CheckIcon size={48} />
              <h3>¡Cita Reprogramada!</h3>
              <p>Tu cita ha sido actualizada correctamente.</p>
              <p>Revisa tu correo y/o WhatsApp para la confirmación.</p>
              <Button variant="solid" onClick={onClose} style={{ marginTop: '20px' }}>
                Finalizar
              </Button>
            </div>
          )}

        </div>

        {/* Acciones Finales */}
        {currentView !== 'success' && (
            <div className="reschedule-modal-actions">
            <button className="btn-secondary" onClick={onClose} disabled={isLoading}>
                Cerrar
            </button>
            <button 
                className="btn-primary"
                onClick={handleSubmitReschedule}
                disabled={!selectedScheduleId || isLoading}
            >
                {isLoading ? 'Reprogramando...' : 'Confirmar Reprogramación'}
            </button>
            </div>
        )}
      </div>
    </div>
    );

};

    export default RescheduleModal;