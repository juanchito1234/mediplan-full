import React, { useState, useEffect } from "react";
import * as Icons from "../../ui/Icons";
import { ProfileIcon, StethoscopeIcon, PillIcon, CalendarIcon, LabIcon, ClipboardIcon } from "../../ui/Icons";
import "./HistoriaMedica.css";

const HistoriaMedica = ({ patientHistoryId, patientId, existingAppointments, completePatientProfile }) => {
  const [records, setRecords] = useState([]);
  const [patient, setPatient] = useState(null);
  const [medicalHistory, setMedicalHistory] = useState(null);
  const [completePatientData, setCompletePatientData] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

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

  // Función para obtener datos completos del paciente
  const fetchCompletePatientData = async () => {
    const userId = getUserIdFromToken();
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
        console.log('[HistoriaMedica] Complete patient data:', patientInfo);
        setCompletePatientData(patientInfo);
        return patientInfo;
      } else {
        console.error('[HistoriaMedica] Error fetching patient data:', response.status);
        return null;
      }
    } catch (error) {
      console.error('[HistoriaMedica] Error fetching patient data:', error);
      return null;
    }
  };

  // Función para obtener el historial completo del paciente
  const fetchCompleteHistory = async () => {
    if (!patientId) {
      setError('No se encontró el ID del paciente.');
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      // 1. Obtener datos completos del paciente
      await fetchCompletePatientData();
      
      const token = getAuthToken();
      
      // 2. Obtener el historial médico del paciente
      console.log('[HistoriaMedica] Fetching history for patientId:', patientId);
      const historyResponse = await fetch(`http://localhost:3000/api/v1/patients/history/${patientId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (!historyResponse.ok) {
        throw new Error(`Error ${historyResponse.status}: ${historyResponse.statusText}`);
      }

      const historyData = await historyResponse.json();
      console.log('[HistoriaMedica] Complete History:', historyData);

      // Guardar los datos del historial médico y paciente
      setMedicalHistory(historyData);
      setPatient(historyData.patient);
      setRecords(historyData.medicalRecords || []);

      // 3. Usar las citas existentes que vienen del PacientePanel
      if (existingAppointments && existingAppointments.length > 0) {
        console.log('[HistoriaMedica] Using existing appointments:', existingAppointments);
        setAppointments(existingAppointments);
      } else {
        console.log('[HistoriaMedica] No existing appointments available');
      }

    } catch (err) {
      console.error('Error cargando historia médica completa:', err);
      setError('Error cargando historia médica: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (patientId) {
      fetchCompleteHistory();
    }
  }, [patientId]);

  // Efecto para actualizar las citas cuando cambien las existentes
  useEffect(() => {
    if (existingAppointments && existingAppointments.length > 0) {
      console.log('[HistoriaMedica] Updating appointments from props:', existingAppointments);
      setAppointments(existingAppointments);
    }
  }, [existingAppointments]);

  return (
    <div className="historia-medica-container">
      <div className="historia-header">
        <div className="header-content">
          <h1 className="main-title">
            <ProfileIcon size={32} />
            Mi Historia Médica
          </h1>
          <p className="subtitle">Consulta toda tu información médica en un solo lugar</p>
        </div>
      </div>

      {loading && (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Cargando historia médica...</p>
        </div>
      )}
      
      {error && (
        <div className="error-container">
          <div className="error-icon">
            <Icons.AlertIcon size={48} />
          </div>
          <p className="error-message">{error}</p>
        </div>
      )}

      {!loading && !error && (
        <div className="historia-content">
          {/* Información del Paciente */}
          {(completePatientProfile || completePatientData || patient) && (
            <div className="info-section patient-info-section">
              <div className="section-header">
                <h2 className="section-title">
                  <ProfileIcon size={24} />
                  Información Personal
                </h2>
              </div>
              <div className="info-grid">
                <div className="info-item">
                  <span className="info-label">Nombre Completo</span>
                  <span className="info-value">{
                    completePatientProfile?.fullname || 
                    completePatientData?.fullName || 
                    `${patient?.firstName || ''} ${patient?.lastName || ''}`.trim() || 
                    'No especificado'
                  }</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Email</span>
                  <span className="info-value">{
                    completePatientProfile?.email || 
                    completePatientData?.email || 
                    patient?.email || 
                    'No especificado'
                  }</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Documento</span>
                  <span className="info-value">{
                    completePatientProfile?.documentNumber || 
                    completePatientData?.documentNumber || 
                    'No especificado'
                  }</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Fecha de Nacimiento</span>
                  <span className="info-value">{
                    completePatientProfile?.date_of_birth ? new Date(completePatientProfile.date_of_birth).toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' }) :
                    completePatientData?.date_of_birth ? new Date(completePatientData.date_of_birth).toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' }) : 
                    patient?.birthDate ? new Date(patient.birthDate).toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' }) : 
                    'No especificado'
                  }</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Edad</span>
                  <span className="info-value highlight">{
                    completePatientProfile?.age || 
                    completePatientData?.age || 
                    'No especificado'
                  } años</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Género</span>
                  <span className="info-value">{
                    completePatientProfile?.patientGender || 
                    completePatientData?.gender || 
                    patient?.gender || 
                    'No especificado'
                  }</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Teléfono</span>
                  <span className="info-value">{
                    completePatientProfile?.phone || 
                    completePatientData?.phone || 
                    patient?.phone || 
                    'No especificado'
                  }</span>
                </div>
                <div className="info-item full-width">
                  <span className="info-label">Dirección</span>
                  <span className="info-value">{
                    completePatientProfile?.patientAddress || 
                    completePatientData?.address || 
                    'No especificado'
                  }</span>
                </div>
              </div>
            </div>
          )}

          {/* Información Médica General */}
          {(completePatientProfile?.patientHistory || completePatientData?.patientHistory || medicalHistory) && (
            <div className="info-section medical-info-section">
              <div className="section-header">
                <h2 className="section-title">
                  <StethoscopeIcon size={24} />
                  Información Médica
                </h2>
              </div>
              <div className="medical-info-grid">
                {(completePatientProfile?.patientHistory?.bloodType || completePatientData?.patientHistory?.bloodType || medicalHistory?.bloodType) && (
                  <div className="medical-card blood-type-card">
                    <div className="medical-card-icon">
                      <LabIcon size={32} />
                    </div>
                    <div className="medical-card-content">
                      <span className="medical-card-label">Tipo de Sangre</span>
                      <span className="medical-card-value">{
                        completePatientProfile?.patientHistory?.bloodType || 
                        completePatientData?.patientHistory?.bloodType || 
                        medicalHistory?.bloodType
                      }</span>
                    </div>
                  </div>
                )}
                
                <div className="medical-card stats-card">
                  <div className="medical-card-icon">
                    <ClipboardIcon size={32} />
                  </div>
                  <div className="medical-card-content">
                    <span className="medical-card-label">Registros Médicos</span>
                    <span className="medical-card-value">{
                      completePatientProfile?.patientHistory?.medicalRecords?.length || 
                      completePatientData?.patientHistory?.medicalRecords?.length || 
                      records.length || 0
                    }</span>
                  </div>
                </div>

                <div className="medical-card stats-card">
                  <div className="medical-card-icon">
                    <CalendarIcon size={32} />
                  </div>
                  <div className="medical-card-content">
                    <span className="medical-card-label">Total de Citas</span>
                    <span className="medical-card-value">{
                      completePatientProfile?.patientHistory?.appointments?.length || 
                      completePatientData?.patientHistory?.appointments?.length || 
                      appointments.length || 0
                    }</span>
                  </div>
                </div>
              </div>

              {(completePatientProfile?.patientHistory?.allergies || completePatientData?.patientHistory?.allergies || medicalHistory?.allergies) && (
                <div className="medical-detail-section allergies-section">
                  <h3 className="detail-title">
                    <Icons.AlertIcon size={20} />
                    Alergias
                  </h3>
                  <p className="detail-content">{
                    completePatientProfile?.patientHistory?.allergies || 
                    completePatientData?.patientHistory?.allergies || 
                    medicalHistory?.allergies
                  }</p>
                </div>
              )}

              {(completePatientProfile?.patientHistory?.chronicDiseases || completePatientData?.patientHistory?.chronicDiseases || medicalHistory?.chronicDiseases) && (
                <div className="medical-detail-section chronic-section">
                  <h3 className="detail-title">
                    <StethoscopeIcon size={20} />
                    Enfermedades Crónicas
                  </h3>
                  <p className="detail-content">{
                    completePatientProfile?.patientHistory?.chronicDiseases || 
                    completePatientData?.patientHistory?.chronicDiseases || 
                    medicalHistory?.chronicDiseases
                  }</p>
                </div>
              )}

              {medicalHistory?.emergencyContact && (
                <div className="medical-detail-section emergency-section">
                  <h3 className="detail-title">
                    <Icons.PhoneIcon size={20} />
                    Contacto de Emergencia
                  </h3>
                  <p className="detail-content">{medicalHistory.emergencyContact}</p>
                </div>
              )}
            </div>
          )}

          {/* Registros Médicos */}
          {records.length > 0 && (
            <div className="info-section records-section">
              <div className="section-header">
                <h2 className="section-title">
                  <PillIcon size={24} />
                  Registros Médicos
                </h2>
                <span className="section-badge">{records.length} registro{records.length !== 1 ? 's' : ''}</span>
              </div>
              <div className="records-grid">
                {records.map((record, index) => (
                  <div key={record.id || index} className="record-card-modern">
                    <div className="record-card-header">
                      <div className="record-date-badge">
                        <CalendarIcon size={16} />
                        {record.recordDate ? new Date(record.recordDate).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Fecha no disponible'}
                      </div>
                      {record.doctor && (
                        <div className="record-doctor-badge">
                          <StethoscopeIcon size={14} />
                          Dr. {record.doctor.firstName} {record.doctor.lastName}
                        </div>
                      )}
                    </div>
                    <div className="record-card-body">
                      <div className="record-field">
                        <span className="record-label">Diagnóstico:</span>
                        <span className="record-value">{record.diagnosis || 'No especificado'}</span>
                      </div>
                      <div className="record-field">
                        <span className="record-label">Tratamiento:</span>
                        <span className="record-value">{record.treatment || 'No especificado'}</span>
                      </div>
                      {record.notes && (
                        <div className="record-field full-width">
                          <span className="record-label">Notas:</span>
                          <span className="record-value notes">{record.notes}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Historial de Citas */}
          {appointments.length > 0 && (
            <div className="info-section appointments-section">
              <div className="section-header">
                <h2 className="section-title">
                  <CalendarIcon size={24} />
                  Historial de Citas
                </h2>
                <span className="section-badge">{appointments.length} cita{appointments.length !== 1 ? 's' : ''}</span>
              </div>
              <div className="appointments-grid">
                {appointments.map((appointment, index) => (
                  <div key={appointment.id || index} className="appointment-card-modern">
                    <div className="appointment-card-header">
                      <div className="appointment-date-badge">
                        <CalendarIcon size={16} />
                        {appointment.appointmentDate ? 
                          new Date(appointment.appointmentDate).toLocaleDateString('es-ES', { 
                            weekday: 'short',
                            day: '2-digit', 
                            month: 'short', 
                            year: 'numeric' 
                          }) : 
                          'Fecha no disponible'
                        }
                      </div>
                      <span className={`appointment-status-badge ${appointment.status?.toLowerCase()}`}>
                        {appointment.status === 'SCHEDULED' ? 'Programada' :
                         appointment.status === 'COMPLETED' ? 'Completada' :
                         appointment.status === 'CANCELLED' ? 'Cancelada' :
                         appointment.status === 'PENDING' ? 'Pendiente' :
                         appointment.status || 'Sin estado'}
                      </span>
                    </div>
                    <div className="appointment-card-body">
                      <div className="appointment-reason">
                        <LabIcon size={18} />
                        <span>{appointment.reason || 'No especificado'}</span>
                      </div>
                      {appointment.doctorInfo && (
                        <div className="appointment-doctor">
                          <StethoscopeIcon size={16} />
                          <div className="doctor-info">
                            <span className="doctor-name">Dr. {appointment.doctorInfo.firstName} {appointment.doctorInfo.lastName}</span>
                            {appointment.doctorInfo.specialty && (
                              <span className="doctor-specialty">{appointment.doctorInfo.specialty}</span>
                            )}
                          </div>
                        </div>
                      )}
                      {appointment.notes && (
                        <div className="appointment-notes">
                          <span className="notes-label">Notas:</span>
                          <span className="notes-content">{appointment.notes}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!loading && records.length === 0 && appointments.length === 0 && (
            <div className="no-data-container">
              <div className="no-data-icon">
                <ClipboardIcon size={64} />
              </div>
              <h3>No hay información médica disponible</h3>
              <p>No se encontraron registros médicos o citas en tu historial.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default HistoriaMedica;
