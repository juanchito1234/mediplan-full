import React, { useState } from 'react';
import { Card, CardHeader, CardBody, Button, Input } from '../../ui';
import Icons from '../../ui/Icons';
import './BusquedaAvanzadaPacientes.css';

const BusquedaAvanzadaPacientes = () => {
  const [searchParams, setSearchParams] = useState({
    diagnostic: '',
    dateFrom: '',
    dateTo: '',
    gender: '',
    age: '',
    minAge: '',
    maxAge: ''
  });
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [totalResults, setTotalResults] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [error, setError] = useState(null);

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
      diagnostic: '',
      dateFrom: '',
      dateTo: '',
      gender: '',
      age: '',
      minAge: '',
      maxAge: ''
    });
    setSearchResults([]);
    setTotalResults(0);
    setShowResults(false);
    setError(null);
  };

  // Función para construir query params
  const buildQueryParams = () => {
    const params = new URLSearchParams();
    
    if (searchParams.diagnostic.trim()) {
      params.append('diagnostic', searchParams.diagnostic.trim());
    }
    if (searchParams.dateFrom) {
      params.append('dateFrom', searchParams.dateFrom);
    }
    if (searchParams.dateTo) {
      params.append('dateTo', searchParams.dateTo);
    }
    if (searchParams.gender) {
      params.append('gender', searchParams.gender);
    }
    if (searchParams.age) {
      params.append('age', searchParams.age);
    }
    if (searchParams.minAge) {
      params.append('minAge', searchParams.minAge);
    }
    if (searchParams.maxAge) {
      params.append('maxAge', searchParams.maxAge);
    }

    return params.toString();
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
      
      if (!token) {
        throw new Error('Token de autenticación no encontrado. Por favor, inicia sesión nuevamente.');
      }

      const queryParams = buildQueryParams();
      const url = `http://localhost:3000/api/v1/patients/search/advanced${queryParams ? `?${queryParams}` : ''}`;

      console.log('Realizando búsqueda avanzada:', url);

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (response.ok) {
        const patients = data.patients || data.data || [];
        setSearchResults(patients);
        setTotalResults(data.total || patients.length);
        setShowResults(true);
        
        if (patients.length === 0) {
          setError('No se encontraron pacientes que coincidan con los criterios de búsqueda.');
        }
      } else {
        throw new Error(data.message || `Error ${response.status}: ${response.statusText}`);
      }

    } catch (error) {
      console.error('Error en búsqueda avanzada:', error);
      setError(error.message || 'Error de conexión al servidor.');
      setSearchResults([]);
      setTotalResults(0);
      setShowResults(false);
    } finally {
      setIsSearching(false);
    }
  };

  // Función para ver detalles del paciente
  const handleViewPatient = (patientId) => {
    console.log('Ver detalles del paciente:', patientId);
    // Aquí se podría navegar a la vista de detalles del paciente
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

  // Función para calcular la edad
  const calculateAge = (birthDate) => {
    if (!birthDate) return 'N/A';
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    
    return `${age} años`;
  };

  return (
    <div className="busqueda-avanzada">
      <Card className="busqueda-avanzada__card">
        <CardHeader className="busqueda-avanzada__header">
          <h2 className="busqueda-avanzada__title">
            Búsqueda Avanzada de Pacientes
          </h2>
          <p className="busqueda-avanzada__description">
            Utiliza filtros específicos para encontrar pacientes según criterios médicos
          </p>
        </CardHeader>

        <CardBody className="busqueda-avanzada__body">
          {/* Formulario de búsqueda */}
          <div className="search-form">
            <div className="search-form__section">
              <h4 className="search-form__section-title">Criterios Médicos</h4>
              
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">
                    <Icons.SearchIcon size={16} />
                    Diagnóstico
                  </label>
                  <Input
                    type="text"
                    placeholder="Ej: Fractura de radio distal derecho"
                    value={searchParams.diagnostic}
                    onChange={(e) => handleInputChange('diagnostic', e.target.value)}
                    disabled={isSearching}
                  />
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

            <div className="search-form__section">
              <h4 className="search-form__section-title">Datos Demográficos</h4>
              
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">
                    <Icons.ProfileIcon size={16} />
                    Género
                  </label>
                  <select
                    className="form-select"
                    value={searchParams.gender}
                    onChange={(e) => handleInputChange('gender', e.target.value)}
                    disabled={isSearching}
                  >
                    <option value="">Todos</option>
                    <option value="masculino">Masculino</option>
                    <option value="femenino">Femenino</option>
                    <option value="otro">Otro</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    <Icons.CalendarIcon size={16} />
                    Edad específica
                  </label>
                  <Input
                    type="number"
                    placeholder="Ej: 26"
                    min="0"
                    max="120"
                    value={searchParams.age}
                    onChange={(e) => handleInputChange('age', e.target.value)}
                    disabled={isSearching}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">
                    Edad mínima
                  </label>
                  <Input
                    type="number"
                    placeholder="Ej: 18"
                    min="0"
                    max="120"
                    value={searchParams.minAge}
                    onChange={(e) => handleInputChange('minAge', e.target.value)}
                    disabled={isSearching}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Edad máxima
                  </label>
                  <Input
                    type="number"
                    placeholder="Ej: 65"
                    min="0"
                    max="120"
                    value={searchParams.maxAge}
                    onChange={(e) => handleInputChange('maxAge', e.target.value)}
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
                    Buscar Pacientes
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
                  Total: {totalResults} {totalResults === 1 ? 'paciente encontrado' : 'pacientes encontrados'}
                  {searchResults.length !== totalResults && (
                    <span className="results-pagination"> • Mostrando {searchResults.length}</span>
                  )}
                </span>
              </div>

              {searchResults.length > 0 ? (
                <div className="patients-grid">
                  {searchResults.map((patient, index) => {
                    const patientHistory = patient.patientHistory || {};
                    const medicalRecordsCount = patientHistory.medicalRecords?.length || 0;
                    const appointmentsCount = patientHistory.appointments?.length || 0;
                    
                    return (
                      <div key={patient.id || patient._id || index} className="patient-card">
                        <div className="patient-card__header">
                          <div className="patient-avatar">
                            <Icons.ProfileIcon size={32} />
                            <div className="patient-status">
                              <span className={`status-badge ${patient.state?.toLowerCase() || 'active'}`}>
                                {patient.state || 'ACTIVE'}
                              </span>
                            </div>
                          </div>
                          <div className="patient-info">
                            <h4 className="patient-name">
                              {patient.fullname || patient.fullName || `Paciente ${patient.documentNumber || 'S/N'}`}
                            </h4>
                            <p className="patient-details">
                              <span className="detail-badge">
                                <Icons.CalendarIcon size={12} />
                                {patient.age ? `${patient.age} años` : calculateAge(patient.date_of_birth)}
                              </span>
                              <span className="detail-badge">
                                <Icons.ProfileIcon size={12} />
                                {patient.gender || 'N/A'}
                              </span>
                            </p>
                            <p className="patient-id">
                              <Icons.IdCardIcon size={14} />
                              Documento: {patient.documentNumber || 'N/A'}
                            </p>
                          </div>
                        </div>

                        <div className="patient-card__content">
                          <div className="patient-stats">
                            <div className="stat-item">
                              <Icons.ClipboardIcon size={16} />
                              <div className="stat-info">
                                <span className="stat-number">{medicalRecordsCount}</span>
                                <span className="stat-label">Registros Médicos</span>
                              </div>
                            </div>
                            <div className="stat-item">
                              <Icons.CalendarIcon size={16} />
                              <div className="stat-info">
                                <span className="stat-number">{appointmentsCount}</span>
                                <span className="stat-label">Citas</span>
                              </div>
                            </div>
                          </div>
                          
                          <div className="patient-metadata">
                            <div className="metadata-row">
                              <div className="metadata-item">
                                <span className="metadata-label">
                                  <Icons.CalendarIcon size={14} />
                                  Fecha de Nacimiento:
                                </span>
                                <span className="metadata-value">{formatDate(patient.date_of_birth)}</span>
                              </div>
                            </div>
                            
                            <div className="metadata-row">
                              <div className="metadata-item">
                                <span className="metadata-label">
                                  <Icons.ClockIcon size={14} />
                                  Registrado:
                                </span>
                                <span className="metadata-value">{formatDate(patient.createdAt)}</span>
                              </div>
                            </div>

                            {patient.phone && (
                              <div className="metadata-row">
                                <div className="metadata-item">
                                  <span className="metadata-label">
                                    <Icons.PhoneIcon size={14} />
                                    Teléfono:
                                  </span>
                                  <span className="metadata-value">{patient.phone}</span>
                                </div>
                              </div>
                            )}

                            {patient.address && (
                              <div className="metadata-row">
                                <div className="metadata-item">
                                  <span className="metadata-label">
                                    <Icons.LocationIcon size={14} />
                                    Dirección:
                                  </span>
                                  <span className="metadata-value">{patient.address}</span>
                                </div>
                              </div>
                            )}

                            {patientHistory.bloodType && (
                              <div className="metadata-row">
                                <div className="metadata-item">
                                  <span className="metadata-label">
                                    <Icons.HeartIcon size={14} />
                                    Tipo de Sangre:
                                  </span>
                                  <span className="metadata-value blood-type">{patientHistory.bloodType}</span>
                                </div>
                              </div>
                            )}

                            {patientHistory.allergies && (
                              <div className="metadata-row">
                                <div className="metadata-item">
                                  <span className="metadata-label">
                                    <Icons.AlertIcon size={14} />
                                    Alergias:
                                  </span>
                                  <span className="metadata-value allergies">{patientHistory.allergies}</span>
                                </div>
                              </div>
                            )}

                            {patientHistory.chronicDiseases && (
                              <div className="metadata-row">
                                <div className="metadata-item">
                                  <span className="metadata-label">
                                    <Icons.MedicalIcon size={14} />
                                    Enfermedades Crónicas:
                                  </span>
                                  <span className="metadata-value chronic-diseases">{patientHistory.chronicDiseases}</span>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="patient-card__actions">
                          <Button
                            variant="primary"
                            size="small"
                            onClick={() => handleViewPatient(patient.id)}
                          >
                            <Icons.EyeIcon size={16} />
                            Ver Perfil
                          </Button>
                          <Button
                            variant="outline"
                            size="small"
                            onClick={() => console.log('Ver historial de:', patient.id)}
                          >
                            <Icons.ClipboardIcon size={16} />
                            Historial
                          </Button>
                          <Button
                            variant="outline"
                            size="small"
                            onClick={() => console.log('Crear cita para:', patient.id)}
                          >
                            <Icons.CalendarIcon size={16} />
                            Nueva Cita
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="no-results">
                  <div className="no-results__icon">
                    <Icons.SearchIcon size={64} />
                  </div>
                  <h4>No se encontraron pacientes</h4>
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

export default BusquedaAvanzadaPacientes;