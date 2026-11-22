import React, { useState, useEffect } from 'react';
import { Card, CardBody, Button, Input } from '../../ui';
import FileUploader from '../../FileUploader/FileUploader';
import { getUserFromToken } from '../../../utils/jwtUtils';
import './CrearCitaMedica.css';

const CrearCitaMedica = ({ selectedAppointment }) => {
  // Estados básicos
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [doctorInfo, setDoctorInfo] = useState(null);

  // Estados del formulario de diagnóstico
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    symptoms: '',
    diagnosis: '',
    treatment: '',
    observations: '',
    nextAppointment: ''
  });

  // Estado para archivos
  const [uploadedFiles, setUploadedFiles] = useState([]);
  
  // Estado para popup de éxito
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [createdDiagnostic, setCreatedDiagnostic] = useState(null);

  // Estados para validación
  const [errors, setErrors] = useState({});

  // Estados del paciente (obtenidos de la cita seleccionada)
  const [patientData, setPatientData] = useState(null);

  useEffect(() => {
    loadDoctorInfo();
    if (selectedAppointment) {
      loadPatientDataFromAppointment();
    }
  }, [selectedAppointment]);

  // Función para cargar datos del paciente desde la cita
  const loadPatientDataFromAppointment = async () => {
    if (!selectedAppointment?.patientId) {
      setError('No se encontró información del paciente en la cita seleccionada');
      return;
    }

    try {
      setIsLoading(true);
      const token = localStorage.getItem('userToken');
      
      // Obtener datos demográficos del paciente
      const patientResponse = await fetch(`${import.meta.env.VITE_API_URL}/patients/${selectedAppointment.patientId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (patientResponse.ok) {
        const patientData = await patientResponse.json();
        console.log('Datos del paciente:', patientData);
        
        // Obtener datos del usuario del paciente
        const userResponse = await fetch(`http://localhost:3000/api/v1/users/id/PACIENTE/${patientData.userId}`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (userResponse.ok) {
          const userData = await userResponse.json();
          
          // Combinar datos
          const completePatientData = {
            ...patientData,
            fullname: userData.fullname,
            email: userData.email,
            userAge: userData.age,
            userPhone: userData.phone
          };
          
          setPatientData(completePatientData);
          console.log('Datos completos del paciente:', completePatientData);
        } else {
          console.warn('No se pudieron obtener datos del usuario del paciente');
          setPatientData(patientData);
        }
      } else {
        throw new Error('No se pudieron obtener los datos del paciente');
      }
    } catch (error) {
      console.error('Error cargando datos del paciente:', error);
      setError('Error al cargar los datos del paciente: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const loadDoctorInfo = async () => {
    try {
      setIsLoading(true);
      const userFromToken = getUserFromToken();
      
      if (!userFromToken) {
        setError('No se pudo obtener información del médico. Por favor, inicie sesión nuevamente.');
        return;
      }

      if (userFromToken.role !== 'MEDICO') {
        setError('Solo los médicos pueden crear diagnósticos médicos.');
        return;
      }

      // Obtener token del localStorage
      const token = localStorage.getItem('userToken');
      
      if (!token) {
        setError('Token de autenticación no encontrado. Por favor, inicie sesión nuevamente.');
        return;
      }

      // Consumir el endpoint para obtener información completa del doctor
      const response = await fetch(`http://localhost:3000/api/v1/users/id/MEDICO/${userFromToken.id}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const doctorData = await response.json();

      // Estructurar la información del doctor
      const formattedDoctorInfo = {
        id: doctorData.id || userFromToken.id,
        name: doctorData.fullname || doctorData.name || doctorData.firstName + ' ' + doctorData.lastName || 'Médico',
        email: doctorData.email,
        license: doctorData.license_number || doctorData.licenseNumber || 'No disponible',
        specialty: doctorData.specialty?.name || doctorData.specialty || doctorData.specialtyName || 'No especificada',
        phone: doctorData.phone || doctorData.phoneNumber || 'No disponible',
        professionalId: doctorData.professionalId || doctorData.professional_id || 'No disponible'
      };
      
      setDoctorInfo(formattedDoctorInfo);

    } catch (error) {
      console.error('Error al cargar información del médico:', error);
      setError('Error al cargar información del médico: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Limpiar error del campo cuando el usuario empiece a escribir
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: null
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Validar título
    if (!formData.title.trim()) {
      newErrors.title = 'El título es requerido';
    } else if (formData.title.trim().length < 3) {
      newErrors.title = 'El título debe tener al menos 3 caracteres';
    }

    // Validar descripción
    if (!formData.description.trim()) {
      newErrors.description = 'La descripción es requerida';
    } else if (formData.description.trim().length < 5) {
      newErrors.description = 'La descripción debe tener al menos 5 caracteres';
    }

    // Validar síntomas
    if (!formData.symptoms.trim()) {
      newErrors.symptoms = 'Los síntomas son requeridos';
    } else if (formData.symptoms.trim().length < 3) {
      newErrors.symptoms = 'Los síntomas deben tener al menos 3 caracteres';
    }

    // Validar diagnosis
    if (!formData.diagnosis.trim()) {
      newErrors.diagnosis = 'El diagnóstico es requerido';
    } else if (formData.diagnosis.trim().length < 3) {
      newErrors.diagnosis = 'El diagnóstico debe tener al menos 3 caracteres';
    }

    // Validar treatment
    if (!formData.treatment.trim()) {
      newErrors.treatment = 'El tratamiento es requerido';
    } else if (formData.treatment.trim().length < 5) {
      newErrors.treatment = 'El tratamiento debe tener al menos 5 caracteres';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const createDiagnostic = async () => {
    if (!selectedAppointment?.id) {
      setError('ID de cita inválido. No se puede crear el diagnóstico.');
      return false;
    }
    
    if (uploadedFiles.length === 0) {
      setError('Por favor selecciona al menos un archivo/imagen');
      return false;
    }
    
    try {
      const formDataToSend = new FormData();
      
      // Agregar datos del diagnóstico
      formDataToSend.append('appointmentId', selectedAppointment.id);
      formDataToSend.append('title', formData.title.trim());
      formDataToSend.append('description', formData.description.trim());
      formDataToSend.append('symptoms', formData.symptoms.trim());
      formDataToSend.append('diagnosis', formData.diagnosis.trim());
      formDataToSend.append('treatment', formData.treatment.trim());
      formDataToSend.append('observations', formData.observations.trim());
      formDataToSend.append('patientId', selectedAppointment.patientId);
      
      if (formData.nextAppointment) {
        formDataToSend.append('nextAppointment', formData.nextAppointment);
      }
      
      // Adjuntar los archivos
      uploadedFiles.forEach((file) => {
        formDataToSend.append('documents', file);
      });
      
      console.log('Creando diagnóstico con appointmentId:', selectedAppointment.id);
      
      const token = localStorage.getItem('userToken');
      const response = await fetch(`${import.meta.env.VITE_API_URL}/diagnostics`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formDataToSend
      });
      
      if (response.ok) {
        const diagnosticResult = await response.json();
        console.log('Diagnóstico creado:', diagnosticResult);
        // Usar la estructura correcta de la respuesta
        setCreatedDiagnostic(diagnosticResult.diagnostic || diagnosticResult.data || diagnosticResult);
        return true;
      } else {
        const errorData = await response.json();
        console.error('Error creating diagnostic:', errorData);
        setError('Error al crear el diagnóstico: ' + (errorData.message || 'Error desconocido'));
        return false;
      }
    } catch (error) {
      console.error('Error:', error);
      setError('Error de conexión al crear el diagnóstico. Por favor intenta de nuevo.');
      return false;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      setError('Por favor, corrija los errores en el formulario');
      return;
    }

    if (!doctorInfo) {
      setError('No se pudo obtener información del médico');
      return;
    }

    if (!selectedAppointment) {
      setError('No hay información de cita disponible');
      return;
    }
    
    try {
      setIsLoading(true);
      setError(null);
      setSuccess(null);
      
      // Crear el diagnóstico directamente
      const diagnosticSuccess = await createDiagnostic();
      if (diagnosticSuccess) {
        setShowSuccessModal(true);
        
        // Reiniciar formulario después del éxito completo
        setFormData({
          title: '',
          description: '',
          symptoms: '',
          diagnosis: '',
          treatment: '',
          observations: '',
          nextAppointment: ''
        });
        setUploadedFiles([]);
      }
    } catch (error) {
      console.error('Error en el proceso:', error);
      setError('Error en el proceso. Por favor intenta de nuevo.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSuccessModalClose = () => {
    setShowSuccessModal(false);
    setCreatedDiagnostic(null);
    
    // Limpiar formulario completo después de cerrar el modal
    setFormData({
      title: '',
      description: '',
      symptoms: '',
      diagnosis: '',
      treatment: '',
      observations: '',
      nextAppointment: ''
    });
    setUploadedFiles([]);
    setErrors({});
    setError(null);
    setSuccess(null);
  };

  const handleReset = () => {
    setFormData({
      title: '',
      description: '',
      symptoms: '',
      diagnosis: '',
      treatment: '',
      observations: '',
      nextAppointment: ''
    });
    setUploadedFiles([]);
    setErrors({});
    setError(null);
    setSuccess(null);
  };

  const handleFileUpload = (files) => {
    setUploadedFiles(files);
    console.log('Archivos cargados:', files.length);
  };

  if (!selectedAppointment) {
    return (
      <div className="crear-cita-medica">
        <div className="alert alert-error">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="15" y1="9" x2="9" y2="15"></line>
            <line x1="9" y1="9" x2="15" y2="15"></line>
          </svg>
          No se encontró información de la cita seleccionada
        </div>
      </div>
    );
  }

  if (!doctorInfo && !error) {
    return (
      <div className="crear-cita-loading">
        <div className="loading-spinner"></div>
        <p>Cargando información del médico...</p>
      </div>
    );
  }

  if (error && !doctorInfo) {
    return (
      <div className="crear-cita-medica">
        <div className="alert alert-error">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="15" y1="9" x2="9" y2="15"></line>
            <line x1="9" y1="9" x2="15" y2="15"></line>
          </svg>
          {error}
        </div>
        <button 
          onClick={() => {
            setError(null);
            loadDoctorInfo();
          }}
          className="btn-primary"
        >
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className="crear-cita-medica">
      <div className="crear-cita-header">
        <div className="header-content">
          <h1>Crear Diagnóstico Médico</h1>
          <p>Registre el diagnóstico para la consulta médica del paciente</p>
        </div>

        {/* Información de la cita */}
        <div className="appointment-info-card">
          <h3>Información de la Cita</h3>
          <div className="appointment-details">
            <p><strong>Paciente ID:</strong> {selectedAppointment.patientId}</p>
            <p><strong>Cita ID:</strong> {selectedAppointment.id}</p>
            <p><strong>Motivo:</strong> {selectedAppointment.reason}</p>
            <p><strong>Fecha:</strong> {new Date(selectedAppointment.appointmentDate).toLocaleDateString('es-ES')}</p>
            <p><strong>Hora:</strong> {selectedAppointment.scheduleInfo?.startTime ? 
              new Date(selectedAppointment.scheduleInfo.startTime).toLocaleTimeString('es-ES', {
                hour: '2-digit',
                minute: '2-digit'
              }) : 'No disponible'}
            </p>
          </div>
        </div>
        
        <div className="doctor-info-card">
          <div className="doctor-avatar">
            <span className="doctor-initials">
              {doctorInfo.name?.split(' ').map(n => n[0]).join('') || 'Dr'}
            </span>
          </div>
          <div className="doctor-details">
            <h3>Dr. {doctorInfo.name}</h3>
            <p className="doctor-specialty">
              {typeof doctorInfo.specialty === 'object' 
                ? doctorInfo.specialty?.name || 'No especificada'
                : doctorInfo.specialty || 'No especificada'
              }
            </p>
            <p className="doctor-license">Lic. {doctorInfo.license}</p>
            {doctorInfo.department && doctorInfo.department !== 'No especificado' && (
              <p className="doctor-department">
                {typeof doctorInfo.department === 'object' 
                  ? doctorInfo.department?.name || doctorInfo.department
                  : doctorInfo.department
                }
              </p>
            )}
            <p className="doctor-id">ID: {doctorInfo.id}</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="alert alert-error">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="15" y1="9" x2="9" y2="15"></line>
            <line x1="9" y1="9" x2="15" y2="15"></line>
          </svg>
          {error}
        </div>
      )}

      {success && (
        <div className="alert alert-success">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="20,6 9,17 4,12"></polyline>
          </svg>
          {success}
        </div>
      )}

      <Card className="form-card">
        <CardBody>
          <form onSubmit={handleSubmit} className="cita-form">
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">
                  Información del Paciente
                </label>
                
                {patientData ? (
                  <div className="patient-info-display">
                    <div className="patient-card">
                      <div className="patient-avatar">
                        {patientData.fullname?.charAt(0).toUpperCase() || 'P'}
                      </div>
                      <div className="patient-details">
                        <strong>{patientData.fullname}</strong>
                        <p>{patientData.email}</p>
                        <div className="patient-meta">
                          <small>ID Usuario: {patientData.userId}</small>
                          <small>ID Paciente: {patientData.id}</small>
                          {patientData.documentNumber && (
                            <small>Documento: {patientData.documentNumber}</small>
                          )}
                          {(patientData.age || patientData.userAge) && (
                            <small>Edad: {patientData.age || patientData.userAge} años</small>
                          )}
                          {patientData.gender && (
                            <small>Género: {patientData.gender}</small>
                          )}
                        </div>
                        
                        {/* Información médica adicional */}
                        {(patientData.patientHistory?.bloodType || patientData.patientHistory?.allergies || patientData.patientHistory?.chronicDiseases) && (
                          <div className="patient-medical-info">
                            {patientData.patientHistory?.bloodType && (
                              <span className="medical-tag">Tipo de sangre: {patientData.patientHistory.bloodType}</span>
                            )}
                            {patientData.patientHistory?.allergies && (
                              <span className="medical-tag medical-alert">Alergias: {patientData.patientHistory.allergies}</span>
                            )}
                            {patientData.patientHistory?.chronicDiseases && (
                              <span className="medical-tag medical-chronic">Enfermedades crónicas: {patientData.patientHistory.chronicDiseases}</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="loading-patient">
                    <p>Cargando información del paciente...</p>
                  </div>
                )}
                <small className="form-help">
                  Información del paciente obtenida de la cita seleccionada
                </small>
              </div>

              <div className="form-group">
                <label htmlFor="title" className="form-label">
                  Título *
                </label>
                <Input
                  id="title"
                  type="text"
                  value={formData.title}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                  placeholder="Ej: Fractura de radio derecho, Consulta general..."
                  className={errors.title ? 'input-error' : ''}
                  disabled={isLoading}
                />
                {errors.title && (
                  <span className="error-message">{errors.title}</span>
                )}
                <small className="form-help">
                  Título descriptivo del diagnóstico
                </small>
              </div>

              <div className="form-group">
                <label htmlFor="description" className="form-label">
                  Descripción *
                </label>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  placeholder="Describa detalladamente el diagnóstico..."
                  className={errors.description ? 'input-error' : ''}
                  disabled={isLoading}
                  rows="3"
                />
                {errors.description && (
                  <span className="error-message">{errors.description}</span>
                )}
                <small className="form-help">
                  Descripción detallada del diagnóstico
                </small>
              </div>

              <div className="form-group">
                <label htmlFor="symptoms" className="form-label">
                  Síntomas *
                </label>
                <textarea
                  id="symptoms"
                  name="symptoms"
                  value={formData.symptoms}
                  onChange={(e) => handleInputChange('symptoms', e.target.value)}
                  placeholder="Ej: Dolor intenso en la muñeca derecha..."
                  className={errors.symptoms ? 'input-error' : ''}
                  disabled={isLoading}
                  rows="3"
                />
                {errors.symptoms && (
                  <span className="error-message">{errors.symptoms}</span>
                )}
                <small className="form-help">
                  Síntomas presentados por el paciente
                </small>
              </div>

              <div className="form-group">
                <label htmlFor="diagnosis" className="form-label">
                  Diagnóstico *
                </label>
                <Input
                  id="diagnosis"
                  type="text"
                  value={formData.diagnosis}
                  onChange={(e) => handleInputChange('diagnosis', e.target.value)}
                  placeholder="Ej: Fractura de radio distal derecho..."
                  className={errors.diagnosis ? 'input-error' : ''}
                  disabled={isLoading}
                />
                {errors.diagnosis && (
                  <span className="error-message">{errors.diagnosis}</span>
                )}
                <small className="form-help">
                  Diagnóstico médico específico
                </small>
              </div>

              <div className="form-group">
                <label htmlFor="treatment" className="form-label">
                  Tratamiento *
                </label>
                <textarea
                  id="treatment"
                  value={formData.treatment}
                  onChange={(e) => handleInputChange('treatment', e.target.value)}
                  placeholder="Ej: Reducción cerrada bajo sedación..."
                  className={`form-textarea ${errors.treatment ? 'input-error' : ''}`}
                  rows="3"
                  disabled={isLoading}
                />
                {errors.treatment && (
                  <span className="error-message">{errors.treatment}</span>
                )}
                <small className="form-help">
                  Tratamiento aplicado o prescrito
                </small>
              </div>

              <div className="form-group">
                <label htmlFor="observations" className="form-label">
                  Observaciones
                </label>
                <textarea
                  id="observations"
                  value={formData.observations}
                  onChange={(e) => handleInputChange('observations', e.target.value)}
                  placeholder="Ej: Paciente refiere alergia a penicilina..."
                  className={`form-textarea ${errors.observations ? 'input-error' : ''}`}
                  rows="3"
                  disabled={isLoading}
                />
                {errors.observations && (
                  <span className="error-message">{errors.observations}</span>
                )}
                <small className="form-help">
                  Observaciones adicionales del diagnóstico
                </small>
              </div>

              <div className="form-group">
                <label htmlFor="nextAppointment" className="form-label">
                  Próxima Cita
                </label>
                <Input
                  id="nextAppointment"
                  type="date"
                  value={formData.nextAppointment}
                  onChange={(e) => handleInputChange('nextAppointment', e.target.value)}
                  className={errors.nextAppointment ? 'input-error' : ''}
                  disabled={isLoading}
                />
                {errors.nextAppointment && (
                  <span className="error-message">{errors.nextAppointment}</span>
                )}
                <small className="form-help">
                  Fecha de la próxima cita de control (opcional)
                </small>
              </div>

              <div className="form-group">
                <label className="form-label">
                  Documentos e Imágenes
                </label>
                <FileUploader
                  onFileUpload={handleFileUpload}
                  files={uploadedFiles}
                  maxSizeMB={10}
                  allowedTypes={['image/jpeg', 'image/png', 'image/jpg', 'application/pdf', 'image/webp']}
                />
                <small className="form-help">
                  Suba imágenes médicas, documentos o exámenes relacionados (máx. 10MB)
                </small>
              </div>
            </div>

            <div className="form-actions">
              <Button
                type="button"
                variant="secondary"
                onClick={handleReset}
                disabled={isLoading}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="1,4 1,10 7,10"></polyline>
                  <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path>
                </svg>
                Limpiar Formulario
              </Button>
              
              <Button
                type="submit"
                variant="primary"
                disabled={isLoading}
                className="submit-btn"
              >
                {isLoading ? (
                  <>
                    <div className="btn-spinner"></div>
                    Crear Diagnóstico
                  </>
                ) : (
                  <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="20,6 9,17 4,12"></polyline>
                    </svg>
                    Crear Diagnóstico
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
      
      {/* Modal de Éxito - Diagnóstico Completo */}
      {showSuccessModal && createdDiagnostic && (
        <div className="modal-overlay" onClick={handleSuccessModalClose}>
          <div className="success-modal" onClick={(e) => e.stopPropagation()}>
            
            {/* Header con animación */}
            <div className="success-modal-header">
              <div className="success-icon-container">
                <div className="success-icon">✅</div>
                <div className="success-checkmark">
                  <div className="checkmark-circle"></div>
                  <div className="checkmark-stem"></div>
                  <div className="checkmark-kick"></div>
                </div>
              </div>
              <h2>¡Diagnóstico Creado Exitosamente!</h2>
              <p className="success-subtitle">El diagnóstico ha sido registrado correctamente en el sistema</p>
            </div>
            
            {/* Información del diagnóstico */}
            <div className="success-modal-content">
              
              {/* Información del paciente */}
              <div className="success-section">
                <div className="section-header">
                  <div className="section-icon">👤</div>
                  <h3>Información del Paciente</h3>
                </div>
                <div className="patient-card">
                  <div className="patient-avatar">
                    {(patientData?.fullname || createdDiagnostic.patient?.fullName || 'P').charAt(0).toUpperCase()}
                  </div>
                  <div className="patient-info">
                    <div className="patient-name">
                      {patientData?.fullname || createdDiagnostic.patient?.fullName || 'Paciente'}
                    </div>
                    <div className="patient-details">
                      {patientData?.email && (
                        <div className="patient-email">{patientData.email}</div>
                      )}
                      {patientData?.cedula && (
                        <div className="patient-id">🆔 {patientData.cedula}</div>
                      )}
                      {selectedAppointment && (
                        <div className="appointment-time">
                          {new Date(selectedAppointment.date).toLocaleDateString('es-ES', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })} - {selectedAppointment.startTime}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Información del diagnóstico */}
              <div className="success-section">
                <div className="section-header">
                  <div className="section-icon">🩺</div>
                  <h3>Detalles del Diagnóstico</h3>
                </div>
                <div className="diagnostic-details">
                  <div className="detail-row">
                    <div className="detail-label">Título del Diagnóstico</div>
                    <div className="detail-value">{createdDiagnostic.title}</div>
                  </div>
                  
                  <div className="detail-row">
                    <div className="detail-label">Diagnóstico Completo</div>
                    <div className="detail-value diagnosis-content">{createdDiagnostic.diagnosis}</div>
                  </div>

                  {createdDiagnostic.treatment && (
                    <div className="detail-row">
                      <div className="detail-label">Tratamiento</div>
                      <div className="detail-value">{createdDiagnostic.treatment}</div>
                    </div>
                  )}

                  <div className="detail-row">
                    <div className="detail-label">Fecha de Creación</div>
                    <div className="detail-value">
                      {new Date(createdDiagnostic.date).toLocaleDateString('es-ES', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Información adicional */}
              {(createdDiagnostic.nextAppointment || 
                (createdDiagnostic.documents && createdDiagnostic.documents.length > 0) ||
                createdDiagnostic.prescription) && (
                <div className="success-section">
                  <div className="section-header">
                    <div className="section-icon">📋</div>
                    <h3>Información Adicional</h3>
                  </div>
                  <div className="additional-info">
                    
                    {createdDiagnostic.nextAppointment && (
                      <div className="info-card next-appointment">
                        <div className="info-icon">📅</div>
                        <div className="info-content">
                          <div className="info-title">Próxima Cita Programada</div>
                          <div className="info-value">
                            {new Date(createdDiagnostic.nextAppointment).toLocaleDateString('es-ES', {
                              weekday: 'long',
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    {createdDiagnostic.prescription && (
                      <div className="info-card prescription">
                        <div className="info-icon">💊</div>
                        <div className="info-content">
                          <div className="info-title">Prescripción Médica</div>
                          <div className="info-value">{createdDiagnostic.prescription}</div>
                        </div>
                      </div>
                    )}

                    {createdDiagnostic.documents && createdDiagnostic.documents.length > 0 && (
                      <div className="info-card documents">
                        <div className="info-icon">📎</div>
                        <div className="info-content">
                          <div className="info-title">Documentos Adjuntos</div>
                          <div className="info-value">
                            {createdDiagnostic.documents.length} archivo{createdDiagnostic.documents.length !== 1 ? 's' : ''} adjunto{createdDiagnostic.documents.length !== 1 ? 's' : ''}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ID del diagnóstico */}
              <div className="diagnostic-id-section">
                <div className="diagnostic-id">
                  <span>ID del Diagnóstico: </span>
                  <code>{createdDiagnostic.id || createdDiagnostic._id || 'N/A'}</code>
                </div>
              </div>
            </div>
            
            <div className="success-modal-footer">
              <Button
                onClick={handleSuccessModalClose}
                variant="primary"
                className="success-modal-button"
              >
                <span>✓</span>
                Finalizar Consulta
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CrearCitaMedica;