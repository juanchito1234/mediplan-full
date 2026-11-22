import { useState, useEffect, use } from 'react';
import { Card, CardHeader, CardBody, Button, Input, UserDetailModal, UserEditModal } from '../../ui';
import UserForm from '../UserForm/UserForm';
import { toggleUserStatus, getStatusText } from '../../../utils/userStateUtils';
import './GestionPacientes.css';

const GestionPacientes = () => {
  const [pacientes, setPacientes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingPaciente, setEditingPaciente] = useState(null);
  const [error, setError] = useState(null);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 3;
  
  // Detail view state
  const [selectedPaciente, setSelectedPaciente] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  
  // Edit modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [userToEdit, setUserToEdit] = useState(null);

  // ============= EFFECTS =============
  useEffect(() => {
    loadPacientes();
  }, []);

  // Removed obsolete useEffect for editedUser

  // ============= API FUNCTIONS =============

  const loadPacientes = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const token = localStorage.getItem('userToken');
      if (!token) {
        throw new Error('No se encontró token de autenticación');
      }

  const response = await fetch('http://localhost:3000/api/v1/users/role/PACIENTE', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Sesión expirada. Por favor, inicia sesión nuevamente.');
        }
        throw new Error(`Error al cargar pacientes: ${response.status}`);
      }

      const data = await response.json();
      console.log('Pacientes cargados:', data);
      setPacientes(data || []);
    } catch (error) {
      console.error('Error loading pacientes:', error);
      setError(error.message);
      setPacientes([]);
    } finally {
      setIsLoading(false);
    }
  };

  const loadPacienteDetail = async (pacienteId) => {
    try {
      setDetailLoading(true);
      setError(null);

      const token = localStorage.getItem('userToken');
      if (!token) {
        throw new Error('Token de autenticación no encontrado');
      }

  const response = await fetch(`http://localhost:3000/api/v1/users/id/PACIENTE/${pacienteId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Sesión expirada. Por favor, inicia sesión nuevamente.');
        }
        throw new Error(`Error al cargar detalle del paciente: ${response.status}`);
      }

      const data = await response.json();
      console.log('Detalle del paciente:', data);
      setSelectedPaciente(data);

    } catch (error) {
      console.error('Error loading paciente detail:', error);
      setError(error.message);
    } finally {
      setDetailLoading(false);
    }
  };

  // ============= FILTER & HANDLERS =============
  const filteredPacientes = pacientes.filter(paciente => {
    const matchesSearch = paciente.fullname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         paciente.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = selectedStatus === 'all' || paciente.status === selectedStatus;
    return matchesSearch && matchesStatus;
  });

  // ============= PAGINATION =============
  const totalPages = Math.ceil(filteredPacientes.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedPacientes = filteredPacientes.slice(startIndex, endIndex);

    
    // Actualiza los datos del formulario de edición
  // Funciones para el modal de edición
  const handleEditUser = (user) => {
    setUserToEdit(user);
    setShowEditModal(true);
    setShowDetail(false); // Cerrar el modal de detalle si está abierto
  };

  const handleEditSuccess = (updatedUser) => {
    console.log('Usuario actualizado:', updatedUser);
    // Actualizar la lista de pacientes
    setPacientes(prev => 
      prev.map(p => p.id === updatedUser.id ? updatedUser : p)
    );
    setShowEditModal(false);
    setUserToEdit(null);
  };

  const handleCloseEdit = () => {
    setShowEditModal(false);
    setUserToEdit(null);
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handleAddPaciente = () => {
    setShowAddModal(true);
  };

  const handleUserCreated = (userData) => {
    console.log('Nuevo paciente creado:', userData);
    loadPacientes();
  };


  // Removed obsolete handleSave function - now handled by UserEditModal


  const handleViewDetail = (pacienteId) => {
    loadPacienteDetail(pacienteId);
    setShowDetail(true);

  };

  const handleCloseDetail = () => {
    setSelectedPaciente(null);
    setShowDetail(false);
  };

  const handleToggleStatus = async (pacienteId, currentStatus) => {
    await toggleUserStatus(pacienteId, currentStatus, setPacientes, 'paciente');
  };


  // ============= COMPONENTS =============

  const getEdadColor = (edad) => {
    if (!edad) return 'var(--color-text-secondary)';
    if (edad < 18) return 'var(--color-warning)';
    if (edad > 65) return 'var(--color-error)';
    return 'var(--color-success)';
  };

  const PacienteCard = ({ paciente }) => {
    const statusClass = getStatusText(paciente.status);
    
    return (
      <Card variant="default" shadow="medium" className="paciente-card">
        <CardBody className="paciente-card__body">
          <div className="paciente-card__header">
            <div className="paciente-avatar">
              <span className="paciente-initials">
                {paciente.fullname?.split(' ').map(n => n[0]).join('') || 'N/A'}
              </span>
              <div className={`paciente-status paciente-status--${statusClass}`}>
                <div className="status-dot"></div>
              </div>
            </div>
            <div className="paciente-info">
              <h3 className="paciente-name">{paciente.fullname || 'Sin nombre'}</h3>
              <div className="paciente-badges">
                <span className="edad-badge" style={{ color: getEdadColor(paciente.age) }}>
                  {paciente.age ? `${paciente.age} años` : 'Edad no especificada'}
                </span>
                <span className={`status-badge status-badge--${statusClass}`}>
                  {getStatusText(paciente.status)}
                </span>
              </div>
            </div>
          </div>

          <div className="paciente-card__content">
            <div className="paciente-contact">
              <div className="contact-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M4 4H20C21.1 4 22 4.9 22 6V18C22 19.1 21.1 20 20 20H4C2.9 20 2 19.1 2 18V6C2 4.9 2.9 4 4 4Z" stroke="currentColor" strokeWidth="2"/>
                  <polyline points="22,6 12,13 2,6" stroke="currentColor" strokeWidth="2"/>
                </svg>
                <span>{paciente.email}</span>
              </div>
              <div className="contact-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M22 16.92V19.92C22 20.52 21.39 21.07 20.8 20.92C16.93 20.17 13.4 18.32 10.62 15.54C7.85 12.77 6 9.24 5.25 5.37C5.1 4.78 5.65 4.17 6.25 4.17H9.25C9.83 4.17 10.3 4.65 10.35 5.23C10.44 6.39 10.67 7.52 11.02 8.57C11.17 9.04 11.01 9.55 10.64 9.85L9.07 11.1C10.62 14.14 13.86 17.38 16.9 18.93L18.15 17.36C18.45 16.99 18.96 16.83 19.43 16.98C20.48 17.33 21.61 17.56 22.77 17.65C23.35 17.7 23.83 18.17 23.83 18.75L22 16.92Z" stroke="currentColor" strokeWidth="2"/>
                </svg>
                <span>{paciente.phone || 'Sin teléfono'}</span>
              </div>
              <div className="contact-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" stroke="currentColor" strokeWidth="2"/>
                  <line x1="16" y1="2" x2="16" y2="6" stroke="currentColor" strokeWidth="2"/>
                  <line x1="8" y1="2" x2="8" y2="6" stroke="currentColor" strokeWidth="2"/>
                  <line x1="3" y1="10" x2="21" y2="10" stroke="currentColor" strokeWidth="2"/>
                </svg>
                <span>
                  {paciente.date_of_birth 
                    ? `Nacimiento: ${new Date(paciente.date_of_birth).toLocaleDateString()}`
                    : 'Sin fecha de nacimiento'
                  }
                </span>
              </div>
              <div className="contact-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                  <polyline points="12,6 12,12 16,14" stroke="currentColor" strokeWidth="2"/>
                </svg>
                <span>Registrado: {new Date(paciente.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          </div>

          <div className="paciente-card__actions">
            <Button
              variant="outline"
              size="small"
              onClick={() => handleViewDetail(paciente.id)}
              disabled={detailLoading}
              className="action-btn--view"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="2"/>
                <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2"/>
              </svg>
              {detailLoading ? 'Cargando...' : 'Ver Detalle'}
            </Button>
            <Button
              variant={paciente.status === 'ACTIVE' ? 'secondary' : 'success'}
              size="small"
              className={paciente.status === 'ACTIVE' ? 'action-btn--deactivate' : 'action-btn--activate'}
              onClick={() => handleToggleStatus(paciente.id, paciente.status)} // Llama a la función que maneja la activación/desactivación
            >
              {paciente.status === 'ACTIVE' ? 'Desactivar' : 'Activar'}
            </Button>
          </div>
        </CardBody>
      </Card>
    );
  };

  return (
    <div className="gestion-pacientes">
      <div className="admin-content-header">
        <div className="header-content">
          <div className="header-info">
            <h1 className="page-title">Gestión de Pacientes</h1>
            <p className="page-subtitle">
              Administra el registro de pacientes y su información médica
            </p>
          </div>
          <div className="header-actions">
            <Button variant="primary" size="medium" onClick={handleAddPaciente}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="2"/>
              </svg>
              Agregar Paciente
            </Button>
          </div>
        </div>
      </div>

      <div className="gestion-pacientes__content">
        <div className="filters-section">
          <Card variant="default" shadow="small" className="filters-card">
            <CardBody className="filters-body">
              {error && (
                <div className="error-banner">
                  <div className="error-content">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                      <line x1="15" y1="9" x2="9" y2="15" stroke="currentColor" strokeWidth="2"/>
                      <line x1="9" y1="9" x2="15" y2="15" stroke="currentColor" strokeWidth="2"/>
                    </svg>
                    <span>{error}</span>
                  </div>
                  <Button
                    variant="outline"
                    size="small"
                    onClick={loadPacientes}
                  >
                    Reintentar
                  </Button>
                </div>
              )}
              <div className="filters-grid">
                <div className="filter-group">
                  <label className="filter-label">Buscar pacientes</label>
                  <Input
                    type="text"
                    placeholder="Buscar por nombre o email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="search-input"
                  />
                </div>
                <div className="filter-group">
                  <label className="filter-label">Estado</label>
                  <select
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    className="status-select"
                  >
                    <option value="all">Todos los estados</option>
                    <option value="ACTIVE">Activos</option>
                    <option value="PENDING">Pendientes</option>
                    <option value="INACTIVE">Inactivos</option>
                  </select>
                </div>
                <div className="filter-stats">
                  <div className="stat-item">
                    <span className="stat-number">{filteredPacientes.length}</span>
                    <span className="stat-label">Pacientes</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-number">
                      {filteredPacientes.filter(p => p.status === 'ACTIVE').length}
                    </span>
                    <span className="stat-label">Activos</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-number">
                      {filteredPacientes.filter(p => p.status === 'PENDING').length}
                    </span>
                    <span className="stat-label">Pendientes</span>
                  </div>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="pacientes-section">
          {isLoading ? (
            <div className="loading-grid">
              {[...Array(6)].map((_, index) => (
                <Card key={index} className="loading-card">
                  <CardBody className="loading-body">
                    <div className="loading-skeleton">
                      <div className="skeleton-avatar"></div>
                      <div className="skeleton-content">
                        <div className="skeleton-line skeleton-line--title"></div>
                        <div className="skeleton-line skeleton-line--subtitle"></div>
                        <div className="skeleton-line skeleton-line--content"></div>
                      </div>
                    </div>
                  </CardBody>
                </Card>
              ))}
            </div>
          ) : (
            <>
              <div className="pacientes-grid">
                {paginatedPacientes.map((paciente, index) => (
                  <div key={paciente.id} className="paciente-item" style={{animationDelay: `${index * 0.1}s`}}>
                    <PacienteCard paciente={paciente} />
                  </div>
                ))}
              </div>
              
              {/* Componente de paginación */}
              {filteredPacientes.length > itemsPerPage && (
                <div className="pagination-container">
                  <div className="pagination-info">
                    <span>
                      Mostrando {startIndex + 1}-{Math.min(endIndex, filteredPacientes.length)} de {filteredPacientes.length} pacientes
                    </span>
                  </div>
                  <div className="pagination-controls">
                    <Button
                      variant="outline"
                      size="small"
                      onClick={handlePrevPage}
                      disabled={currentPage === 1}
                      className="pagination-btn"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                        <polyline points="15,18 9,12 15,6" stroke="currentColor" strokeWidth="2"/>
                      </svg>
                      Anterior
                    </Button>
                    
                    <div className="pagination-numbers">
                      {[...Array(totalPages)].map((_, index) => {
                        const page = index + 1;
                        return (
                          <button
                            key={page}
                            className={`pagination-number ${currentPage === page ? 'active' : ''}`}
                            onClick={() => handlePageChange(page)}
                          >
                            {page}
                          </button>
                        );
                      })}
                    </div>
                    
                    <Button
                      variant="outline"
                      size="small"
                      onClick={handleNextPage}
                      disabled={currentPage === totalPages}
                      className="pagination-btn"
                    >
                      Siguiente
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                        <polyline points="9,18 15,12 9,6" stroke="currentColor" strokeWidth="2"/>
                      </svg>
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}

          {!isLoading && filteredPacientes.length === 0 && (
            <div className="empty-state">
              <div className="empty-icon">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                  <path d="M16 16S14 14 12 14S8 16 8 16" stroke="currentColor" strokeWidth="2"/>
                  <line x1="9" y1="9" x2="9.01" y2="9" stroke="currentColor" strokeWidth="2"/>
                  <line x1="15" y1="9" x2="15.01" y2="9" stroke="currentColor" strokeWidth="2"/>
                </svg>
              </div>
              <h3 className="empty-title">No se encontraron pacientes</h3>
              <p className="empty-description">
                No hay pacientes que coincidan con los criterios de búsqueda.
                <br />Intenta con otros términos o agrega un nuevo paciente.
              </p>
              <Button variant="primary" size="medium" onClick={handleAddPaciente}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="2"/>
                </svg>
                Agregar Primer Paciente
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Modal de detalle del paciente */}
      <UserDetailModal
        isOpen={showDetail}
        user={selectedPaciente}
        userRole="PACIENTE"
        onClose={handleCloseDetail}
        onEdit={handleEditUser}
        isLoading={detailLoading}
      />

      {/* Modal para editar paciente */}
      <UserEditModal
        isOpen={showEditModal}
        user={userToEdit}
        onClose={handleCloseEdit}
        onSuccess={handleEditSuccess}
      />

      {/* Modal para agregar*/}
      <UserForm
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false); 
        }}
        userRole="PACIENTE"
        onSuccess={handleUserCreated}
      />

    </div>
  );
};

export default GestionPacientes;