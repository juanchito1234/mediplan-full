import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import Sidebar from '../Sidebar/Sidebar';
// Componente unificado de perfil
import MiPerfil from '../ui/MiPerfil/MiPerfil';
import CrearCitaMedica from './CrearCitaMedica/CrearCitaMedica';
import HistorialesClinico from './HistorialesClinico/HistorialesClinico';
import BusquedaAvanzadaPacientes from './BusquedaAvanzadaPacientes/BusquedaAvanzadaPacientes';
import BusquedaAvanzadaCitas from './BusquedaAvanzadaCitas/BusquedaAvanzadaCitas';
import UpdateStatusModal from './ActualizarEstadoCita/ActualizarEstadoCita';
import { Button, Input } from '../ui';
import Icons from '../ui/Icons';
import './MedicoPanel.css';

const MedicoPanel = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Estados para actualizacion de estados de citas 
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [appointmentToUpdate, setAppointmentToUpdate] = useState(null);

  // Estados para las citas médicas
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [schedules, setSchedules] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Estados para la paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [appointmentsPerPage] = useState(3);

  // Estado para cita seleccionada (para pasar al componente de diagnóstico)
  const [selectedAppointment, setSelectedAppointment] = useState(null);

  // Estados para la cola de pacientes
  const [queueData, setQueueData] = useState(null);
  const [queueSchedules, setQueueSchedules] = useState([]);
  const [isLoadingQueue, setIsLoadingQueue] = useState(false);
  const [queueError, setQueueError] = useState('');
  const [selectedQueueDate, setSelectedQueueDate] = useState(new Date().toISOString().split('T')[0]);

  // Estado para notificaciones toast
  const [toast, setToast] = useState({
    show: false,
    message: '',
    type: 'success' // success, error, info, warning
  });

  // Estado para modal de confirmación
  const [confirmModal, setConfirmModal] = useState({
    show: false,
    title: '',
    message: '',
    onConfirm: null,
    confirmText: 'Confirmar',
    cancelText: 'Cancelar',
    type: 'warning' // warning, danger, info
  });

  // Categorías específicas para el rol de Médico
  const medicoCategories = [
    { id: 'dashboard', name: 'Dashboard Médico', icon: <Icons.DashboardIcon size={18} /> },
    { id: 'busqueda-avanzada', name: 'Búsqueda Avanzada', icon: <Icons.SearchIcon size={18} /> },
    {id: 'busqueda-avanzada-citas', name: 'Búsqueda Avanzada Citas', icon: <Icons.SearchIcon size={18} /> },
    { id: 'citas', name: 'Consultas médicas', icon: <Icons.CalendarIcon size={18} /> },
    { id: 'cola-pacientes', name: 'Cola de Pacientes', icon: <Icons.HospitalIcon size={18} /> },
    { id: 'historiales', name: 'Historiales Clínicos', icon: <Icons.ClipboardIcon size={18} /> },
    { id: 'recetas', name: 'Recetas y Medicamentos', icon: <Icons.PillIcon size={18} /> },
    { id: 'examenes', name: 'Órdenes de Exámenes', icon: <Icons.LabIcon size={18} /> },
    { id: 'diagnosticos', name: 'Diagnósticos', icon: <Icons.FilterIcon size={18} /> },
    { id: 'seguimientos', name: 'Seguimiento Pacientes', icon: <Icons.ChartIcon size={18} /> },
    { id: 'calendario', name: 'Mi Calendario', icon: <Icons.CalendarIcon size={18} /> },
    { id: 'perfil', name: 'Mi Perfil', icon: <Icons.ProfileIcon size={18} /> }
  ];

  const handleCategorySelect = (categoryId) => {
    setSelectedCategory(categoryId);
  };

  const handleLogout = () => {
    logout();
  };

  const handleToggleCollapse = (collapsed) => {
    setIsSidebarCollapsed(collapsed);
  };

  // Función para mostrar notificaciones toast
  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast({ show: false, message: '', type: 'success' });
    }, 4000); // Se oculta después de 4 segundos
  };

  // Función para mostrar modal de confirmación
  const showConfirmModal = (title, message, onConfirm, options = {}) => {
    setConfirmModal({
      show: true,
      title,
      message,
      onConfirm,
      confirmText: options.confirmText || 'Confirmar',
      cancelText: options.cancelText || 'Cancelar',
      type: options.type || 'warning'
    });
  };

  const handleConfirmAction = () => {
    if (confirmModal.onConfirm) {
      confirmModal.onConfirm();
    }
    setConfirmModal({ ...confirmModal, show: false });
  };

  const handleCancelAction = () => {
    setConfirmModal({ ...confirmModal, show: false });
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

  // Función para obtener las programaciones del médico (horarios ocupados)
  const fetchDoctorSchedules = async (doctorId, date) => {
    if (!doctorId || !date) return [];
    
    setIsLoading(true);
    setError('');
    
    try {
      const token = getAuthToken();
      const formattedDate = new Date(date).toISOString().split('T')[0];
      const response = await fetch(
        `http://localhost:3000/api/v1/schedules/doctor/${doctorId}?estado=ocupados&date=${formattedDate}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.ok) {
        const schedulesData = await response.json();
        console.log('Doctor Schedules:', schedulesData);
        setSchedules(schedulesData);
        return schedulesData;
      } else if (response.status === 404) {
        // 404 significa que no hay turnos/citas para esta fecha
        console.log('No schedules found for date:', formattedDate);
        setSchedules([]);
        return [];
      } else {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }
    } catch (err) {
      console.error('Error fetching doctor schedules:', err);
      // Si es un error 404, no mostramos mensaje de error
      if (err.message && !err.message.includes('404')) {
        setError('Error al cargar las programaciones: ' + err.message);
      }
      return [];
    }
  };

  // Función para obtener los detalles de una cita por ID
  const fetchAppointmentById = async (appointmentId) => {
    if (!appointmentId) return null;
    
    try {
      const token = getAuthToken();
      const response = await fetch(
        `http://localhost:3000/api/v1/diagnostics/appointments/${appointmentId}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.ok) {
        const appointmentData = await response.json();
        console.log('Appointment Details:', appointmentData);
        return appointmentData;
      } else {
        console.error(`Error fetching appointment ${appointmentId}:`, response.status);
        return null;
      }
    } catch (error) {
      console.error('Error fetching appointment details:', error);
      return null;
    }
  };

  // Función para cargar las citas del día seleccionado
  const loadDoctorAppointments = async (date = selectedDate) => {
    const doctorId = getUserIdFromToken();
    if (!doctorId) {
      setError('No se pudo obtener el ID del médico');
      return;
    }

    try {
      // 1. Obtener las programaciones ocupadas del médico
      const doctorSchedules = await fetchDoctorSchedules(doctorId, date);
      
      // 2. Para cada programación con appointmentId, obtener los detalles de la cita
      const appointmentPromises = doctorSchedules
        .filter(schedule => schedule.appointmentId)
        .map(schedule => 
          fetchAppointmentById(schedule.appointmentId).then(appointment => ({
            schedule,
            appointment
          }))
        );
      
      const appointmentResults = await Promise.all(appointmentPromises);
      
      // 3. Filtrar resultados exitosos y combinar datos
      const completeAppointments = appointmentResults
        .filter(result => result.appointment)
        .map(result => ({
          ...result.appointment,
          scheduleInfo: result.schedule
        }));
      
      console.log('Complete Appointments for', date, ':', completeAppointments);
      setAppointments(completeAppointments);
      
    } catch (error) {
      console.error('Error loading doctor appointments:', error);
      setError('Error al cargar las citas del médico');
    } finally {
      setIsLoading(false);
    }
  };

  // Efecto para cargar citas cuando se selecciona la categoría "citas"
  useEffect(() => {
    if (selectedCategory === 'citas') {
      loadDoctorAppointments(selectedDate);
    } else if (selectedCategory === 'cola-pacientes') {
      loadDoctorQueue(selectedQueueDate);
    }
  }, [selectedCategory, selectedDate, selectedQueueDate]);

  // Función para manejar el cambio de fecha
  const handleDateChange = (newDate) => {
    setSelectedDate(newDate);
    setCurrentPage(1); // Reset pagination when changing date
    if (selectedCategory === 'citas') {
      loadDoctorAppointments(newDate);
    }
  };

  // Funciones de paginación
  const indexOfLastAppointment = currentPage * appointmentsPerPage;
  const indexOfFirstAppointment = indexOfLastAppointment - appointmentsPerPage;
  const currentAppointments = appointments.slice(indexOfFirstAppointment, indexOfLastAppointment);
  const totalPages = Math.ceil(appointments.length / appointmentsPerPage);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  // Función para iniciar consulta médica
  const handleIniciarConsulta = (appointment) => {
    setSelectedAppointment(appointment);
    showToast('Abriendo consulta médica...', 'info');
    setTimeout(() => {
      setSelectedCategory('crear-diagnostico');
    }, 500);
  };

  // Función para obtener la cola de pacientes del médico
  const fetchDoctorQueue = async (doctorId, date) => {
    if (!doctorId || !date) return null;
    
    setIsLoadingQueue(true);
    setQueueError('');
    
    try {
      const token = getAuthToken();
      const formattedDate = date; // Ya viene en formato YYYY-MM-DD
      
      const response = await fetch(
        `http://localhost:3000/api/v1/schedules/queues/doctor/${doctorId}/current?date=${formattedDate}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.ok) {
        const queueData = await response.json();
        console.log('Doctor Queue Data:', queueData);
        setQueueData(queueData);
        setQueueSchedules(queueData.schedules || []);
        return queueData;
      } else if (response.status === 404) {
        // 404 significa que no hay cola para esta fecha
        console.log('No queue found for date:', formattedDate);
        setQueueData(null);
        setQueueSchedules([]);
        setQueueError('No hay cola de pacientes para esta fecha');
        return null;
      } else {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }
    } catch (err) {
      console.error('Error fetching doctor queue:', err);
      setQueueError('Error al cargar la cola de pacientes: ' + err.message);
      setQueueData(null);
      setQueueSchedules([]);
      return null;
    } finally {
      setIsLoadingQueue(false);
    }
  };

    const handleRefreshData = () => {
    // Vuelve a cargar ambas listas con las fechas seleccionadas
    loadDoctorAppointments(selectedDate);
    fetchDoctorQueue(selectedQueueDate)
  };

  // Función para cargar la cola del día seleccionado
  const loadDoctorQueue = async (date = selectedQueueDate) => {
    const doctorId = getUserIdFromToken();
    if (!doctorId) {
      setQueueError('No se pudo obtener el ID del médico');
      return;
    }

    await fetchDoctorQueue(doctorId, date);
  };

  // Función para manejar el cambio de fecha en la cola
  const handleQueueDateChange = (newDate) => {
    setSelectedQueueDate(newDate);
    if (selectedCategory === 'cola-pacientes') {
      loadDoctorQueue(newDate);
    }
  };

  // Función para llamar al próximo paciente
  const handleCallNextPatient = async () => {
    const doctorId = getUserIdFromToken();
    if (!doctorId) {
      showToast('No se pudo obtener el ID del médico', 'error');
      return;
    }

    setIsLoadingQueue(true);
    setQueueError('');

    try {
      const token = getAuthToken();
      const response = await fetch('http://localhost:3000/api/v1/schedules/queues/call-next', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          doctorId: doctorId,
          date: selectedQueueDate
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Paciente llamado:', result);
        showToast(`${result.msg}`, 'success');
        
        // Recargar la cola después de llamar al paciente
        await loadDoctorQueue(selectedQueueDate);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.msg || errorData.message || 'Error al llamar al próximo paciente');
      }
    } catch (error) {
      console.error('Error al llamar al próximo paciente:', error);
      setQueueError(error.message);
      showToast(`Error: ${error.message}`, 'error');
    } finally {
      setIsLoadingQueue(false);
    }
  };

  // Función para marcar un turno como completado (con confirmación)
  const handleCompleteTicketWithConfirm = (scheduleId) => {
    showConfirmModal(
      '¿Completar consulta?',
      'Esta acción marcará el turno como completado. ¿Desea continuar?',
      () => handleCompleteTicket(scheduleId),
      {
        confirmText: 'Sí, completar',
        cancelText: 'Cancelar',
        type: 'info'
      }
    );
  };

  // Función para marcar un turno como completado
  const handleCompleteTicket = async (scheduleId) => {
    if (!scheduleId) {
      showToast('ID de turno no válido', 'error');
      return;
    }

    setIsLoadingQueue(true);
    setQueueError('');

    try {
      const token = getAuthToken();
      const response = await fetch(`http://localhost:3000/api/v1/schedules/queues/ticket/${scheduleId}/complete`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Turno completado:', result);
        showToast('Consulta completada exitosamente', 'success');
        
        // Recargar la cola después de completar el turno
        await loadDoctorQueue(selectedQueueDate);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.msg || errorData.message || 'Error al completar el turno');
      }
    } catch (error) {
      console.error('Error al completar el turno:', error);
      setQueueError(error.message);
      showToast(`Error: ${error.message}`, 'error');
    } finally {
      setIsLoadingQueue(false);
    }
  };

  // Función para atender un paciente (iniciar consulta)
  const handleAttendPatient = async (schedule) => {
    if (!schedule || !schedule.id) {
      showToast('Información del turno no válida', 'error');
      return;
    }

    // Si tiene appointmentId, buscar la cita y navegar a crear diagnóstico
    if (schedule.appointmentId) {
      setIsLoadingQueue(true);
      try {
        const appointment = await fetchAppointmentById(schedule.appointmentId);
        if (appointment) {
          // Guardar la cita seleccionada
          setSelectedAppointment({
            ...appointment,
            scheduleInfo: schedule
          });
          
          showToast('Redirigiendo a la consulta médica...', 'info');
          
          // Navegar a la vista de crear diagnóstico después de un breve delay
          setTimeout(() => {
            setSelectedCategory('crear-diagnostico');
          }, 1000);
        } else {
          showToast('No se pudo cargar la información de la cita', 'error');
        }
      } catch (error) {
        console.error('Error al cargar cita:', error);
        showToast(`Error: ${error.message}`, 'error');
      } finally {
        setIsLoadingQueue(false);
      }
    } else {
      showToast('Este turno no tiene una cita asociada', 'warning');
    }
  };

  // Función para vaciar la cola (funcionalidad futura)
  const handleClearQueue = () => {
    console.log('Vaciar cola - Funcionalidad pendiente');
    alert('Esta funcionalidad estará disponible próximamente');
  };

  const handleCompleteAppointment = async (id) => {
    try {
      await updateAppointmentStatus(id, 'COMPLETED');
      showToast('Cita marcada como completada', 'success');
      // Recargar citas después de actualizar
      await loadDoctorAppointments(selectedDate);
    } catch (error) {
      console.error('Error al completar la cita:', error);
      showToast(`Error: ${error.message}`, 'error');
    }
  };

  const handleNoShow = async (id) => {
    try {
      await updateAppointmentStatus(id, 'NO_SHOW');
      showToast('Paciente marcado como no asistió', 'warning');
      // Recargar citas después de actualizar
      await loadDoctorAppointments(selectedDate);
    } catch (error) {
      console.error('Error al marcar como no asistió:', error);
      showToast(`Error: ${error.message}`, 'error');
    }
  };
    // El handle para el botón "Completada"
  const handleMarkCompleted = (appointment) => {
    setConfirmModal({
      show: true,
      title: 'Confirmar Cita Completada',
      message: `¿Estás seguro de marcar esta cita como 'COMPLETED'? Esta acción no se puede revertir.`,
      confirmText: 'Sí, Completada',
      cancelText: 'Cancelar',
      type: 'success', 
      onConfirm: () => {
        updateAppointmentStatus(appointment.id, 'COMPLETED');
        setConfirmModal(prev => ({ ...prev, show: false }));
      }
    });
  };

  // El handle para el botón "No Asistió"
  const handleMarkNoShow = (appointment) => {
    setConfirmModal({
      show: true,
      title: 'Confirmar Ausencia',
      message: `¿Estás seguro de marcar esta cita como 'NO_SHOW'?`,
      confirmText: 'Sí, Marcar Ausente',
      cancelText: 'Cancelar',
      type: 'danger', 
      onConfirm: () => {
        updateAppointmentStatus(appointment.id, 'NO_SHOW');
        setConfirmModal(prev => ({ ...prev, show: false }));
      }
    });
  };

  // Funcion para actualizar el estado de la cita
  const updateAppointmentStatus = async (appointmentId, newStatus) => {
    setIsLoading(true); // Usa tu estado de carga global
    setError('');

    try {
      const token = getAuthToken(); // Asumo que getAuthToken existe aquí
      const response = await fetch(`http://localhost:3000/api/v1/diagnostics/appointments/${appointmentId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.msg || 'Error al actualizar el estado');
      }
      
      setToast({
        show: true,
        message: `Cita marcada como: ${newStatus}`,
        type: 'success'
      });
      
      handleRefreshData(); 

    } catch (error) {
      console.error(`Error updating status to ${newStatus}:`, error);
      setToast({
        show: true,
        message: error.message,
        type: 'error'
      });
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const renderContent = () => {
    switch (selectedCategory) {
      case 'dashboard':
        return (
          <div className="medico-content">
            <div className="medico-header">
              <h1>Dashboard Médico</h1>
              <p>Gestiona tus consultas y pacientes de forma eficiente</p>
            </div>

            {/* Estadísticas Rápidas */}
            <div className="dashboard-stats">
              <div className="stat-card">
                <div className="stat-icon blue">
                  <Icons.CalendarIcon size={24} />
                </div>
                <div className="stat-info">
                  <span className="stat-value">12</span>
                  <span className="stat-label">Citas Hoy</span>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon primary">
                  <Icons.PatientsIcon size={24} />
                </div>
                <div className="stat-info">
                  <span className="stat-value">8</span>
                  <span className="stat-label">En Cola</span>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon success">
                  <Icons.CheckIcon size={24} />
                </div>
                <div className="stat-info">
                  <span className="stat-value">24</span>
                  <span className="stat-label">Atendidos</span>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon info">
                  <Icons.ClipboardIcon size={24} />
                </div>
                <div className="stat-info">
                  <span className="stat-value">156</span>
                  <span className="stat-label">Historiales</span>
                </div>
              </div>
            </div>

            {/* Accesos Rápidos */}
            <div className="dashboard-section">
              <h2><Icons.DashboardIcon size={20} /> Accesos Rápidos</h2>
              <div className="quick-access-grid">
                <button className="quick-access-card" onClick={() => setSelectedCategory('busqueda-avanzada')}>
                  <div className="qa-icon">
                    <Icons.SearchIcon size={28} />
                  </div>
                  <div className="qa-content">
                    <h3>Búsqueda Avanzada Pacientes</h3>
                    <p>Buscar pacientes en el sistema</p>
                  </div>
                  <Icons.ChevronRightIcon size={18} />
                </button>
                  <button className="quick-access-card" onClick={() => setSelectedCategory('busqueda-avanzada-citas')}>
                  <div className="qa-icon">
                    <Icons.SearchIcon size={28} />
                  </div>
                  <div className="qa-content">
                    <h3>Búsqueda Avanzada Citas</h3>
                    <p>Buscar citas en el sistema</p>
                  </div>
                  <Icons.ChevronRightIcon size={18} />
                </button>

                <button className="quick-access-card" onClick={() => setSelectedCategory('citas')}>
                  <div className="qa-icon">
                    <Icons.CalendarIcon size={28} />
                  </div>
                  <div className="qa-content">
                    <h3>Consultas Médicas</h3>
                    <p>Ver y gestionar tus citas</p>
                  </div>
                  <Icons.ChevronRightIcon size={18} />
                </button>

                <button className="quick-access-card" onClick={() => setSelectedCategory('cola-pacientes')}>
                  <div className="qa-icon">
                    <Icons.HospitalIcon size={28} />
                  </div>
                  <div className="qa-content">
                    <h3>Cola de Pacientes</h3>
                    <p>Pacientes en espera</p>
                  </div>
                  <Icons.ChevronRightIcon size={18} />
                </button>

                <button className="quick-access-card" onClick={() => setSelectedCategory('historiales')}>
                  <div className="qa-icon">
                    <Icons.ClipboardIcon size={28} />
                  </div>
                  <div className="qa-content">
                    <h3>Historiales Clínicos</h3>
                    <p>Consultar historias médicas</p>
                  </div>
                  <Icons.ChevronRightIcon size={18} />
                </button>

                <button className="quick-access-card" onClick={() => setSelectedCategory('recetas')}>
                  <div className="qa-icon">
                    <Icons.PillIcon size={28} />
                  </div>
                  <div className="qa-content">
                    <h3>Recetas</h3>
                    <p>Gestionar medicamentos</p>
                  </div>
                  <Icons.ChevronRightIcon size={18} />
                </button>

                <button className="quick-access-card" onClick={() => setSelectedCategory('examenes')}>
                  <div className="qa-icon">
                    <Icons.LabIcon size={28} />
                  </div>
                  <div className="qa-content">
                    <h3>Órdenes de Exámenes</h3>
                    <p>Solicitar estudios médicos</p>
                  </div>
                  <Icons.ChevronRightIcon size={18} />
                </button>

                <button className="quick-access-card" onClick={() => setSelectedCategory('diagnosticos')}>
                  <div className="qa-icon">
                    <Icons.FilterIcon size={28} />
                  </div>
                  <div className="qa-content">
                    <h3>Diagnósticos</h3>
                    <p>Registrar diagnósticos</p>
                  </div>
                  <Icons.ChevronRightIcon size={18} />
                </button>

                <button className="quick-access-card" onClick={() => setSelectedCategory('calendario')}>
                  <div className="qa-icon">
                    <Icons.CalendarIcon size={28} />
                  </div>
                  <div className="qa-content">
                    <h3>Mi Calendario</h3>
                    <p>Ver tu agenda completa</p>
                  </div>
                  <Icons.ChevronRightIcon size={18} />
                </button>
              </div>
            </div>

            {/* Resumen de Actividad Reciente */}
            <div className="dashboard-section">
              <h2><Icons.ChartIcon size={20} /> Actividad Reciente</h2>
              <div className="activity-grid">
                <div className="activity-card">
                  <div className="activity-header">
                    <Icons.CalendarIcon size={18} />
                    <span>Próximas Citas</span>
                  </div>
                  <div className="activity-list">
                    <div className="activity-item">
                      <div className="activity-time">10:00 AM</div>
                      <div className="activity-details">
                        <strong>Juan Pérez</strong>
                        <small>Consulta General</small>
                      </div>
                    </div>
                    <div className="activity-item">
                      <div className="activity-time">11:30 AM</div>
                      <div className="activity-details">
                        <strong>María González</strong>
                        <small>Control de Rutina</small>
                      </div>
                    </div>
                    <div className="activity-item">
                      <div className="activity-time">02:00 PM</div>
                      <div className="activity-details">
                        <strong>Carlos Rodríguez</strong>
                        <small>Seguimiento</small>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="activity-card">
                  <div className="activity-header">
                    <Icons.ClipboardIcon size={18} />
                    <span>Acciones Pendientes</span>
                  </div>
                  <div className="pending-list">
                    <div className="pending-item">
                      <Icons.PillIcon size={16} />
                      <span>5 Recetas por firmar</span>
                    </div>
                    <div className="pending-item">
                      <Icons.LabIcon size={16} />
                      <span>3 Resultados de exámenes</span>
                    </div>
                    <div className="pending-item">
                      <Icons.ClipboardIcon size={16} />
                      <span>2 Historiales por completar</span>
                    </div>
                    <div className="pending-item">
                      <Icons.CalendarIcon size={16} />
                      <span>1 Cita por confirmar</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 'busqueda-avanzada':
        return <BusquedaAvanzadaPacientes />;

      case 'busqueda-avanzada-citas':
        return <BusquedaAvanzadaCitas />;

      case 'citas':
        return (
          <div className="medico-content">
            <div className="medico-header">
              <h1>Consultas Médicas</h1>
            </div>
            
            <div className="content-card">
              {/* Selector de Fecha */}
              <div className="date-selector">
                <div className="date-input-group">
                  <label htmlFor="appointment-date">Seleccionar Fecha:</label>
                  <input
                    type="date"
                    id="appointment-date"
                    value={selectedDate}
                    onChange={(e) => handleDateChange(e.target.value)}
                    className="date-input"
                  />
                  <button 
                    className="btn-secondary"
                    onClick={() => handleDateChange(new Date().toISOString().split('T')[0])}
                  >
                    Hoy
                  </button>
                  <button 
                    className="btn-secondary"
                    onClick={() => loadDoctorAppointments(selectedDate)}
                    disabled={isLoading}
                  >
                    {isLoading ? 'Cargando...' : 'Actualizar'}
                  </button>
                </div>
              </div>

              {/* Estado de carga y errores */}
              {isLoading && (
                <div className="loading-container">
                  <div className="loading-spinner"></div>
                  <p>Cargando citas...</p>
                </div>
              )}

              {error && (
                <div className="error-message">
                  <Icons.AlertIcon size={16} />
                  {error}
                </div>
              )}

              {/* Lista de Citas */}
              {!isLoading && !error && (
                <div className="appointments-section">
                  <div className="section-header">
                    <h3>
                      <Icons.CalendarIcon size={20} />
                      Citas para {new Date(selectedDate).toLocaleDateString('es-ES', { 
                        weekday: 'long', 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}
                    </h3>
                    <div className="appointments-count">
                      {appointments.length} cita{appointments.length !== 1 ? 's' : ''}
                      {totalPages > 1 && (
                        <span className="page-info"> • Página {currentPage} de {totalPages}</span>
                      )}
                    </div>
                  </div>

                  {appointments.length > 0 ? (
                    <>
                      <div className="appointments-grid">
                        {currentAppointments.map((appointment, index) => (
                        <div key={appointment.id || index} className="appointment-card-detailed">
                          <div className="appointment-card-header">
                            <div className="appointment-time-section">
                              <div className="time-badge">
                                <span className="start-time">
                                  {appointment.scheduleInfo?.startTime ? 
                                    new Date(appointment.scheduleInfo.startTime).toLocaleTimeString('es-ES', {
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    }) : 'Hora no disponible'}
                                </span>
                                <span className="time-separator">-</span>
                                <span className="end-time">
                                  {appointment.scheduleInfo?.endTime ? 
                                    new Date(appointment.scheduleInfo.endTime).toLocaleTimeString('es-ES', {
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    }) : 'Hora no disponible'}
                                </span>
                              </div>
                            </div>
                            <span className={`appointment-status-badge ${appointment.status?.toLowerCase()}`}>
                              {appointment.status === 'SCHEDULED' ? 'Programada' :
                               appointment.status === 'COMPLETED' ? 'Completada' :
                               appointment.status === 'CANCELLED' ? 'Cancelada' :
                               appointment.status || 'Sin estado'}
                            </span>
                          </div>
                          
                          <div className="appointment-card-content">
                            <div className="appointment-details">
                              <h4 className="appointment-reason">
                                <Icons.ClipboardIcon size={16} />
                                {appointment.reason || 'Consulta general'}
                              </h4>
                              
                              <div className="appointment-info-grid">
                                <div className="info-item">
                                  <strong>Paciente ID:</strong>
                                  <span>{appointment.patientId || 'No especificado'}</span>
                                </div>
                                <div className="info-item">
                                  <strong>Historial ID:</strong>
                                  <span>{appointment.patientHistoryId || 'No especificado'}</span>
                                </div>
                                <div className="info-item">
                                  <strong>Creada:</strong>
                                  <span>{appointment.createdAt ? new Date(appointment.createdAt).toLocaleDateString('es-ES') : 'No disponible'}</span>
                                </div>
                                {appointment.notes && appointment.notes !== 'nothing' && (
                                  <div className="info-item full-width">
                                    <strong>Notas:</strong>
                                    <span>{appointment.notes}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                          
                          <div className="appointment-actions">
                            <button className="btn-primary" title="Ver detalles del paciente">
                              <Icons.ProfileIcon size={16} /> Ver Paciente
                            </button>
                            <button className="btn-secondary" title="Ver historial médico">
                              <Icons.ClipboardIcon size={16} /> Historial
                            </button>
                            <button 
                              className="btn-secondary" 
                              title="Iniciar consulta médica"
                              onClick={() => handleIniciarConsulta(appointment)}
                            >
                              <Icons.StethoscopeIcon size={16} /> Iniciar consulta
                            </button>

                            {/* Solo muestra el botón si la cita está 'SCHEDULED' o 'IN_PROGRESS' */}
                              {(appointment.status === 'SCHEDULED' || appointment.status === 'IN_PROGRESS') && (
                                <button 
                                  className="btn-primary" // O el estilo que prefieras
                                  title="Actualizar estado de la cita"
                                  onClick={() => {
                                    // Abre el nuevo modal y guarda la cita seleccionada
                                    setAppointmentToUpdate(appointment);
                                    setIsStatusModalOpen(true);
                                  }}
                                  disabled={isLoading}
                                >
                                  <Icons.EditIcon size={16} /> 
                                  Actualizar Estado de la cita
                                </button>
                              )}
                          </div>
                        </div>
                      ))}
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
                    <div className="no-appointments">
                      <div className="no-appointments-icon">
                        <Icons.CalendarIcon size={64} />
                      </div>
                      <h3>No tienes citas asociadas para este día</h3>
                      <p>No hay citas médicas programadas para la fecha seleccionada.</p>
                      <button 
                        className="btn-primary"
                        onClick={() => setSelectedCategory('crear-cita')}
                      >
                        <Icons.StethoscopeIcon size={16} /> Crear Nueva Cita
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        );

      case 'cola-pacientes':
        return (
          <div className="medico-content">
            <div className="medico-header">
              <h1>Cola de Pacientes</h1>
              <div className="queue-header-actions">
                <button 
                  className="btn-primary"
                  onClick={handleCallNextPatient}
                  disabled={!queueData || queueSchedules.length === 0 || isLoadingQueue}
                  title="Llamar al próximo paciente en espera"
                >
                  <Icons.StethoscopeIcon size={16} />
                  {isLoadingQueue ? 'Procesando...' : 'Llamar Próximo Paciente'}
                </button>
                <button 
                  className="btn-secondary"
                  onClick={() => loadDoctorQueue(selectedQueueDate)}
                  disabled={isLoadingQueue}
                  title="Actualizar cola de pacientes"
                >
                  <Icons.CalendarIcon size={16} />
                  {isLoadingQueue ? 'Actualizando...' : 'Actualizar Cola'}
                </button>
              </div>
            </div>
            
            <div className="content-card">
              {/* Selector de Fecha para la Cola */}
              <div className="date-selector queue-date-selector">
                <div className="date-input-group">
                  <label htmlFor="queue-date">Seleccionar Fecha:</label>
                  <input
                    type="date"
                    id="queue-date"
                    value={selectedQueueDate}
                    onChange={(e) => handleQueueDateChange(e.target.value)}
                    className="date-input"
                  />
                  <button 
                    className="btn-secondary"
                    onClick={() => handleQueueDateChange(new Date().toISOString().split('T')[0])}
                  >
                    Hoy
                  </button>
                  <button 
                    className="btn-secondary"
                    onClick={() => loadDoctorQueue(selectedQueueDate)}
                    disabled={isLoadingQueue}
                  >
                    {isLoadingQueue ? 'Cargando...' : 'Actualizar'}
                  </button>
                </div>
              </div>

              {/* Estado de carga y errores para la cola */}
              {isLoadingQueue && (
                <div className="loading-container">
                  <div className="loading-spinner"></div>
                  <p>Cargando cola de pacientes...</p>
                </div>
              )}

              {queueError && (
                <div className="error-message">
                  <Icons.AlertIcon size={16} />
                  {queueError}
                </div>
              )}

              {/* Información de la Cola */}
              {!isLoadingQueue && !queueError && queueData && (
                <div className="queue-section">
                  <div className="queue-info-header">
                    <div className="queue-status-card">
                      <h3>
                        <Icons.HospitalIcon size={24} />
                        Estado de la Cola
                      </h3>
                      <div className="queue-stats">
                        <div className="stat-item">
                          <span className="stat-label">Fecha:</span>
                          <span className="stat-value">
                            {new Date(queueData.date).toLocaleDateString('es-ES', { 
                              weekday: 'long', 
                              year: 'numeric', 
                              month: 'long', 
                              day: 'numeric' 
                            })}
                          </span>
                        </div>
                        <div className="stat-item">
                          <span className="stat-label">Estado:</span>
                          <span className={`status-badge ${queueData.status?.toLowerCase()}`}>
                            {queueData.status === 'ACTIVE' ? 'Activa' : 
                             queueData.status === 'INACTIVE' ? 'Inactiva' : 
                             queueData.status || 'Sin estado'}
                          </span>
                        </div>
                        <div className="stat-item">
                          <span className="stat-label">Posición Actual:</span>
                          <span className="stat-value current-position">{queueData.position}</span>
                        </div>
                        <div className="stat-item">
                          <span className="stat-label">Total de Pacientes:</span>
                          <span className="stat-value">{queueSchedules.length}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Lista de Pacientes en Cola */}
                  <div className="queue-patients-section">
                    <h3>
                      <Icons.CalendarIcon size={20} />
                      Pacientes en Cola - {new Date(selectedQueueDate).toLocaleDateString('es-ES', { 
                        weekday: 'long', 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}
                    </h3>

                    {queueSchedules.length > 0 ? (
                      <div className="queue-patients-list">
                        {queueSchedules.map((schedule, index) => (
                          <div key={schedule.id || index} className={`queue-patient-card ${schedule.status?.toLowerCase()}`}>
                            <div className="queue-position">
                              <div className="position-number">{index + 1}</div>
                              <div className="position-label">Posición</div>
                            </div>
                            
                            <div className="patient-schedule-info">
                              <div className="schedule-time">
                                <div className="time-display">
                                  <span className="start-time">
                                    {schedule.startTime ? 
                                      new Date(schedule.startTime).toLocaleTimeString('es-ES', {
                                        hour: '2-digit',
                                        minute: '2-digit'
                                      }) : 'Hora no disponible'}
                                  </span>
                                  <span className="time-separator">-</span>
                                  <span className="end-time">
                                    {schedule.endTime ? 
                                      new Date(schedule.endTime).toLocaleTimeString('es-ES', {
                                        hour: '2-digit',
                                        minute: '2-digit'
                                      }) : 'Hora no disponible'}
                                  </span>
                                </div>
                              </div>
                              
                              <div className="schedule-details">
                                <div className="detail-row">
                                  <span className="detail-label">Estado:</span>
                                  <span className={`status-badge ${schedule.status?.toLowerCase()}`}>
                                    {schedule.status === 'WAITING' ? 'Esperando' :
                                     schedule.status === 'IN_PROGRESS' ? 'En Consulta' :
                                     schedule.status === 'COMPLETED' ? 'Completado' :
                                     schedule.status === 'CANCELLED' ? 'Cancelado' :
                                     schedule.status || 'Sin estado'}
                                  </span>
                                </div>
                                
                                <div className="detail-row">
                                  <span className="detail-label">Disponibilidad:</span>
                                  <span className={`availability-badge ${schedule.isAvailable ? 'available' : 'occupied'}`}>
                                    {schedule.isAvailable ? 'Disponible' : 'Ocupado'}
                                  </span>
                                </div>
                                
                                {schedule.appointmentId && (
                                  <div className="detail-row">
                                    <span className="detail-label">ID Cita:</span>
                                    <span className="appointment-id">{schedule.appointmentId}</span>
                                  </div>
                                )}
                                
                                {schedule.checkInTime && (
                                  <div className="detail-row">
                                    <span className="detail-label">Check-in:</span>
                                    <span className="checkin-time">
                                      {new Date(schedule.checkInTime).toLocaleTimeString('es-ES', {
                                        hour: '2-digit',
                                        minute: '2-digit'
                                      })}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="queue-patient-actions">
                              {schedule.appointmentId && !schedule.isAvailable && (
                                <button 
                                  className="btn-info" 
                                  title="Ver detalles de la cita"
                                  onClick={() => {
                                    setSelectedDate(selectedQueueDate);
                                    setSelectedCategory('citas');
                                  }}
                                >
                                  <Icons.ProfileIcon size={16} /> Ver Cita
                                </button>
                              )}
                              {schedule.status === 'WAITING' && (
                                <button 
                                  className="btn-primary" 
                                  title="Atender al paciente"
                                  onClick={() => handleAttendPatient(schedule)}
                                  disabled={isLoadingQueue}
                                >
                                  <Icons.StethoscopeIcon size={16} /> Atender
                                </button>
                              )}
                              {schedule.status === 'IN_PROGRESS' && (
                                <button 
                                  className="btn-success" 
                                  title="Marcar como completado"
                                  onClick={() => handleCompleteTicketWithConfirm(schedule.id)}
                                  disabled={isLoadingQueue}
                                >
                                  <Icons.CheckIcon size={16} /> Completar
                                </button>
                              )}
                              {schedule.status === 'COMPLETED' && (
                                <button className="btn-outline" title="Consulta completada" disabled>
                                  <Icons.CheckIcon size={16} /> Completado
                                </button>
                              )}
                              {schedule.isAvailable && (
                                <button className="btn-outline" title="Slot disponible" disabled>
                                  <Icons.CalendarIcon size={16} /> Disponible
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="no-patients-in-queue">
                        <div className="no-queue-icon">
                          <Icons.HospitalIcon size={64} />
                        </div>
                        <h3>No hay pacientes en cola</h3>
                        <p>No hay pacientes programados en la cola para la fecha seleccionada.</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Mensaje cuando no hay datos de cola */}
              {!isLoadingQueue && !queueError && !queueData && (
                <div className="no-queue-data">
                  <div className="no-queue-icon">
                    <Icons.HospitalIcon size={64} />
                  </div>
                  <h3>No hay cola activa</h3>
                  <p>No se encontró una cola de pacientes activa para la fecha seleccionada.</p>
                  <button 
                    className="btn-primary"
                    onClick={() => loadDoctorQueue(selectedQueueDate)}
                  >
                    <Icons.CalendarIcon size={16} /> Verificar Nuevamente
                  </button>
                </div>
              )}
            </div>
          </div>
        );

      case 'crear-cita':
        return <CrearCitaMedica />;

      case 'crear-diagnostico':
        return <CrearCitaMedica selectedAppointment={selectedAppointment} />;

      case 'historiales':
        return <HistorialesClinico />;

      case 'perfil':
        return <MiPerfil />;

      default:
        return (
          <div className="medico-content">
            <div className="medico-header">
              <h1>{medicoCategories.find(cat => cat.id === selectedCategory)?.name || 'Sección'}</h1>
              <p>Contenido en desarrollo...</p>
            </div>
            
            <div className="content-card">
              <div className="placeholder-content">
                <div className="placeholder-icon"><Icons.StethoscopeIcon size={80} /></div>
                <h3>Sección en Desarrollo</h3>
                <p>Esta funcionalidad médica estará disponible próximamente.</p>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="medico-panel">
      <Sidebar
        userRole="medico"
        categories={medicoCategories}
        selectedCategory={selectedCategory}
        onCategorySelect={handleCategorySelect}
        onLogout={handleLogout}
        onToggleCollapse={handleToggleCollapse}
      />
      
      <div className={`medico-main-content ${isSidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        {renderContent()}
      </div>

      {/* Toast Notification */}
      {toast.show && (
        <div className={`toast-notification toast-${toast.type}`}>
          <div className="toast-content">
            {toast.type === 'success' && <Icons.CheckIcon size={20} />}
            {toast.type === 'error' && <Icons.AlertIcon size={20} />}
            {toast.type === 'info' && <Icons.CalendarIcon size={20} />}
            {toast.type === 'warning' && <Icons.AlertIcon size={20} />}
            <span className="toast-message">{toast.message}</span>
          </div>
          <button 
            className="toast-close" 
            onClick={() => setToast({ show: false, message: '', type: 'success' })}
          >
            ✕
          </button>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmModal.show && (
        <div className="modal-overlay" onClick={handleCancelAction}>
          <div className={`confirm-modal confirm-modal-${confirmModal.type}`} onClick={(e) => e.stopPropagation()}>
            <div className="confirm-modal-header">
              <h3>{confirmModal.title}</h3>
              <button className="modal-close-btn" onClick={handleCancelAction}>✕</button>
            </div>
            <div className="confirm-modal-body">
              <div className="confirm-modal-icon">
                {confirmModal.type === 'warning' && <Icons.AlertIcon size={48} />}
                {confirmModal.type === 'danger' && <Icons.AlertIcon size={48} />}
                {confirmModal.type === 'info' && <Icons.CalendarIcon size={48} />}
              </div>
              <p>{confirmModal.message}</p>
            </div>
          <div className="confirm-modal-footer">
            {/* ANTES (HTML): <button className="btn-modal-cancel" ...>
              AHORA (React): <Button variant="outline" ...>
            */}
            <Button 
              variant="outline" 
              onClick={handleCancelAction}
            >
              {confirmModal.cancelText}
            </Button>
            
            {/* ANTES (HTML): <button className={`btn-modal-confirm btn-modal-${confirmModal.type}`} ...>
              AHORA (React): <Button variant="solid" className={`btn-modal-${confirmModal.type}`} ...>
            */}
            <Button 
              variant="solid" 
              className={`btn-modal-${confirmModal.type}`} 
              onClick={handleConfirmAction}
            >
              {confirmModal.confirmText}
            </Button>
          </div>
          </div>
        </div>
      )}

      <UpdateStatusModal
        isOpen={isStatusModalOpen}
        onClose={() => setIsStatusModalOpen(false)}
        appointment={appointmentToUpdate}
        isLoading={isLoading}
        onMarkCompleted={(app) => {
          handleMarkCompleted(app); 
          setIsStatusModalOpen(false); 
        }}
        onMarkNoShow={(app) => {
          handleMarkNoShow(app); 
          setIsStatusModalOpen(false); 
        }}
      />
    </div>
  );
};

export default MedicoPanel;