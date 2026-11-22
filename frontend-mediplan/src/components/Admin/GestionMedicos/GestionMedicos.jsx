import { useState, useEffect } from 'react';
import { Card, CardHeader, CardBody, Button, Input, UserDetailModal, UserEditModal } from '../../ui';
import UserForm from '../UserForm/UserForm';
import { toggleUserStatus, getStatusText } from '../../../utils/userStateUtils';
import './GestionMedicos.css';

const GestionMedicos = () => {
  const [medicos, setMedicos] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEspecialidad, setSelectedEspecialidad] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingMedico, setEditingMedico] = useState(null);
  const [error, setError] = useState(null);
  const [specialties, setSpecialties] = useState([]);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 3;
  
  // Detail view state
  const [selectedMedico, setSelectedMedico] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  // Edit modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [userToEdit, setUserToEdit] = useState(null);

  // ============= EFFECTS =============
  useEffect(() => {
    loadMedicos();
    loadSpecialties();
  }, []);

  // Removed obsolete useEffect for editedUser


  // ============= API FUNCTIONS =============
  const loadMedicos = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const token = localStorage.getItem('userToken');
      if (!token) {
        throw new Error('No se encontró token de autenticación');
      }

  const response = await fetch('http://localhost:3000/api/v1/users/role/MEDICO', {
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
        throw new Error(`Error al cargar médicos: ${response.status}`);
      }

      const data = await response.json();
      console.log('Médicos cargados:', data);
      setMedicos(data || []);
    } catch (error) {
      console.error('Error loading medicos:', error);
      setError(error.message);
      setMedicos([]);
    } finally {
      setIsLoading(false);
    }
  };

  const loadSpecialties = async () => {
    try {
      const token = localStorage.getItem('userToken');
      if (!token) return;

  const response = await fetch('http://localhost:3000/api/v1/users/specialties', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });

      if (response.ok) {
        const data = await response.json();
        setSpecialties(data || []);
      }
    } catch (error) {
      console.error('Error loading specialties:', error);
    }
  };

  const loadMedicoDetail = async (medicoId) => {
    try {
      setDetailLoading(true);
      setError(null);

      const token = localStorage.getItem('userToken');
      if (!token) {
        throw new Error('Token de autenticación no encontrado');
      }

  const response = await fetch(`http://localhost:3000/api/v1/users/id/MEDICO/${medicoId}`, {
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
        throw new Error(`Error al cargar detalle del médico: ${response.status}`);
      }

      const data = await response.json();
      console.log('Detalle del médico:', data);
      setSelectedMedico(data);
      setShowDetail(true);
    } catch (error) {
      console.error('Error loading medico detail:', error);
      setError(error.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const filteredMedicos = medicos.filter(medico => {
    const matchesSearch = medico.fullname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         medico.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesEspecialidad = selectedEspecialidad === 'all' || 
                               (medico.specialty && medico.specialty.name === selectedEspecialidad);
    return matchesSearch && matchesEspecialidad;
  });

  // ============= PAGINATION =============
  const totalPages = Math.ceil(filteredMedicos.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedMedicos = filteredMedicos.slice(startIndex, endIndex);

  // Funciones para el modal de edición
  const handleEditUser = (user) => {
    setUserToEdit(user);
    setShowEditModal(true);
    setShowDetail(false); // Cerrar el modal de detalle si está abierto
  };

  const handleEditSuccess = (updatedUser) => {
    console.log('Usuario actualizado:', updatedUser);
    // Actualizar la lista de médicos
    setMedicos(prev => 
      prev.map(m => m.id === updatedUser.id ? updatedUser : m)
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

  const handleAddMedico = () => {
    setEditingMedico(null);
    setShowAddModal(true);
  };

  const handleUserCreated = (userData) => {
    // Actualizar la lista de médicos cuando se cree uno nuevo
    console.log('Nuevo médico creado:', userData);
    loadMedicos(); // Recargar la lista desde el servidor
  };

  // Removed obsolete handleSave function - now handled by UserEditModal


  const handleEditMedico = (medico) => {
    setEditingMedico(medico);
    setShowAddModal(true);
  };

  const handleViewDetail = (medicoId) => {
    loadMedicoDetail(medicoId);
  };

  const handleCloseDetail = () => {
    setSelectedMedico(null);
  };

  const handleToggleStatus = async (medicoId, currentStatus) => {
    await toggleUserStatus(medicoId, currentStatus, setMedicos, 'médico');
  };

  const handleEditFromDetail = (medico) => {
    console.log('handleEditFromDetail called, medico:', medico);
    setEditingMedico(medico);
    setShowAddModal(true);
    setSelectedMedico(null);
  };

  const MedicoCard = ({ medico }) => {
    const getStatusText = (status) => {
      switch(status) {
        case 'ACTIVE': return 'activo';
        case 'PENDING': return 'pendiente';
        case 'INACTIVE': return 'inactivo';
        default: return status?.toLowerCase() || 'desconocido';
      }
    };

    const statusClass = getStatusText(medico.status);
    
    return (
      <Card variant="default" shadow="medium" className="medico-card">
        <CardBody className="medico-card__body">
          <div className="medico-card__header">
            <div className="medico-avatar">
              <span className="medico-initials">
                {medico.fullname?.split(' ').map(n => n[0]).join('') || 'M'}
              </span>
              <div className={`medico-status medico-status--${statusClass}`}>
                <div className="status-dot"></div>
              </div>
            </div>
            <div className="medico-info">
              <h3 className="medico-name">{medico.fullname || 'Sin nombre'}</h3>
              <p className="medico-especialidad">
                {medico.specialty?.name || medico.department?.name || 'Sin especialidad'}
              </p>
              <div className="medico-badges">
                <span className="specialty-badge">
                  Licencia: {medico.license_number || 'Pendiente'}
                </span>
                <span className={`status-badge status-badge--${statusClass}`}>
                  {getStatusText(medico.status)}
                </span>
              </div>
            </div>
          </div>

          <div className="medico-card__content">
            <div className="medico-contact">
              <div className="contact-item">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                  <polyline points="22,6 12,13 2,6"/>
                </svg>
                <span>{medico.email}</span>
              </div>
              <div className="contact-item">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                </svg>
                <span>{medico.phone || 'Sin teléfono'}</span>
              </div>
              <div className="contact-item">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                  <line x1="16" y1="2" x2="16" y2="6"/>
                  <line x1="8" y1="2" x2="8" y2="6"/>
                  <line x1="3" y1="10" x2="21" y2="10"/>
                </svg>
                <span>Registrado: {new Date(medico.createdAt).toLocaleDateString('es-ES', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric'
                })}</span>
              </div>
              <div className="contact-item">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/>
                  <polyline points="12,6 12,12 16,14"/>
                </svg>
                <span>Estado: {getStatusText(medico.status)}</span>
              </div>
            </div>
          </div>

          <div className="medico-card__actions">
            <Button
              variant="outline"
              size="small"
              onClick={() => handleViewDetail(medico.id)}
              disabled={detailLoading}
              className="action-btn--view"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
              {detailLoading ? 'Cargando...' : 'Ver Detalle'}
            </Button>
            <Button
              variant={medico.status === 'ACTIVE' ? 'secondary' : 'success'}
              size="small"
              className={medico.status === 'ACTIVE' ? 'action-btn--deactivate' : 'action-btn--activate'}
              onClick={() => handleToggleStatus(medico.id, medico.status)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                {medico.status === 'ACTIVE' ? (
                  <>
                    <circle cx="12" cy="12" r="3"/>
                    <path d="M20.188 10.934c.388.472.812 1.017 1.198 1.566M3.612 13.066c-.388-.472-.812-1.017-1.198-1.566M6.65 17.5c-.57-.606-1.134-1.282-1.65-2M17.35 6.5c.57.606 1.134 1.282 1.65 2M2 12h2m16 0h2M6.31 6.31l1.42 1.42M16.24 16.24l1.42 1.42M6.31 17.69l1.42-1.42M16.24 7.76l1.42-1.42"/>
                  </>
                ) : (
                  <>
                    <path d="M9 12l2 2 4-4"/>
                    <circle cx="12" cy="12" r="9"/>
                  </>
                )}
              </svg>
              {medico.status === 'ACTIVE' ? 'Desactivar' : 'Activar'}
            </Button>
          </div>
        </CardBody>
      </Card>
    );
  };

  return (
    <div className="gestion-medicos">
      <div className="admin-content-header">
        <div className="header-content">
          <div className="header-info">
            <h1 className="page-title">Gestión de Médicos</h1>
            <p className="page-subtitle">
              Administra el personal médico, especialidades y disponibilidad
            </p>
          </div>
          <div className="header-actions">
            <Button variant="primary" size="medium" onClick={handleAddMedico}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="2"/>
              </svg>
              Agregar Médico
            </Button>
          </div>
        </div>
      </div>

      <div className="gestion-medicos__content">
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
                    onClick={loadMedicos}
                  >
                    Reintentar
                  </Button>
                </div>
              )}
              <div className="filters-grid">
                <div className="filter-group">
                  <label className="filter-label">Buscar médicos</label>
                  <Input
                    type="text"
                    placeholder="Buscar por nombre o email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="search-input"
                  />
                </div>
                <div className="filter-group">
                  <label className="filter-label">Especialidad</label>
                  <select
                    value={selectedEspecialidad}
                    onChange={(e) => setSelectedEspecialidad(e.target.value)}
                    className="specialty-select"
                  >
                    <option value="all">Todas las especialidades</option>
                    {specialties.map(specialty => (
                      <option key={specialty.id} value={specialty.name}>
                        {specialty.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="filter-stats">
                  <div className="stat-item">
                    <span className="stat-number">{filteredMedicos.length}</span>
                    <span className="stat-label">Médicos</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-number">
                      {filteredMedicos.filter(m => m.status === 'ACTIVE').length}
                    </span>
                    <span className="stat-label">Activos</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-number">
                      {filteredMedicos.filter(m => m.status === 'PENDING').length}
                    </span>
                    <span className="stat-label">Pendientes</span>
                  </div>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="medicos-section">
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
              <div className="medicos-grid">
                {paginatedMedicos.map((medico, index) => (
                  <div key={medico.id} className="medico-item" style={{animationDelay: `${index * 0.1}s`}}>
                    <MedicoCard medico={medico} />
                  </div>
                ))}
              </div>
              
              {/* Componente de paginación */}
              {filteredMedicos.length > itemsPerPage && (
                <div className="pagination-container">
                  <div className="pagination-info">
                    <span>
                      Mostrando {startIndex + 1}-{Math.min(endIndex, filteredMedicos.length)} de {filteredMedicos.length} médicos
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

          {!isLoading && filteredMedicos.length === 0 && (
            <div className="empty-state">
              <div className="empty-icon">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                  <path d="M16 16S14 14 12 14S8 16 8 16" stroke="currentColor" strokeWidth="2"/>
                  <line x1="9" y1="9" x2="9.01" y2="9" stroke="currentColor" strokeWidth="2"/>
                  <line x1="15" y1="9" x2="15.01" y2="9" stroke="currentColor" strokeWidth="2"/>
                </svg>
              </div>
              <h3 className="empty-title">No se encontraron médicos</h3>
              <p className="empty-description">
                No hay médicos que coincidan con los criterios de búsqueda.
                <br />Intenta con otros términos o agrega un nuevo médico.
              </p>
              <Button variant="primary" size="medium" onClick={handleAddMedico}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="2"/>
                </svg>
                Agregar Primer Médico
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Modal de detalle del médico */}
      <UserDetailModal
        isOpen={showDetail}
        user={selectedMedico}
        userRole="MEDICO"
        onClose={handleCloseDetail}
        onEdit={handleEditUser}
        isLoading={detailLoading}
      />

      {/* Modal para editar médico */}
      <UserEditModal
        isOpen={showEditModal}
        user={userToEdit}
        onClose={handleCloseEdit}
        onSuccess={handleEditSuccess}
      />

      {/* Modal para agregar médico */}
      <UserForm
        isOpen={showAddModal}
        onClose={() => { setShowAddModal(false); setEditingMedico(null); }}
        userRole="MEDICO"
        onSuccess={handleUserCreated}
      />
    </div>
  );
};

export default GestionMedicos;