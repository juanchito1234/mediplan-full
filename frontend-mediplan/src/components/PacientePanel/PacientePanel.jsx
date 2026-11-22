import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import Sidebar from '../Sidebar/Sidebar';
// Componente unificado de perfil
import MiPerfil from '../ui/MiPerfil/MiPerfil';
import { Button, Input } from '../ui';
import { 
  CalendarIcon, 
  PlusIcon, 
  ClipboardIcon, 
  CreditCardIcon, 
  LabIcon, 
  StethoscopeIcon, 
  ProfileIcon, 
  HospitalIcon,
  PillIcon,
  MobileIcon,
  ChartIcon,
  BellIcon,
  LocationIcon,
  CloseIcon,
  EyeIcon,
  CheckIcon, 
  AlertIcon
  
} from '../ui/Icons';
import HistoriaMedica from './HistoriaMedica/HistoriaMedica';
import SolicitarCita from './SolicitarCita/SolicitarCita';
import RescheduleModal from './ReprogramarCita/ReprogramarCita'; // 

import './PacientePanel.css';

/**
 * Determina el estado de cancelabilidad de una cita.
 * @param {object} appointment - El objeto de la cita.
 * @returns {object} - Un objeto con el estado de cancelabilidad.
 */
const getAppointmentCancellability = (appointment) => {
  // Valores por defecto
  const defaultState = {
    isCancellable: false,
    isWithin24Hours: true,
    isCancellableStatus: false,
    title: "No se puede cancelar esta cita"
  };

  if (!appointment || !appointment.appointmentDate) {
    return { ...defaultState, title: "Datos de cita inválidos" };
  }

  // Si la cita ya está cancelada, no se puede cancelar de nuevo
  if (appointment.status === 'CANCELLED') {
    return {
      ...defaultState,
      isCancellable: false,
      isCancellableStatus: false,
      title: "Esta cita ya ha sido cancelada"
    };
  }

  const appointmentDate = new Date(appointment.appointmentDate);
  const now = new Date();
  const hoursDiff = (appointmentDate.getTime() - now.getTime()) / (1000 * 60 * 60);

  const isWithin24Hours = hoursDiff < 24;
  const isCancellableStatus = appointment.status === 'SCHEDULED' || appointment.status === 'PENDING';
  const isCancellable = isCancellableStatus && !isWithin24Hours;

  let title = "Cancelar cita";
  if (!isCancellableStatus) {
    title = "Esta cita ya no está programada";
  } else if (isWithin24Hours) {
    title = "No puedes cancelar con menos de 24h de antelación";
  }

  return {
    isCancellable,
    isWithin24Hours,
    isCancellableStatus,
    title
  };
};

 const ConfirmationModal = ({ isOpen, onClose, onConfirm }) => {
    if (!isOpen) return null;
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
          <h4>¿Estás seguro que deseas cancelar esta cita?</h4>
          <p>Esta acción no se puede revertir.</p>
          <div className="modal-actions">
            <button
              className="btn-modal btn-secondary-modal"
              onClick={onClose}
            >
              Cerrar
            </button>
            <button
              className="btn-modal btn-danger-modal"
              onClick={onConfirm}
            >
              Aceptar
            </button>
          </div>
        </div>
      </div>
    );
  };


const SuccessModal = ({ isOpen, onClose, message }) => {
  if (!isOpen) return null;

  return (
    <div className="reschedule-modal-overlay">
      <div className="reschedule-modal-content" style={{ maxWidth: '450px' }}>
        <div className="reschedule-modal-body">
          <div className="success-view-content">
            <CheckIcon size={48}/>
            <h3>¡Éxito!</h3>
            <p>{message}</p>
            <Button variant="solid" onClick={onClose} style={{ marginTop: '20px' }}>
              Finalizar
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

const ErrorModal = ({ isOpen, onClose, message }) => {
  if (!isOpen) return null;
  return (
    <div className="reschedule-modal-overlay">
      <div className="reschedule-modal-content" style={{ maxWidth: '450px' }}>
        <div className="reschedule-modal-body">
          <div className="success-view-content">
            <AlertIcon size={48}/>
            <h3>Ocurrió un Error</h3>
            <p style={{ maxWidth: '350px' }}>{message}</p>
            <Button variant="solid" onClick={onClose} style={{ marginTop: '20px' }}>
              Cerrar
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};


const PacientePanel = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [activeCategory, setActiveCategory] = useState('consultar-citas');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Estados para el historial de citas y datos del paciente
  const [appointments, setAppointments] = useState([]);
  const [medicalHistory, setMedicalHistory] = useState(null);
  const [patientData, setPatientData] = useState(null);
  const [userData, setUserData] = useState(null);
  const [completePatientProfile, setCompletePatientProfile] = useState(null);
  const [doctorData, setDoctorData] = useState({});
  const [currentPage, setCurrentPage] = useState(1);
  const [appointmentsPerPage] = useState(4);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [appointmentToCancel, setAppointmentToCancel] = useState(null); // Guarda el ID

  // estados para modal de confirmacion o error
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [isErrorModalOpen, setIsErrorModalOpen] = useState(false);
  const [modalMessage, setModalMessage] = useState(""); // Para guardar el mensaje de error

  // Estados para la reprogramacion de citas 
  const [isRescheduleModalOpen, setIsRescheduleModalOpen] = useState(false);
  const [appointmentToReschedule, setAppointmentToReschedule] = useState(null);

  // Estados para el sistema de colas
  const [isQueueModalOpen, setIsQueueModalOpen] = useState(false);
  const [queueInfo, setQueueInfo] = useState(null);
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [checkInError, setCheckInError] = useState('');


  // Efecto para cargar los datos del paciente al montar el componente
  useEffect(() => {
    loadPatientData();
  }, []);

  // efecto para cargar los datos cada vez que eel usuario vuelva al navegador 
  useEffect(() => {
    // Función que se ejecuta cuando la ventana vuelve a estar visible
    const onFocus = () => {
      console.log('Ventana re-enfocada, actualizando datos...');
      handleRefreshData(); 
    };

    // Añade el "escuchador" de eventos
    window.addEventListener('focus', onFocus);
    window.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        onFocus();
      }
    });

    // Limpia los "escuchadores" cuando el componente se destruye
    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('visibilitychange', onFocus);
    };
  }, []); // El array vacío asegura que esto se configure solo una vez


  // Categorías específicas para el rol de Paciente
  const pacienteCategories = [
    { id: 'consultar-citas', name: 'Inicio', icon: <CalendarIcon size={20} /> },
    { id: 'solicitar-cita', name: 'Solicita tu cita', icon: <PlusIcon size={20} /> },
    { id: 'historial-citas', name: 'Todas tus citas', icon: <ClipboardIcon size={20} /> },
    { id: 'historia-medica', name: 'Historia Médica', icon: <ClipboardIcon size={20} /> },
    { id: 'pagos', name: 'Pagos', icon: <CreditCardIcon size={20} /> },
    { id: 'resultados', name: 'Resultados', icon: <LabIcon size={20} /> },
    { id: 'chat-online', name: 'Chat Online', icon: <MobileIcon size={20} /> },
    { id: 'telecitas', name: 'Telecitas', icon: <MobileIcon size={20} /> },
    { id: 'medicamentos', name: 'Medicamentos', icon: <PillIcon size={20} /> },
    { id: 'especialidades-medicas', name: 'Especialidades médicas', icon: <StethoscopeIcon size={20} /> },
    { id: 'perfil', name: 'Mi Perfil', icon: <ProfileIcon size={20} /> }
  ];

  // Función para recargar los datos manualmente
  const handleRefreshData = async () => {
    setCurrentPage(1); // Resetear a la primera página
    await loadPatientData();
  };

  // Funciones de paginación
  const sortedAppointments = appointments
    .slice()
    .sort((a, b) => new Date(b.appointmentDate) - new Date(a.appointmentDate));

  const indexOfLastAppointment = currentPage * appointmentsPerPage;
  const indexOfFirstAppointment = indexOfLastAppointment - appointmentsPerPage;
  const currentAppointments = sortedAppointments.slice(indexOfFirstAppointment, indexOfLastAppointment);
  const totalPages = Math.ceil(sortedAppointments.length / appointmentsPerPage);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  const handleCategorySelect = (categoryId) => {

  if (categoryId === "historia-medica") {
    const storedUser = JSON.parse(localStorage.getItem('user'));
    const historyId = storedUser?.patientHistoryId;

    if (historyId) {
      localStorage.setItem('patientHistoryId', historyId);
      console.log(`patientHistoryId almacenado: ${historyId}`);
    } else {
      console.warn("No se encontró el patientHistoryId en localStorage.user");
    }
  }


    setActiveCategory(categoryId);
  };

  const handleLogout = () => {
    logout();
  };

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

  // Función para obtener la información del doctor por doctorId
  const fetchDoctorData = async (doctorId) => {
    if (!doctorId || doctorData[doctorId]) return doctorData[doctorId];
    
    try {
      const token = getAuthToken();
      const response = await fetch(`http://localhost:3000/api/v1/users/id/MEDICO/${doctorId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const doctor = await response.json();
        console.log('Doctor Data:', doctor);
        
        // Guardar en el estado para evitar hacer la misma petición múltiples veces
        setDoctorData(prev => ({
          ...prev,
          [doctorId]: doctor
        }));
        
        return doctor;
      } else {
        console.error('Error al obtener datos del doctor:', response.status);
        return null;
      }
    } catch (error) {
      console.error('Error fetching doctor data:', error);
      return null;
    }
  };

  // Función para obtener los datos completos del usuario (información básica del PACIENTE)
  const fetchUserData = async (userId) => {
    if (!userId) return null;
    
    setIsLoading(true);
    
    try {
      const token = getAuthToken();
      const response = await fetch(`http://localhost:3000/api/v1/users/id/PACIENTE/${userId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const userData = await response.json();
        console.log('User Data:', userData);
        setUserData(userData);
        return userData;
      } else {
        console.error('Error al obtener datos del usuario:', response.status);
        return null;
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
      setError('Error al cargar los datos del usuario');
      return null;
    }
  };

  // Función para obtener los datos del paciente por userId
  const fetchPatientData = async (userId) => {
    if (!userId) return null;
    
    setIsLoading(true);
    setError('');
    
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
        const patientData = await response.json();
        console.log('Patient Data:', patientData);
        setPatientData(patientData);
        return patientData;
      } else {
        throw new Error('Error al obtener datos del paciente');
      }
    } catch (error) {
      console.error('Error fetching patient data:', error);
      setError('Error al cargar los datos del paciente');
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  // Función para obtener el historial médico por patientId
  const fetchMedicalHistory = async (patientId) => {
    if (!patientId) return null;
    
    setIsLoading(true);
    setError('');
    
    try {
      const token = getAuthToken();
      const response = await fetch(`http://localhost:3000/api/v1/patients/history/${patientId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const historyData = await response.json();
        console.log('Medical History:', historyData);
        setMedicalHistory(historyData);
        return historyData;
      } else {
        throw new Error('Error al obtener el historial médico');
      }
    } catch (error) {
      console.error('Error fetching medical history:', error);
      setError('Error al cargar el historial médico');
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  // Función para obtener las citas por historyId
  const fetchAppointments = async (historyId) => {
    if (!historyId) return [];
    
    setIsLoading(true);
    setError('');
    
    try {
      const token = getAuthToken();
      const response = await fetch(`http://localhost:3000/api/v1/diagnostics/appointments/history/${historyId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const appointmentsData = await response.json();
        console.log('Appointments Data:', appointmentsData);
        
        // Obtener información de los doctores para cada cita
        const uniqueDoctorIds = [...new Set(appointmentsData.map(apt => apt.doctorId).filter(Boolean))];
        
        // Hacer las peticiones de doctores en paralelo
        await Promise.all(
          uniqueDoctorIds.map(doctorId => fetchDoctorData(doctorId))
        );
        
        setAppointments(appointmentsData);
        return appointmentsData;
      } else {
        throw new Error('Error al obtener las citas');
      }
    } catch (error) {
      console.error('Error fetching appointments:', error);
      setError('Error al cargar las citas');
      return [];
    } finally {
      setIsLoading(false);
    }
  };

  // Función principal para cargar todos los datos del paciente
  const loadPatientData = async () => {
    setIsLoading(true); // Mantenemos esto
    setError('');
    try {
      const userId = getUserIdFromToken();
      if (!userId) {
        setError('No se pudo obtener el ID del usuario');
        setIsLoading(false);
        return;
      }

     // 1. Ejecutar peticiones independientes EN PARALELO
        const [user, patient] = await Promise.all([
         fetchUserData(userId),
         fetchPatientData(userId)
        ]);
        // Si algo falló (ej. el paciente no existe), detenemos
        if (!patient) {
         setIsLoading(false);
        return; 
        }
        // 2. Ejecutar peticiones dependientes (secuenciales)
        const history = await fetchMedicalHistory(patient.id);
        if (!history) {
         setIsLoading(false);
        return;
        }

      // 4. Obtener citas
      await fetchAppointments(history.id);

      // 5. Combinar toda la información en un perfil completo
      const completeProfile = {
        // Datos básicos del usuario
        ...user,
        // Datos específicos del paciente
        patientId: patient.id,
        patientUserId: patient.userId,
        documentNumber: patient.documentNumber,
        patientAge: patient.age,
        patientGender: patient.gender,
        patientPhone: patient.phone,
        patientAddress: patient.address,
        patientState: patient.state,
        patientCreatedAt: patient.createdAt,
        patientUpdatedAt: patient.updatedAt,
        // Historial médico
        patientHistory: patient.patientHistory
      };
      
      setCompletePatientProfile(completeProfile);
      console.log('Complete Patient Profile:', completeProfile);
      
    } catch (error) {
      console.error('Error loading patient data:', error);
      setError('Error al cargar los datos del paciente');
    } finally {
      setIsLoading(false);
    }
  };

  // Funcion para cancelar citas 
  const handleCancelAppointment = async (appointmentId) => {
    setIsLoading(true);
    setError(''); 

    try {
      const token = getAuthToken();
      const response = await fetch(
        `http://localhost:3000/api/v1/diagnostics/appointments/${appointmentId}/cancel`,
        {
          method: 'DELETE', 
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      ); 

      if (!response.ok) {
        let errorMsg = `Error: ${response.status} (${response.statusText})`;

        // Intenta leer como JSON solo si el tipo de contenido es correcto
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const errorData = await response.json();
          errorMsg = errorData.msg || errorData.message || 'Error al cancelar la cita.';
        } else {
          errorMsg = "La ruta no fue encontrada o hubo un error en el servidor (404/500).";
          console.log("Respuesta no-JSON recibida:", await response.text());
        }
        
        throw new Error(errorMsg);
      }

      setModalMessage('Tu cita ha sido cancelada exitosamente.');
      setIsSuccessModalOpen(true); 
      handleRefreshData();
      
    } catch (error) {
      console.error('Error cancelling appointment:', error);
      setModalMessage(error.message);
      setIsErrorModalOpen(true);     
    } finally {
      setIsLoading(false);
    }
  }

  // Función para hacer check-in en la cola
  const handleCheckIn = async (appointment) => {
    if (!appointment.scheduleId) {
      setCheckInError('No se encontró el ID del turno');
      return;
    }

    setIsCheckingIn(true);
    setCheckInError('');

    try {
      const token = getAuthToken();
      const response = await fetch('http://localhost:3000/api/v1/schedules/queues/join', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          scheduleId: appointment.scheduleId
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Check-in exitoso:', result);
        
        // Obtener la posición en la cola inmediatamente después del check-in
        await fetchQueuePosition(appointment.scheduleId);
        
        alert('Check-in realizado exitosamente. Ya estás en la sala de espera.');
        handleRefreshData();
      } else {
        const errorData = await response.json();
        throw new Error(errorData.msg || errorData.message || 'Error al hacer check-in');
      }
    } catch (error) {
      console.error('Error en check-in:', error);
      setCheckInError(error.message);
      alert(`Error: ${error.message}`);
    } finally {
      setIsCheckingIn(false);
    }
  };

  // Funcion para cancelar turno 


  // Función para obtener la posición en la cola
  const fetchQueuePosition = async (scheduleId) => {
    if (!scheduleId) {
      setCheckInError('No se encontró el ID del turno');
      return;
    }

    setIsCheckingIn(true);
    setCheckInError('');

    try {
      const token = getAuthToken();
      const response = await fetch(`http://localhost:3000/api/v1/schedules/queues/ticket/${scheduleId}/position`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Posición en cola:', result);
        setQueueInfo(result);
        setIsQueueModalOpen(true);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.msg || errorData.message || 'Error al obtener la posición en la cola');
      }
    } catch (error) {
      console.error('Error al obtener posición en cola:', error);
      setCheckInError(error.message);
      alert(`Error: ${error.message}`);
    } finally {
      setIsCheckingIn(false);
    }
  };

  const ConfirmationModal = ({ isOpen, onClose, onConfirm }) => {
    if (!isOpen) return null;

    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
          
          <h4>¿Estás seguro que deseas cancelar esta cita?</h4>
          <p>Esta acción no se puede revertir.</p>

          <div className="modal-actions">
            
            <button 
              className="btn-modal btn-secondary-modal" 
              onClick={onClose}
            >
              Cerrar
            </button>
            <button 
              className="btn-modal btn-danger-modal" 
              onClick={onConfirm}
            >
              Aceptar
            </button>
          </div>
        </div>
      </div>
    );
  };

  // Modal para mostrar la posición en la cola
  const QueueModal = ({ isOpen, onClose, queueInfo }) => {
    if (!isOpen) return null;

    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal-content queue-modal" onClick={(e) => e.stopPropagation()}>
          <div className="queue-modal-header">
            <h3>Sala de Espera</h3>
            <button className="close-btn" onClick={onClose}>
              <CloseIcon size={20} />
            </button>
          </div>
          
          <div className="queue-modal-body">
            {queueInfo ? (
              <>
                <div className="queue-position">
                  <div className="position-circle">
                    <span className="position-number">{queueInfo.position}</span>
                  </div>
                  <p className="position-label">Tu posición en la cola</p>
                </div>

                <div className="queue-status">
                  <span className={`status-badge ${queueInfo.status?.toLowerCase()}`}>
                    {queueInfo.status === 'WAITING' ? '⏳ En espera' : 
                     queueInfo.status === 'IN_PROGRESS' ? 'En consulta' : 
                     queueInfo.status === 'COMPLETED' ? 'Completado' : 
                     queueInfo.status}
                  </span>
                </div>

                <div className="queue-info">
                  <p className="queue-message">
                    {queueInfo.position === 1 
                      ? '¡Eres el siguiente! Por favor mantente atento.' 
                      : `Hay ${queueInfo.position - 1} ${queueInfo.position - 1 === 1 ? 'persona' : 'personas'} delante de ti.`}
                  </p>
                  <p className="queue-tip">
                    Permanece en la sala de espera. Serás llamado cuando sea tu turno.
                  </p>
                </div>
              </>
            ) : (
              <div className="loading-container">
                <div className="loading-spinner"></div>
                <p>Cargando información de la cola...</p>
              </div>
            )}
          </div>

          <div className="modal-actions">
            <button 
              className="btn-modal btn-primary-modal" 
              onClick={onClose}
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderContent = () => {
    switch (activeCategory) {
      case 'consultar-citas':
        return (
          <div className="paciente-content">
            <div className="paciente-header">
              <div>
                <h1>Mi Portal de Salud</h1>
                <p>Bienvenido/a, {completePatientProfile?.fullname || userData?.fullname || patientData?.fullName || 'Paciente'}</p>
              </div>
              <button 
                className="btn-secondary"
                onClick={handleRefreshData}
                disabled={isLoading}
              >
                {isLoading ? 'Cargando...' : 'Actualizar'}
              </button>
            </div>

            {error && (
              <div className="error-message">
                {error}
              </div>
            )}

            <div className="quick-access">
              <h3>Acceso Rápido</h3>
              <div className="quick-actions">
                <button className="action-btn" onClick={() => setActiveCategory('solicitar-cita')}>
                  <span className="action-icon"><CalendarIcon size={20} /></span>
                  <div>
                    <strong>Agendar Cita</strong>
                    <small>Solicitar nueva cita médica</small>
                  </div>
                </button>
                
                <button className="action-btn" onClick={() => setActiveCategory('historial-citas')}>
                  <span className="action-icon"><ClipboardIcon size={20} /></span>
                  <div>
                    <strong>Ver Historial</strong>
                    <small>Citas anteriores</small>
                  </div>
                </button>
                
                <button className="action-btn" onClick={() => setActiveCategory('historia-medica')}>
                  <span className="action-icon"><LabIcon size={20} /></span>
                  <div>
                    <strong>Historia Médica</strong>
                    <small>Expediente completo</small>
                  </div>
                </button>
                
                <button className="action-btn" onClick={() => setActiveCategory('medicamentos')}>
                  <span className="action-icon"><PillIcon size={20} /></span>
                  <div>
                    <strong>Medicamentos</strong>
                    <small>Prescripciones actuales</small>
                  </div>
                </button>
              </div>
            </div>

            <div className="upcoming-appointments">
              <h3><CalendarIcon size={20} className="inline-icon" /> Próximas Citas</h3>
              
              {isLoading ? (
                <div className="loading-container">
                  <div className="loading-spinner"></div>
                  <p>Cargando citas...</p>
                </div>
              ) : appointments && appointments.length > 0 ? (
                <div className="appointments-preview">
                  {appointments
                    .filter(apt => apt.status === 'SCHEDULED' && new Date(apt.appointmentDate) > new Date())
                    .slice(0, 3)
                    .map((appointment, index) => {

                      const { isCancellableStatus, isWithin24Hours, title } = getAppointmentCancellability(appointment);

                      return (
                      <div key={appointment.id || index} className="appointment-preview-card">
                        <div className="appointment-date">
                          <strong>{appointment.appointmentDate ? new Date(appointment.appointmentDate).getDate() : '--'}</strong>
                          <small>{appointment.appointmentDate ? new Date(appointment.appointmentDate).toLocaleDateString('es-ES', { month: 'short' }) : '--'}</small>
                        </div>
                        <div className="appointment-info">
                          <strong>{doctorData[appointment.doctorId]?.fullname || 'Médico no especificado'}</strong>
                          <p>{doctorData[appointment.doctorId]?.specialty?.name || appointment.reason || 'Consulta general'}</p>
                          <small>Hora: {appointment.appointmentDate ? new Date(appointment.appointmentDate).toLocaleTimeString('es-ES', { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          }) : 'Por confirmar'}</small>
                        </div>
                        <div className="appointment-actions">
                          
                          <button className="btn-sm btn-outline">Ver detalles</button>
                            <button 
                                className="btn-sm btn-danger"
                                onClick={() => {
                                  setAppointmentToCancel(appointment.id); 
                                  setIsModalOpen(true); 
                                }}
                                disabled={isLoading || isWithin24Hours}
                                title={title}
                              >
                                Cancelar Cita
                            </button>
                            {isCancellableStatus && ( // Solo puedes reagendar si también puedes cancelar
                              <button
                                className="btn-sm btn-primary" // Asume .btn-primary
                                onClick={() => {
                                  setAppointmentToReschedule(appointment);
                                  setIsRescheduleModalOpen(true);
                                }}
                                disabled={isLoading || isWithin24Hours}
                                title={isWithin24Hours ? "No puedes reagendar con menos de 24h" : "Reagendar cita"}
                              >
                                Reagendar
                              </button>
                            )}
                            {appointment.scheduleId && (
                              <>
                                <button
                                  className="btn-sm btn-success"
                                  onClick={() => handleCheckIn(appointment)}
                                  disabled={isCheckingIn}
                                  title="Hacer check-in en la sala de espera"
                                >
                                  {isCheckingIn ? 'Procesando...' : '✓ Check-in'}
                                </button>
                                
                                <button
                                  className="btn-sm btn-info"
                                  onClick={() => fetchQueuePosition(appointment.scheduleId)}
                                  disabled={isCheckingIn}
                                  title="Ver tu posición en la cola"
                                >
                                  Ver Cola
                                </button>
                              </>
                            )}
                        </div>
                      </div>
                    ); 
                  })}
                </div>
              ) : (
                <div className="no-appointments">
                  <CalendarIcon size={48} />
                  <p>No tienes citas programadas</p>
                  <button 
                    className="btn-primary"
                    onClick={() => setActiveCategory('solicitar-cita')}
                  >
                    <PlusIcon size={16} /> Solicitar Cita
                  </button>
                </div>
              )}
            </div>

            {medicalHistory && (
              <div className="recent-activity">
                <h3><ClipboardIcon size={20} className="inline-icon" /> Información Médica</h3>
                <div className="medical-summary-card">
                  {medicalHistory.allergies && (
                    <div className="medical-item">
                      <strong>Alergias:</strong>
                      <p>{medicalHistory.allergies}</p>
                    </div>
                  )}
                  {medicalHistory.chronicDiseases && (
                    <div className="medical-item">
                      <strong>Enfermedades Crónicas:</strong>
                      <p>{medicalHistory.chronicDiseases}</p>
                    </div>
                  )}
                  {medicalHistory.currentMedications && (
                    <div className="medical-item">
                      <strong>Medicamentos Actuales:</strong>
                      <p>{medicalHistory.currentMedications}</p>
                    </div>
                  )}
                  <div className="medical-actions">
                    <button 
                      className="btn-secondary"
                      onClick={() => setActiveCategory('historia-medica')}
                    >
                      Ver historia completa
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );

      case 'solicitar-cita':
        return (
          <div className="paciente-content">
            <SolicitarCita />
          </div>
        );

      case 'historial-citas':
        return (
          <div className="paciente-content">
            <div className="paciente-header">
              <div>
                <h1>Historial de Citas</h1>
                <p>Revisa tu historial completo de citas médicas</p>
              </div>
              <button 
                className="btn-secondary"
                onClick={handleRefreshData}
                disabled={isLoading}
              >
                {isLoading ? 'Cargando...' : 'Actualizar'}
              </button>
            </div>
            
            {error && (
              <div className="error-message">
                {error}
              </div>
            )}
            
            {isLoading ? (
              <div className="loading-container">
                <div className="loading-spinner"></div>
                <p>Cargando historial de citas...</p>
              </div>
            ) : (
              <div className="content-card">
                <div className="appointments-section">
                  <div className="section-header">
                    <h3><CalendarIcon size={20} className="inline-icon" /> Historial de Citas</h3>
                    <div className="appointments-stats">
                      <span className="total-appointments">{sortedAppointments.length} cita{sortedAppointments.length !== 1 ? 's' : ''} total{sortedAppointments.length !== 1 ? 'es' : ''}</span>
                      {totalPages > 1 && (
                        <span className="page-info">Página {currentPage} de {totalPages}</span>
                      )}
                    </div>
                  </div>
                  
                  {sortedAppointments.length > 0 ? (
                    <>
                      <div className="appointments-grid">
                        {currentAppointments.map((appointment, index) => { 

                          const { isCancellableStatus, isWithin24Hours, title } = getAppointmentCancellability(appointment);

                          return (
                          <div key={appointment.id || index} className="appointment-card enhanced">
                            <div className="appointment-header">
                              <div className="appointment-date-section">
                                <div className="date-badge">
                                  <span className="day">
                                    {appointment.appointmentDate ? new Date(appointment.appointmentDate).getDate() : '--'}
                                  </span>
                                  <span className="month">
                                    {appointment.appointmentDate ? new Date(appointment.appointmentDate).toLocaleDateString('es-ES', { month: 'short' }) : '--'}
                                  </span>
                                  <span className="year">
                                    {appointment.appointmentDate ? new Date(appointment.appointmentDate).getFullYear() : '--'}
                                  </span>
                                </div>
                                <div className="time-info">
                                  <span className="time">
                                    {appointment.appointmentDate ? new Date(appointment.appointmentDate).toLocaleTimeString('es-ES', {
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    }) : 'Hora no especificada'}
                                  </span>
                                </div>
                              </div>
                              <span className={`appointment-status ${appointment.status?.toLowerCase() || 'scheduled'}`}>
                                {appointment.status === 'SCHEDULED' ? 'Programada' : 
                                 appointment.status === 'COMPLETED' ? 'Completada' : 
                                 appointment.status === 'CANCELLED' ? 'Cancelada' : 
                                 appointment.status === 'PENDING' ? 'Pendiente' : 'Programada'}
                              </span>
                            </div>
                            <div className="appointment-content">
                              <div className="doctor-info">
                                <h4 className="doctor-name">
                                  <StethoscopeIcon size={16} className="doctor-icon" />
                                  {doctorData[appointment.doctorId]?.fullname || 'Médico no especificado'}
                                </h4>
                                <div className="specialty-department">
                                  <span className="specialty">{doctorData[appointment.doctorId]?.specialty?.name || 'Especialidad no especificada'}</span>
                                  <span className="department">{doctorData[appointment.doctorId]?.department?.name}</span>
                                </div>
                              </div>
                              <div className="appointment-details">
                                <div className="detail-row">
                                  <strong>Motivo:</strong>
                                  <span>{appointment.reason || 'No especificado'}</span>
                                </div>
                                {appointment.notes && appointment.notes !== 'nothing' && (
                                  <div className="detail-row">
                                    <strong>Notas:</strong>
                                    <span>{appointment.notes}</span>
                                  </div>
                                )}
                                <div className="detail-row">
                                  <strong>Creada:</strong>
                                  <span>{appointment.createdAt ? new Date(appointment.createdAt).toLocaleDateString('es-ES') : 'No disponible'}</span>
                                </div>
                              </div>
                            </div>
                            <div className="appointment-actions">
                              <button className="btn-secondary enhanced">
                                <EyeIcon size={16} /> Ver Detalles
                              </button>
                              <button 
                                  className="btn-sm btn-danger"
                                  onClick={() => {
                                    setAppointmentToCancel(appointment.id); 
                                    setIsModalOpen(true); 
                                  }}
                                  disabled={isLoading || isWithin24Hours}
                                  title={title}
                                >
                                  Cancelar Cita
                              </button>

                              {isCancellableStatus && ( // Solo puedes reagendar si también puedes cancelar
                                <button
                                  className="btn-sm btn-primary" // Asume .btn-primary
                                  onClick={() => {
                                    setAppointmentToReschedule(appointment);
                                    setIsRescheduleModalOpen(true);
                                  }}
                                  disabled={isLoading || isWithin24Hours}
                                  title={isWithin24Hours ? "No puedes reagendar con menos de 24h" : "Reagendar cita"}
                                >
                                  Reagendar
                                </button>
                              )}

                              {appointment.scheduleId && appointment.status === 'SCHEDULED' && (
                                <>
                                  <button
                                    className="btn-sm btn-success"
                                    onClick={() => handleCheckIn(appointment)}
                                    disabled={isCheckingIn}
                                    title="Hacer check-in en la sala de espera"
                                  >
                                    {isCheckingIn ? 'Procesando...' : 'Check-in'}
                                  </button>
                                  <button
                                    className="btn-sm btn-info"
                                    onClick={() => fetchQueuePosition(appointment.scheduleId)}
                                    disabled={isCheckingIn}
                                    title="Ver tu posición en la cola"
                                  >
                                    Ver Cola
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                      </div>
                      
                      {totalPages > 1 && (
                        <div className="pagination-container">
                          <div className="pagination">
                            <button 
                              className={`pagination-btn ${currentPage === 1 ? 'disabled' : ''}`}
                              onClick={() => handlePageChange(currentPage - 1)}
                              disabled={currentPage === 1}
                            >
                              ← Anterior
                            </button>
                            
                            <div className="page-numbers">
                              {[...Array(totalPages)].map((_, index) => (
                                <button
                                  key={index + 1}
                                  className={`page-number ${currentPage === index + 1 ? 'active' : ''}`}
                                  onClick={() => handlePageChange(index + 1)}
                                >
                                  {index + 1}
                                </button>
                              ))}
                            </div>
                            
                            <button 
                              className={`pagination-btn ${currentPage === totalPages ? 'disabled' : ''}`}
                              onClick={() => handlePageChange(currentPage + 1)}
                              disabled={currentPage === totalPages}
                            >
                              Siguiente →
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="no-appointments enhanced">
                      <div className="no-appointments-icon">
                        <CalendarIcon size={64} />
                      </div>
                      <h3>No hay citas registradas</h3>
                      <p>Aún no tienes citas en tu historial médico.</p>
                      <button 
                        className="btn-primary enhanced"
                        onClick={() => setActiveCategory('solicitar-cita')}
                      >
                        <PlusIcon size={16} /> Solicitar Primera Cita
                      </button>
                    </div>
                  )}
                </div>
                
                {medicalHistory && (
                  <div className="medical-summary">
                    <h3><ClipboardIcon size={20} className="inline-icon" /> Resumen Médico</h3>
                    <div className="medical-info">
                      <p><strong>Paciente:</strong> {patientData?.fullName || 'No disponible'}</p>
                      {medicalHistory.allergies && (
                        <p><strong>Alergias:</strong> {medicalHistory.allergies}</p>
                      )}
                      {medicalHistory.chronicDiseases && (
                        <p><strong>Enfermedades Crónicas:</strong> {medicalHistory.chronicDiseases}</p>
                      )}
                      {medicalHistory.currentMedications && (
                        <p><strong>Medicamentos Actuales:</strong> {medicalHistory.currentMedications}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        );

      case 'historia-medica':
        return (
          <div className="paciente-content">
            <div className="paciente-header">
              <h1>Historia Médica</h1>
              <p>Visualiza tu historial médico y expedientes</p>
            </div>

            <div className="content-card">
              <HistoriaMedica 
                patientHistoryId={medicalHistory?.id} 
                patientId={patientData?.id} 
                existingAppointments={appointments}
                completePatientProfile={completePatientProfile}
              />
            </div>
          </div>
        );

      case 'pagos':
        return (
          <div className="paciente-content">
            <div className="paciente-header">
              <h1>Gestión de Pagos</h1>
              <p>Administra tus pagos y facturas médicas</p>
            </div>
            
            <div className="content-card">
              <div className="placeholder-content">
                <div className="placeholder-icon"><CreditCardIcon size={48} /></div>
                <h3>Sistema de Pagos</h3>
                <p>Visualiza tus facturas pendientes, historial de pagos y métodos de pago disponibles.</p>
              </div>
            </div>
          </div>
        );

      case 'resultados':
        return (
          <div className="paciente-content">
            <div className="paciente-header">
              <h1>Mis Resultados</h1>
              <p>Consulta los resultados de tus exámenes médicos</p>
            </div>
            
            <div className="content-card">
              <div className="placeholder-content">
                <div className="placeholder-icon"><LabIcon size={48} /></div>
                <h3>Resultados de Laboratorio</h3>
                <p>Accede a todos tus resultados de exámenes, análisis clínicos y estudios médicos.</p>
              </div>
            </div>
          </div>
        );

      case 'chat-online':
        return (
          <div className="paciente-content">
            <div className="paciente-header">
              <h1>Chat Online</h1>
              <p>Comunícate en tiempo real con el equipo médico</p>
            </div>
            
            <div className="content-card">
              <div className="placeholder-content">
                <div className="placeholder-icon"><MobileIcon size={48} /></div>
                <h3>Consulta Virtual</h3>
                <p>Chatea con enfermeras y médicos para resolver dudas rápidas y obtener orientación.</p>
              </div>
            </div>
          </div>
        );

      case 'telecitas':
        return (
          <div className="paciente-content">
            <div className="paciente-header">
              <h1>Telecitas</h1>
              <p>Consultas médicas virtuales desde casa</p>
            </div>
            
            <div className="content-card">
              <div className="placeholder-content">
                <div className="placeholder-icon"><MobileIcon size={48} /></div>
                <h3>Consultas Virtuales</h3>
                <p>Programa y participa en citas médicas por videollamada con tu doctor de cabecera.</p>
              </div>
            </div>
          </div>
        );

      case 'medicamentos':
        return (
          <div className="paciente-content">
            <div className="paciente-header">
              <h1>Mis Medicamentos</h1>
              <p>Gestiona tus medicamentos y tratamientos</p>
            </div>
            
            <div className="content-card">
              <div className="placeholder-content">
                <div className="placeholder-icon"><PillIcon size={48} /></div>
                <h3>Control de Medicamentos</h3>
                <p>Revisa tus prescripciones activas, horarios de toma y renovaciones pendientes.</p>
              </div>
            </div>
          </div>
        );

      case 'especialidades-medicas':
        return (
          <div className="paciente-content">
            <div className="paciente-header">
              <h1>Especialidades Médicas</h1>
              <p>Explora las especialidades médicas disponibles</p>
            </div>
            
            <div className="content-card">
              <div className="placeholder-content">
                <div className="placeholder-icon"><StethoscopeIcon size={48} /></div>
                <h3>Directorio de Especialistas</h3>
                <p>Conoce las especialidades médicas disponibles y agenda citas con especialistas.</p>
              </div>
            </div>
          </div>
        );

      case 'perfil':
        return <MiPerfil completePatientProfile={completePatientProfile} />;

      default:
        return (
          <div className="paciente-content">
            <div className="paciente-header">
              <h1>{pacienteCategories.find(cat => cat.id === activeCategory)?.name || 'Sección'}</h1>
              <p>Contenido en desarrollo...</p>
            </div>
            
            <div className="content-card">
              <div className="placeholder-content">
                <div className="placeholder-icon"><HospitalIcon size={48} /></div>
                <h3>Sección en Desarrollo</h3>
                <p>Esta funcionalidad estará disponible próximamente para mejorar tu experiencia como paciente.</p>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="paciente-panel">
      <Sidebar
        userRole="paciente"
        categories={pacienteCategories}
        selectedCategory={activeCategory}
        onCategorySelect={handleCategorySelect}
        onLogout={handleLogout}
        onSidebarCollapse={setIsSidebarCollapsed}
      />
      <ConfirmationModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setAppointmentToCancel(null);
        }}
        onConfirm={() => {
          handleCancelAppointment(appointmentToCancel);
          setIsModalOpen(false);
          setAppointmentToCancel(null);
        }}
        title="¿Estás seguro?"
        message="Una vez cancelada, esta acción no se puede revertir."
      />

      <SuccessModal
        isOpen={isSuccessModalOpen}
        message={modalMessage}
        onClose={() => setIsSuccessModalOpen(false)}
      />

      <ErrorModal
        isOpen={isErrorModalOpen}
        message={modalMessage}
        onClose={() => setIsErrorModalOpen(false)}
      />

      <RescheduleModal
        isOpen={isRescheduleModalOpen}
        onClose={() => setIsRescheduleModalOpen(false)}
        appointment={appointmentToReschedule}
        doctorData={doctorData} 
        getAuthToken={getAuthToken} 
        onRescheduleSuccess={() => {
          // Esta función se llama cuando la reprogramación tiene éxito
          handleRefreshData(); // Refresca todos los datos
        }}
      />

      <QueueModal
        isOpen={isQueueModalOpen}
        onClose={() => {
          setIsQueueModalOpen(false);
          setQueueInfo(null);
        }}
        queueInfo={queueInfo}
      />
      
      <div className={`paciente-main-content ${isSidebarCollapsed ? 'collapsed' : ''}`}>
        {renderContent()}
      </div>
    </div>
  );
};

export default PacientePanel;