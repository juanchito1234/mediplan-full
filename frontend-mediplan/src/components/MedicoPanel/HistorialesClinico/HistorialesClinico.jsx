import React, { useState, useEffect } from 'react';
import { Card, CardBody, Button, Input } from '../../ui';
import { getUserFromToken } from '../../../utils/jwtUtils';
import './HistorialesClinico.css';

const HistorialesClinico = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [doctorInfo, setDoctorInfo] = useState(null);

  // Estados para selector de pacientes
  const [patients, setPatients] = useState([]);
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patientDemographics, setPatientDemographics] = useState(null);
  const [showPatientSelector, setShowPatientSelector] = useState(false);
  const [patientSearchTerm, setPatientSearchTerm] = useState('');

  // Estados para diagnósticos y citas
  const [patientHistory, setPatientHistory] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [diagnostics, setDiagnostics] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Estados para visualización de documentos
  const [showDocumentsModal, setShowDocumentsModal] = useState(false);
  const [selectedDocuments, setSelectedDocuments] = useState([]);
  const [selectedDiagnostic, setSelectedDiagnostic] = useState(null);
  const [previewDocument, setPreviewDocument] = useState(null);
  const [downloadingFile, setDownloadingFile] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);

  useEffect(() => {
    // Debug: revisar el token y la información del usuario
    const token = localStorage.getItem('userToken');
    console.log('Token in localStorage:', token ? 'EXISTS' : 'NOT FOUND');
    
    if (token) {
      const userInfo = getUserFromToken();
      console.log('Decoded user info:', userInfo);
    }
    
    loadDoctorInfo();
    loadPatients();
  }, []);

  const loadDoctorInfo = async () => {
    try {
      setIsLoading(true);
      const userFromToken = getUserFromToken();
      
      console.log('User info from token:', userFromToken);
      
      if (!userFromToken) {
        setError('No se pudo obtener información del médico. Por favor, inicie sesión nuevamente.');
        return;
      }

      if (userFromToken.role !== 'MEDICO') {
        setError('Solo los médicos pueden acceder a los historiales clínicos.');
        return;
      }

      // Obtener token del localStorage
      const token = localStorage.getItem('userToken');
      
      if (!token) {
        setError('Token de autenticación no encontrado. Por favor, inicie sesión nuevamente.');
        return;
      }
      
      console.log('Fetching doctor info for ID:', userFromToken.id);
      
      // Consumir el endpoint para obtener información completa del doctor
  const response = await fetch(`http://localhost:3000/api/v1/users/id/MEDICO/${userFromToken.id}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Response error:', response.status, errorText);
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const doctorData = await response.json();
      
      const formattedDoctorInfo = {
        id: doctorData.id,
        fullname: doctorData.fullname || doctorData.name || 'Médico',
        email: doctorData.email || 'No disponible',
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

  const loadPatients = async () => {
    try {
      setLoadingPatients(true);
      const token = localStorage.getItem('userToken');
      
      if (!token) {
        console.error('Token no encontrado');
        return;
      }

      // Paso 1: Obtener lista de pacientes con datos demográficos y patientHistory
      const response = await fetch(`${import.meta.env.VITE_API_URL}/patients?page=1&limit=50`, {
        method: 'GET',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const patientsData = await response.json();
      console.log('Pacientes demográficos obtenidos:', patientsData);

      // Paso 2: Para cada paciente, obtener información del usuario
      const patientsWithUserData = await Promise.all(
        patientsData.map(async (patient) => {
          try {
            const userResponse = await fetch(`http://localhost:3000/api/v1/users/id/PACIENTE/${patient.userId}`, {
              method: 'GET',
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              }
            });

            if (userResponse.ok) {
              const userData = await userResponse.json();
              
              // Combinar datos del paciente demográfico + datos del usuario
              return {
                // Datos principales del usuario (para mostrar en la lista)
                id: userData.id,
                email: userData.email,
                fullname: userData.fullname,
                status: userData.status,
                role: userData.role,
                age: userData.age,
                phone: userData.phone,
                
                // Datos demográficos adicionales
                patientId: patient.id,
                documentNumber: patient.documentNumber,
                gender: patient.gender,
                address: patient.address,
                state: patient.state,
                
                // Historial médico
                patientHistory: patient.patientHistory,
                patientHistoryId: patient.patientHistory?.id,
                
                // Información médica relevante
                allergies: patient.patientHistory?.allergies,
                chronicDiseases: patient.patientHistory?.chronicDiseases,
                bloodType: patient.patientHistory?.bloodType
              };
            } else {
              console.warn(`No se pudo obtener datos del usuario para paciente ${patient.id}`);
              
              // Fallback: usar solo datos demográficos
              return {
                id: patient.userId, // Usar userId como id principal
                fullname: `Paciente ${patient.documentNumber}`,
                email: 'No disponible',
                status: patient.state,
                role: 'PACIENTE',
                age: patient.age,
                phone: patient.phone,
                
                patientId: patient.id,
                documentNumber: patient.documentNumber,
                gender: patient.gender,
                address: patient.address,
                state: patient.state,
                patientHistory: patient.patientHistory,
                patientHistoryId: patient.patientHistory?.id,
                allergies: patient.patientHistory?.allergies,
                chronicDiseases: patient.patientHistory?.chronicDiseases,
                bloodType: patient.patientHistory?.bloodType
              };
            }
          } catch (userError) {
            console.error(`Error obteniendo usuario para paciente ${patient.id}:`, userError);
            
            // Fallback en caso de error
            return {
              id: patient.userId,
              fullname: `Paciente ${patient.documentNumber}`,
              email: 'Error al cargar',
              status: patient.state,
              role: 'PACIENTE',
              age: patient.age,
              phone: patient.phone,
              
              patientId: patient.id,
              documentNumber: patient.documentNumber,
              gender: patient.gender,
              address: patient.address,
              state: patient.state,
              patientHistory: patient.patientHistory,
              patientHistoryId: patient.patientHistory?.id,
              allergies: patient.patientHistory?.allergies,
              chronicDiseases: patient.patientHistory?.chronicDiseases,
              bloodType: patient.patientHistory?.bloodType
            };
          }
        })
      );

      console.log('Pacientes con datos de usuario combinados:', patientsWithUserData);
      setPatients(patientsWithUserData || []);
      
    } catch (error) {
      console.error('Error al cargar pacientes:', error);
      setError('Error al cargar la lista de pacientes');
    } finally {
      setLoadingPatients(false);
    }
  };

  const handlePatientSelect = async (patient) => {
    setSelectedPatient(patient);
    setShowPatientSelector(false);
    setPatientSearchTerm('');
    setError(null);

    try {
      setLoadingHistory(true);
      const token = localStorage.getItem('userToken');
      
      if (!token) {
        throw new Error('Token de autenticación no encontrado');
      }

      console.log('Paso 1: Paciente seleccionado:', patient);
      
      // Establecer datos demográficos del paciente
      setPatientDemographics({
        id: patient.patientId,
        userId: patient.id,
        fullName: patient.fullname,
        age: patient.age,
        documentNumber: patient.documentNumber,
        gender: patient.gender,
        phone: patient.phone,
        address: patient.address
      });

      if (!patient.patientId) {
        throw new Error('No se pudo obtener el ID del paciente');
      }

      console.log('Paso 2: Consultando historial del paciente:', patient.patientId);
      
      // Paso 1: Obtener el historial del paciente
      const historyResponse = await fetch(`${import.meta.env.VITE_API_URL}/patients/history/${patient.patientId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!historyResponse.ok) {
        throw new Error(`Error al obtener historial del paciente: ${historyResponse.status} ${historyResponse.statusText}`);
      }

      const historyData = await historyResponse.json();
      console.log('Historial obtenido:', historyData);
      setPatientHistory(historyData);
      
      if (!historyData.id) {
        throw new Error('No se pudo obtener el ID del historial médico');
      }

      console.log('Paso 3: Consultando citas usando historyId:', historyData.id);
      
      // Paso 2: Obtener citas con diagnósticos usando el historyId
      const appointmentsResponse = await fetch(`${import.meta.env.VITE_API_URL}/diagnostics/appointments/history/${historyData.id}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!appointmentsResponse.ok) {
        throw new Error(`Error al obtener citas: ${appointmentsResponse.status} ${appointmentsResponse.statusText}`);
      }

      const appointmentsData = await appointmentsResponse.json();
      console.log('Citas obtenidas:', appointmentsData);
      setAppointments(appointmentsData);

      console.log('Paso 4: Consultando diagnósticos usando historyId:', historyData.id);
      
      // Paso 3: Obtener todos los diagnósticos usando el historyId
      const diagnosticsResponse = await fetch(`${import.meta.env.VITE_API_URL}/diagnostics/history/${historyData.id}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!diagnosticsResponse.ok) {
        throw new Error(`Error al obtener diagnósticos: ${diagnosticsResponse.status} ${diagnosticsResponse.statusText}`);
      }

      const diagnosticsData = await diagnosticsResponse.json();
      console.log('Diagnósticos obtenidos:', diagnosticsData);
      
      // Extraer datos del response (puede venir con wrapper)
      const diagnosticsList = diagnosticsData.data || diagnosticsData;
      setDiagnostics(diagnosticsList);

      console.log('Proceso completado exitosamente.');
      console.log('- Historial:', historyData);
      console.log('- Citas:', appointmentsData.length);
      console.log('- Diagnósticos:', diagnosticsList.length);

    } catch (error) {
      console.error('Error al obtener historia clínica del paciente:', error);
      setError(`No se pudo obtener la historia clínica del paciente: ${error.message}`);
      setPatientHistory(null);
      setAppointments([]);
      setDiagnostics([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Función para obtener los diagnósticos de una cita específica
  const getDiagnosticsForAppointment = (appointmentId) => {
    return diagnostics.filter(diagnostic => diagnostic.appointmentId === appointmentId);
  };

  // Función para agrupar las citas con sus diagnósticos
  const getAppointmentsWithDiagnostics = () => {
    return appointments.map(appointment => ({
      ...appointment,
      diagnostics: getDiagnosticsForAppointment(appointment.id)
    }));
  };

  // Funciones para manejo de documentos
  const handleViewDocuments = async (diagnostic) => {
    try {
      setSelectedDiagnostic(diagnostic);
      setShowDocumentsModal(true);
      
      const token = localStorage.getItem('userToken');
      
      if (!token) {
        throw new Error('Token de autenticación no encontrado');
      }

      // Obtener documentos del diagnóstico
      const response = await fetch(`${import.meta.env.VITE_API_URL}/documents/diagnostic/${diagnostic.id}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Error al obtener documentos: ${response.status} ${response.statusText}`);
      }

      const documentsData = await response.json();
      console.log('Documentos obtenidos:', documentsData);
      
      // Los documentos vienen directamente como array
      setSelectedDocuments(documentsData || []);
      
    } catch (error) {
      console.error('Error al obtener documentos del diagnóstico:', error);
      setSelectedDocuments([]);
      alert('Error al cargar los documentos: ' + error.message);
    }
  };

  const handleDownloadDocument = async (documentFile) => {
    try {
      setDownloadingFile(documentFile.id);
      const token = localStorage.getItem('userToken');
      
      const response = await fetch(`${import.meta.env.VITE_API_URL}/documents/download/${documentFile.id}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Error al descargar el archivo');
      }

      // Crear blob y descargar
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = documentFile.filename || `documento_${documentFile.id}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

    } catch (error) {
      console.error('Error al descargar documento:', error);
      alert('Error al descargar el documento: ' + error.message);
    } finally {
      setDownloadingFile(null);
    }
  };

  const handleDeleteDocument = async (documentFile) => {
    try {
      const confirmDelete = window.confirm(`¿Está seguro de que desea eliminar el documento "${documentFile.filename}"? Esta acción no se puede deshacer.`);
      if (!confirmDelete) return;
      const token = localStorage.getItem('userToken');
      const response = await fetch(`${import.meta.env.VITE_API_URL}/documents/${documentFile.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) {
        throw new Error('Error al eliminar el documento');
      }
      // Refrescar la lista de documentos
      handleViewDocuments(selectedDiagnostic);
    } catch (error) {
      console.error('Error al eliminar documento:', error);
      alert('Error al eliminar el documento: ' + error.message);
    }
  };

  const handlePreviewDocument = async (documentFile) => {
    setPreviewDocument(documentFile);
    setPreviewLoading(false);
    setPreviewError(null);
    setImagePreviewUrl(null);

    // Si es imagen, cargar como blob
    if (isImageFile(documentFile.filename)) {
      try {
        setPreviewLoading(true);
        const token = localStorage.getItem('userToken');
        const response = await fetch(`${import.meta.env.VITE_API_URL}/documents/download/${documentFile.id}`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (!response.ok) {
          throw new Error(`Error ${response.status}`);
        }

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        setImagePreviewUrl(url);
        setPreviewLoading(false);
      } catch (error) {
        console.error('Error cargando imagen:', error);
        setPreviewLoading(false);
        setPreviewError('No se pudo cargar la imagen: ' + error.message);
      }
    }
  };

  const handleClosePreview = () => {
    setPreviewDocument(null);
    setPreviewLoading(false);
    setPreviewError(null);
    if (imagePreviewUrl) {
      window.URL.revokeObjectURL(imagePreviewUrl);
      setImagePreviewUrl(null);
    }
  };

  const getDocumentIcon = (filename) => {
    const extension = (filename || '').split('.').pop()?.toLowerCase() || '';
    switch (extension) {
      case 'pdf':
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14,2 14,8 20,8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
            <polyline points="10,9 9,9 8,9"/>
          </svg>
        );
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'gif':
      case 'bmp':
      case 'webp':
      case 'svg':
      case 'tiff':
      case 'tif':
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
            <circle cx="9" cy="9" r="2"/>
            <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>
          </svg>
        );
      case 'mp4':
      case 'webm':
      case 'ogg':
      case 'avi':
      case 'mov':
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="23 7 16 12 23 17 23 7"/>
            <rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>
          </svg>
        );
      case 'mp3':
      case 'wav':
      case 'aac':
      case 'm4a':
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
            <path d="m19.07 4.93-1.41 1.41C19.1 7.79 20 9.79 20 12s-.9 4.21-2.34 5.66l1.41 1.41C20.88 17.26 22 14.76 22 12s-1.12-5.26-2.93-7.07z"/>
          </svg>
        );
      case 'txt':
      case 'md':
      case 'json':
      case 'xml':
      case 'csv':
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14,2 14,8 20,8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
            <polyline points="10,9 9,9 8,9"/>
          </svg>
        );
      case 'doc':
      case 'docx':
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14,2 14,8 20,8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
          </svg>
        );
      case 'xls':
      case 'xlsx':
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14,2 14,8 20,8"/>
            <rect x="8" y="12" width="8" height="7"/>
            <line x1="8" y1="12" x2="16" y2="19"/>
            <line x1="16" y1="12" x2="8" y2="19"/>
          </svg>
        );
      default:
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14,2 14,8 20,8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
            <polyline points="10,9 9,9 8,9"/>
          </svg>
        );
    }
  };

  const isImageFile = (filename) => {
    const extension = (filename || '').split('.').pop()?.toLowerCase() || '';
    return ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg', 'tiff', 'tif'].includes(extension);
  };

  const isPdfFile = (filename) => {
    return (filename || '').split('.').pop()?.toLowerCase() === 'pdf';
  };

  const isTextFile = (filename) => {
    const extension = (filename || '').split('.').pop()?.toLowerCase() || '';
    return ['txt', 'md', 'json', 'xml', 'csv'].includes(extension);
  };

  const isVideoFile = (filename) => {
    const extension = (filename || '').split('.').pop()?.toLowerCase() || '';
    return ['mp4', 'webm', 'ogg', 'avi', 'mov'].includes(extension);
  };

  const isAudioFile = (filename) => {
    const extension = (filename || '').split('.').pop()?.toLowerCase() || '';
    return ['mp3', 'wav', 'ogg', 'aac', 'm4a'].includes(extension);
  };

  const canPreview = (filename) => {
    return isImageFile(filename) || isPdfFile(filename) || isTextFile(filename) || isVideoFile(filename) || isAudioFile(filename);
  };

  const openPatientSelector = () => {
    setShowPatientSelector(true);
    setPatientSearchTerm('');
  };

  const closePatientSelector = () => {
    setShowPatientSelector(false);
    setPatientSearchTerm('');
  };

  const filteredPatients = patients.filter(patient => {
    if (!patientSearchTerm) return true;
    
    const searchTerm = patientSearchTerm.toLowerCase();
    const fullName = patient.fullname?.toLowerCase() || '';
    const email = patient.email?.toLowerCase() || '';
    const id = patient.id?.toLowerCase() || '';
    
    return fullName.includes(searchTerm) || 
           email.includes(searchTerm) || 
           id.includes(searchTerm);
  });

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!doctorInfo && !error) {
    return (
      <div className="historiales-clinicos">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Cargando información del médico...</p>
        </div>
      </div>
    );
  }

  if (error && !doctorInfo) {
    return (
      <div className="historiales-clinicos">
        <div className="error-container">
          <div className="error-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
          </div>
          <h2>Error de Autenticación</h2>
          <p>{error}</p>
          <Button onClick={() => window.location.reload()}>
            Reintentar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="historiales-clinicos">
      <div className="historiales-header">
        <div className="header-content">
          <h1>Historiales Clínicos</h1>
          <p>Consulte el historial médico y diagnósticos de sus pacientes</p>
        </div>

        {doctorInfo && (
          <div className="doctor-info-card">
            <div className="doctor-avatar">
              <div className="avatar-circle">
                {doctorInfo.fullname?.charAt(0).toUpperCase() || 'M'}
              </div>
            </div>
            <div className="doctor-details">
              <h3>Dr. {doctorInfo.fullname}</h3>
              <p>{doctorInfo.specialty}</p>
              <p>Lic. {doctorInfo.license}</p>
              <small>ID: {doctorInfo.id}</small>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="alert alert-error">
          <span className="alert-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
          </span>
          <div className="alert-content">
            <strong>Error:</strong>
            <p>{error}</p>
          </div>
        </div>
      )}

      <Card className="patient-selector-card">
        <CardBody>
          <div className="selector-section">
            <h2>Seleccionar Paciente</h2>
            <div className="patient-selector">
              <div className="selector-field" onClick={openPatientSelector}>
                {selectedPatient ? (
                  <div className="selected-patient-info">
                    <div className="patient-avatar">
                      {selectedPatient.fullname?.charAt(0).toUpperCase() || 'P'}
                    </div>
                    <div className="patient-details">
                      <span className="patient-name">{selectedPatient.fullname}</span>
                      <span className="patient-email">{selectedPatient.email}</span>
                    </div>
                  </div>
                ) : (
                  <div className="selector-placeholder">
                    <span>Seleccionar Paciente</span>
                  </div>
                )}
                <div className="selector-arrow">▼</div>
              </div>
              {loadingPatients && (
                <div className="selector-loading">
                  <div className="mini-spinner"></div>
                  <span>Cargando pacientes...</span>
                </div>
              )}
              <small className="form-help">
                Seleccione el paciente para consultar su historial médico
              </small>
            </div>
          </div>
        </CardBody>
      </Card>

      {selectedPatient && (
        <div className="medical-history-section">
          <div className="section-header">
            <h2>Historia Clínica</h2>
            <div className="patient-info-summary">
              <strong>{selectedPatient.fullname}</strong>
              {patientDemographics && (
                <>
                  <span>• Edad: {patientDemographics.age} años</span>
                  <span>• Documento: {patientDemographics.documentNumber}</span>
                  <span>• Género: {patientDemographics.gender}</span>
                </>
              )}
            </div>
          </div>

          {/* Información del historial médico */}
          {patientHistory && (
            <Card className="patient-history-info">
              <CardBody>
                <div className="section-title">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5l11 11z"/>
                  </svg>
                  <h3>Información Médica General</h3>
                </div>
                <div className="medical-info-grid">
                  <div className="medical-field">
                    <div className="field-label">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10"/>
                        <line x1="12" y1="8" x2="12" y2="12"/>
                        <line x1="12" y1="16" x2="12.01" y2="16"/>
                      </svg>
                      <strong>Alergias</strong>
                    </div>
                    <span>{patientHistory.allergies || 'No registradas'}</span>
                  </div>
                  <div className="medical-field">
                    <div className="field-label">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
                      </svg>
                      <strong>Enfermedades Crónicas</strong>
                    </div>
                    <span>{patientHistory.chronicDiseases || 'No registradas'}</span>
                  </div>
                  <div className="medical-field">
                    <div className="field-label">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                      </svg>
                      <strong>Tipo de Sangre</strong>
                    </div>
                    <span>{patientHistory.bloodType || 'No registrado'}</span>
                  </div>
                </div>
              </CardBody>
            </Card>
          )}

          {loadingHistory ? (
            <div className="loading-container">
              <div className="spinner"></div>
              <p>Cargando historia clínica del paciente...</p>
            </div>
          ) : appointments.length > 0 ? (
            <div className="appointments-section">
              <div className="section-title">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                  <line x1="16" y1="2" x2="16" y2="6"/>
                  <line x1="8" y1="2" x2="8" y2="6"/>
                  <line x1="3" y1="10" x2="21" y2="10"/>
                </svg>
                <h3>Citas Médicas ({appointments.length})</h3>
              </div>
              <div className="appointments-list">
                {getAppointmentsWithDiagnostics().map((appointment) => (
                  <Card key={appointment.id} className="appointment-card">
                    <CardBody>
                      {/* Header de la cita */}
                      <div className="appointment-header">
                        <div className="appointment-title-section">
                          <h4 className="appointment-reason">{appointment.reason}</h4>
                          <div className="appointment-date">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <circle cx="12" cy="12" r="10"/>
                              <polyline points="12,6 12,12 16,14"/>
                            </svg>
                            {formatDateTime(appointment.appointmentDate)}
                          </div>
                        </div>
                        <div className="appointment-status">
                          <span className={`status-badge status-${appointment.status.toLowerCase()}`}>
                            {appointment.status}
                          </span>
                        </div>
                      </div>

                      {/* Información de la cita */}
                      <div className="appointment-info">
                        {appointment.notes && (
                          <div className="appointment-field">
                            <div className="field-label">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                                <polyline points="14,2 14,8 20,8"/>
                                <line x1="16" y1="13" x2="8" y2="13"/>
                                <line x1="16" y1="17" x2="8" y2="17"/>
                                <polyline points="10,9 9,9 8,9"/>
                              </svg>
                              <strong>Notas</strong>
                            </div>
                            <p>{appointment.notes}</p>
                          </div>
                        )}
                        <div className="appointment-metadata">
                          <div className="metadata-item">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                            </svg>
                            <small>ID: {appointment.id}</small>
                          </div>
                          <div className="metadata-item">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <circle cx="12" cy="12" r="10"/>
                              <polyline points="12,6 12,12 16,14"/>
                            </svg>
                            <small>Creada: {formatDateTime(appointment.createdAt)}</small>
                          </div>
                        </div>
                      </div>

                      {/* Diagnósticos de esta cita */}
                      {appointment.diagnostics && appointment.diagnostics.length > 0 ? (
                        <div className="diagnostics-in-appointment">
                          <div className="section-title">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
                            </svg>
                            <h5>Diagnósticos ({appointment.diagnostics.length})</h5>
                          </div>
                          <div className="diagnostics-nested-list">
                            {appointment.diagnostics.map((diagnostic) => (
                              <Card key={diagnostic.id} className="diagnostic-nested-card">
                                <CardBody>
                                  <div className="diagnostic-header">
                                    <h6 className="diagnostic-title">{diagnostic.title}</h6>
                                    <div className="diagnostic-date">
                                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                                        <line x1="16" y1="2" x2="16" y2="6"/>
                                        <line x1="8" y1="2" x2="8" y2="6"/>
                                        <line x1="3" y1="10" x2="21" y2="10"/>
                                      </svg>
                                      {formatDate(diagnostic.diagnosticDate)}
                                    </div>
                                  </div>

                                  <div className="diagnostic-content">
                                    <div className="diagnostic-field">
                                      <div className="field-label">
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                          <path d="M9 11H1v3h8v3l3-4-3-4v2z"/>
                                          <path d="M22 12h-6"/>
                                        </svg>
                                        <strong>Diagnóstico</strong>
                                      </div>
                                      <p>{diagnostic.diagnosis}</p>
                                    </div>

                                    {diagnostic.symptoms && (
                                      <div className="diagnostic-field">
                                        <div className="field-label">
                                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <circle cx="12" cy="12" r="10"/>
                                            <line x1="12" y1="8" x2="12" y2="12"/>
                                            <line x1="12" y1="16" x2="12.01" y2="16"/>
                                          </svg>
                                          <strong>Síntomas</strong>
                                        </div>
                                        <p>{diagnostic.symptoms}</p>
                                      </div>
                                    )}

                                    {diagnostic.treatment && (
                                      <div className="diagnostic-field">
                                        <div className="field-label">
                                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
                                          </svg>
                                          <strong>Tratamiento</strong>
                                        </div>
                                        <p>{diagnostic.treatment}</p>
                                      </div>
                                    )}

                                    {diagnostic.observations && (
                                      <div className="diagnostic-field">
                                        <div className="field-label">
                                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                                            <circle cx="12" cy="12" r="3"/>
                                          </svg>
                                          <strong>Observaciones</strong>
                                        </div>
                                        <p>{diagnostic.observations}</p>
                                      </div>
                                    )}

                                    {diagnostic.nextAppointment && (
                                      <div className="diagnostic-field">
                                        <div className="field-label">
                                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                                            <line x1="16" y1="2" x2="16" y2="6"/>
                                            <line x1="8" y1="2" x2="8" y2="6"/>
                                            <line x1="3" y1="10" x2="21" y2="10"/>
                                          </svg>
                                          <strong>Próxima cita</strong>
                                        </div>
                                        <p>{formatDate(diagnostic.nextAppointment)}</p>
                                      </div>
                                    )}
                                  </div>

                                  <div className="diagnostic-footer">
                                    <div className="doctor-info">
                                      {diagnostic.doctor ? (
                                        <>
                                          <strong>Dr. {diagnostic.doctor.fullname || 'Doctor no encontrado'}</strong>
                                          <small>{diagnostic.doctor.email}</small>
                                        </>
                                      ) : (
                                        <small>Información del doctor no disponible</small>
                                      )}
                                    </div>

                                    {/* Siempre mostrar el botón de documentos */}
                                    <div className="documents-info">
                                      <button 
                                        className="documents-button"
                                        onClick={() => handleViewDocuments(diagnostic)}
                                        title="Ver documentos adjuntos"
                                      >
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                                          <polyline points="14,2 14,8 20,8"/>
                                          <line x1="16" y1="13" x2="8" y2="13"/>
                                          <line x1="16" y1="17" x2="8" y2="17"/>
                                          <polyline points="10,9 9,9 8,9"/>
                                        </svg>
                                        <span className="documents-count">
                                          Ver documentos
                                        </span>
                                      </button>
                                    </div>
                                  </div>

                                  <div className="diagnostic-metadata">
                                    <small>
                                      ID: {diagnostic.id} • 
                                      Creado: {formatDateTime(diagnostic.createdAt)}
                                      {diagnostic.updatedAt !== diagnostic.createdAt && (
                                        <span> • Actualizado: {formatDateTime(diagnostic.updatedAt)}</span>
                                      )}
                                    </small>
                                  </div>
                                </CardBody>
                              </Card>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="no-diagnostics-message">
                          <div className="no-data-icon">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                              <polyline points="14,2 14,8 20,8"/>
                              <line x1="16" y1="13" x2="8" y2="13"/>
                              <line x1="16" y1="17" x2="8" y2="17"/>
                              <polyline points="10,9 9,9 8,9"/>
                            </svg>
                          </div>
                          <p>No hay diagnósticos registrados para esta cita</p>
                        </div>
                      )}
                    </CardBody>
                  </Card>
                ))}
              </div>
            </div>
          ) : (
            <div className="no-diagnostics">
              <div className="no-data-icon">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14,2 14,8 20,8"/>
                  <line x1="16" y1="13" x2="8" y2="13"/>
                  <line x1="16" y1="17" x2="8" y2="17"/>
                  <polyline points="10,9 9,9 8,9"/>
                </svg>
              </div>
              <h3>Sin citas registradas</h3>
              <p>Este paciente aún no tiene citas médicas en su historial.</p>
            </div>
          )}
        </div>
      )}

      {/* Modal Selector de Pacientes */}
      {showPatientSelector && (
        <div className="patient-selector-modal">
          <div className="modal-overlay" onClick={closePatientSelector}></div>
          <div className="modal-content">
            <div className="modal-header">
              <h3>Seleccionar Paciente</h3>
              <button className="modal-close" onClick={closePatientSelector}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="search-section">
                <Input
                  type="text"
                  placeholder="Buscar por nombre, email o ID..."
                  value={patientSearchTerm}
                  onChange={(e) => setPatientSearchTerm(e.target.value)}
                  className="search-input"
                />
              </div>
              <div className="patients-list">
                {loadingPatients ? (
                  <div className="loading-patients">
                    <div className="spinner"></div>
                    <p>Cargando pacientes...</p>
                  </div>
                ) : filteredPatients.length > 0 ? (
                  filteredPatients.map((patient) => (
                    <div
                      key={patient.id}
                      className="patient-item"
                      onClick={() => handlePatientSelect(patient)}
                    >
                      <div className="patient-avatar">
                        {patient.fullname?.charAt(0).toUpperCase() || 'P'}
                      </div>
                      <div className="patient-info">
                        <div className="patient-name">{patient.fullname}</div>
                        <div className="patient-email">{patient.email}</div>
                        <div className="patient-id">ID: {patient.id}</div>
                      </div>
                      <div className="select-indicator">
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="no-patients">
                    <p>No se encontraron pacientes</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal para visualizar documentos */}
      {showDocumentsModal && (
        <div className="documents-modal">
          <div className="modal-overlay" onClick={() => setShowDocumentsModal(false)}></div>
          <div className="documents-modal-content">
            <div className="modal-header">
              <h3>Documentos del Diagnóstico</h3>
              <button 
                className="modal-close"
                onClick={() => setShowDocumentsModal(false)}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
            <div className="modal-body">
              {selectedDiagnostic && (
                <div className="diagnostic-summary">
                  <h4>{selectedDiagnostic.title}</h4>
                  <p>{formatDate(selectedDiagnostic.createdAt)} - Dr. {selectedDiagnostic.doctor?.fullname || 'Doctor no encontrado'}</p>
                </div>
              )}
              
              {selectedDocuments.length > 0 ? (
                <div className="documents-grid">
                  {selectedDocuments.map((documentFile) => (
                    <div key={documentFile.id} className="document-card">
                      <div className="document-preview">
                        {isImageFile(documentFile.filename) ? (
                          <img 
                            src={`${import.meta.env.VITE_API_URL}/documents/download/${documentFile.id}`}
                            alt={documentFile.filename}
                            className="document-image-preview"
                            onClick={() => handlePreviewDocument(documentFile)}
                            style={{
                              width: '100%',
                              height: '200px',
                              objectFit: 'cover',
                              cursor: 'pointer',
                              filter: 'none' // <- Quita el filtro borroso
                            }}
                          />
                        ) : (
                          <div className="document-file-preview">
                            <span className="document-icon">
                              {getDocumentIcon(documentFile.filename)}
                            </span>
                            <p className="document-type">
                              {documentFile.fileType?.toUpperCase() || documentFile.filename?.split('.').pop()?.toUpperCase() || 'ARCHIVO'}
                            </p>
                          </div>
                        )}
                      </div>
                      
                      <div className="document-info">
                        <h5 className="document-name" title={documentFile.filename}>
                          {documentFile.filename}
                        </h5>
                        <p className="document-size">
                          {documentFile.fileSize ? `${(documentFile.fileSize / 1024 / 1024).toFixed(2)} MB` : 'Tamaño desconocido'}
                        </p>
                        <p className="document-type-info">
                          Tipo: {documentFile.mimeType || 'No especificado'}
                        </p>
                      </div>
                      
                      <div className="document-actions">
                        {canPreview(documentFile.filename) && (
                          <button 
                            className="btn-preview"
                            onClick={() => handlePreviewDocument(documentFile)}
                            title={
                              isImageFile(documentFile.filename) ? "Previsualizar imagen" :
                              isPdfFile(documentFile.filename) ? "Ver PDF" :
                              isVideoFile(documentFile.filename) ? "Reproducir video" :
                              isAudioFile(documentFile.filename) ? "Reproducir audio" :
                              "Previsualizar archivo"
                            }
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                              <circle cx="12" cy="12" r="3"/>
                            </svg>
                            {
                              isImageFile(documentFile.filename) ? "Ver imagen" :
                              isPdfFile(documentFile.filename) ? "Ver PDF" :
                              isVideoFile(documentFile.filename) ? "Ver video" :
                              isAudioFile(documentFile.filename) ? "Reproducir" :
                              "Previsualizar"
                            }
                          </button>
                        )}
                        
                        <button 
                          className="btn-download"
                          onClick={() => handleDownloadDocument(documentFile)}
                          disabled={downloadingFile === documentFile.id}
                          title="Descargar"
                        >
                          {downloadingFile === documentFile.id ? (
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="spinning">
                              <line x1="12" y1="2" x2="12" y2="6"/>
                              <line x1="12" y1="18" x2="12" y2="22"/>
                              <line x1="4.93" y1="4.93" x2="7.76" y2="7.76"/>
                              <line x1="16.24" y1="16.24" x2="19.07" y2="19.07"/>
                              <line x1="2" y1="12" x2="6" y2="12"/>
                              <line x1="18" y1="12" x2="22" y2="12"/>
                              <line x1="4.93" y1="19.07" x2="7.76" y2="16.24"/>
                              <line x1="16.24" y1="7.76" x2="19.07" y2="4.93"/>
                            </svg>
                          ) : (
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                              <polyline points="7,10 12,15 17,10"/>
                              <line x1="12" y1="15" x2="12" y2="3"/>
                            </svg>
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="no-documents">
                  <p>No hay documentos adjuntos en este diagnóstico.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal de preview de documentos */}
      {previewDocument && (
        <div className="preview-modal">
          <div className="modal-overlay" onClick={handleClosePreview}></div>
          <div className="preview-modal-content">
            <div className="modal-header">
              <h3>{previewDocument.filename}</h3>
              <div className="preview-info">
                <span className="file-size">
                  {previewDocument.fileSize ? `${(previewDocument.fileSize / 1024 / 1024).toFixed(2)} MB` : ''}
                </span>
                <span className="file-type">
                  {previewDocument.fileType?.toUpperCase() || previewDocument.mimeType}
                </span>
              </div>
              <div className="preview-actions">
                <button 
                  className="btn-download"
                  onClick={() => handleDownloadDocument(previewDocument)}
                  title="Descargar archivo"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="7,10 12,15 17,10"/>
                    <line x1="12" y1="15" x2="12" y2="3"/>
                  </svg>
                  Descargar
                </button>

                <button
                  className= "btn-delete"
                  onClick={handleDeleteDocument}
                  title="Eliminar documento"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6"/>
                    <path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6m5 0V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/>
                  </svg>
                  Eliminar
                </button>

                <button 
                  className="modal-close"
                  onClick={handleClosePreview}
                  title="Cerrar"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"/>
                    <line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              </div>
            </div>
            <div className="preview-body">
              {previewLoading ? (
                <div className="preview-loading">
                  <div className="spinner"></div>
                  <p>Cargando vista previa...</p>
                </div>
              ) : previewError ? (
                <div className="preview-error">
                  <div className="error-icon">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10"/>
                      <line x1="12" y1="8" x2="12" y2="12"/>
                      <line x1="12" y1="16" x2="12.01" y2="16"/>
                    </svg>
                  </div>
                  <h4>Error al cargar la vista previa</h4>
                  <p>{previewError}</p>
                  <button 
                    className="btn-primary"
                    onClick={() => handleDownloadDocument(previewDocument)}
                  >
                    Descargar archivo
                  </button>
                </div>
              ) : isImageFile(previewDocument.filename) ? (
                <div className="preview-image-container">
                  {previewLoading && (
                    <div className="preview-loading">
                      <div className="spinner"></div>
                      <p>Cargando imagen...</p>
                    </div>
                  )}
                  {imagePreviewUrl && (
                    <img 
                      src={imagePreviewUrl}
                      alt={previewDocument.filename}
                      className="preview-image"
                      style={{
                        display: previewLoading ? 'none' : 'block',
                        filter: 'none', // <- Quita el filtro borroso
                        width: '100%',
                        maxHeight: '600px',
                        objectFit: 'contain'
                      }}
                    />
                  )}
                </div>
              ) : isPdfFile(previewDocument.filename) ? (
                <div className="preview-pdf-container">
                  <iframe
                    src={`${import.meta.env.VITE_API_URL}/documents/download/${previewDocument.id}`}
                    className="preview-pdf"
                    title={previewDocument.filename}
                    onLoad={() => setPreviewLoading(false)}
                    onError={() => {
                      setPreviewLoading(false);
                      setPreviewError('No se pudo cargar el PDF');
                    }}
                  />
                </div>
              ) : isVideoFile(previewDocument.filename) ? (
                <div className="preview-video-container">
                  <video 
                    controls
                    className="preview-video"
                    onLoadedData={() => setPreviewLoading(false)}
                    onError={() => {
                      setPreviewLoading(false);
                      setPreviewError('No se pudo cargar el video');
                    }}
                    onLoadStart={() => setPreviewLoading(true)}
                  >
                    <source 
                      src={`${import.meta.env.VITE_API_URL}/documents/download/${previewDocument.id}`}
                      type={previewDocument.mimeType || `video/${previewDocument.fileType}`}
                    />
                    Tu navegador no soporta la reproducción de video.
                  </video>
                </div>
              ) : isAudioFile(previewDocument.filename) ? (
                <div className="preview-audio-container">
                  <div className="audio-info">
                    <div className="audio-icon">
                      <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                        <path d="m19.07 4.93-1.41 1.41C19.1 7.79 20 9.79 20 12s-.9 4.21-2.34 5.66l1.41 1.41C20.88 17.26 22 14.76 22 12s-1.12-5.26-2.93-7.07z"/>
                        <path d="m15.54 8.46-1.41 1.41C14.59 10.33 15 11.13 15 12s-.41 1.67-.87 2.13l1.41 1.41C16.17 14.91 17 13.53 17 12s-.83-2.91-1.46-3.54z"/>
                      </svg>
                    </div>
                    <h4>{previewDocument.filename}</h4>
                  </div>
                  <audio 
                    controls
                    className="preview-audio"
                    onLoadedData={() => setPreviewLoading(false)}
                    onError={() => {
                      setPreviewLoading(false);
                      setPreviewError('No se pudo cargar el audio');
                    }}
                    onLoadStart={() => setPreviewLoading(true)}
                  >
                    <source 
                      src={`${import.meta.env.VITE_API_URL}/documents/download/${previewDocument.id}`}
                      type={previewDocument.mimeType || `audio/${previewDocument.fileType}`}
                    />
                    Tu navegador no soporta la reproducción de audio.
                  </audio>
                </div>
              ) : isTextFile(previewDocument.filename) ? (
                <div className="preview-text-container">
                  <iframe
                    src={`${import.meta.env.VITE_API_URL}/documents/download/${previewDocument.id}`}
                    className="preview-text"
                    title={previewDocument.filename}
                    onLoad={() => setPreviewLoading(false)}
                    onError={() => {
                      setPreviewLoading(false);
                      setPreviewError('No se pudo cargar el archivo de texto');
                    }}
                  />
                </div>
              ) : (
                <div className="preview-unavailable">
                  <span className="file-icon">{getDocumentIcon(previewDocument.filename)}</span>
                  <h4>Vista previa no disponible</h4>
                  <p>Este tipo de archivo ({previewDocument.fileType || 'desconocido'}) no puede ser previsualizado en el navegador.</p>
                  <div className="file-details">
                    <p><strong>Nombre:</strong> {previewDocument.filename}</p>
                    <p><strong>Tipo:</strong> {previewDocument.mimeType || 'No especificado'}</p>
                    <p><strong>Tamaño:</strong> {previewDocument.fileSize ? `${(previewDocument.fileSize / 1024 / 1024).toFixed(2)} MB` : 'Desconocido'}</p>
                  </div>
                  <button 
                    className="btn-primary"
                    onClick={() => handleDownloadDocument(previewDocument)}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                      <polyline points="7,10 12,15 17,10"/>
                      <line x1="12" y1="15" x2="12" y2="3"/>
                    </svg>
                    Descargar archivo
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HistorialesClinico;