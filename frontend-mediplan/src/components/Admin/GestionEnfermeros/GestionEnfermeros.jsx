import { useState, useEffect } from 'react';
import { Card, CardHeader, CardBody, Button, Input, UserDetailModal, UserEditModal } from '../../ui';
import UserForm from '../UserForm/UserForm';
import { toggleUserStatus, getStatusText } from '../../../utils/userStateUtils';
import './GestionEnfermeros.css';

const GestionEnfermeros = () => {
  const [enfermeros, setEnfermeros] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingEnfermero, setEditingEnfermero] = useState(null);
  const [error, setError] = useState(null);
  const [departments, setDepartments] = useState([]);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 3;
  
  // Detail view state
  const [selectedEnfermero, setSelectedEnfermero] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  // Edit modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [userToEdit, setUserToEdit] = useState(null);

  // ============= EFFECTS =============
  useEffect(() => {
    loadEnfermeros();
    loadDepartments();
  }, []);

  // Removed obsolete useEffect for editedUser

  // ============= API FUNCTIONS ============= 
  const loadEnfermeros = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const token = localStorage.getItem('userToken');
      if (!token) {
        throw new Error('No se encontró token de autenticación');
      }

  const response = await fetch('http://localhost:3000/api/v1/users/role/ENFERMERO', {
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
        throw new Error(`Error al cargar enfermeros: ${response.status}`);
      }

      const data = await response.json();
      console.log('Enfermeros cargados:', data);
      setEnfermeros(data || []);
    } catch (error) {
      console.error('Error loading enfermeros:', error);
      setError(error.message);
      setEnfermeros([]);
    } finally {
      setIsLoading(false);
    }
  };

  const loadDepartments = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

  const response = await fetch('http://localhost:3000/api/v1/users/departments', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });

      if (response.ok) {
        const data = await response.json();
        setDepartments(data || []);
      }
    } catch (error) {
      console.error('Error loading departments:', error);
    }
  };

  const loadEnfermeroDetail = async (enfermeroId) => {
    try {
      setDetailLoading(true);
      setError(null);

      const token = localStorage.getItem('userToken');
      if (!token) {
        throw new Error('Token de autenticación no encontrado');
      }

  const response = await fetch(`http://localhost:3000/api/v1/users/id/ENFERMERO/${enfermeroId}`, {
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
        throw new Error(`Error al cargar detalle del enfermero: ${response.status}`);
      }

      const data = await response.json();
      console.log('Detalle del enfermero:', data);
      setSelectedEnfermero(data);
      setShowDetail(true);
    } catch (error) {
      console.error('Error loading enfermero detail:', error);
      setError(error.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const filteredEnfermeros = enfermeros.filter(enfermero => {
    const matchesSearch = enfermero.fullname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         enfermero.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDepartment = selectedDepartment === 'all' || 
                             (enfermero.department && enfermero.department.name === selectedDepartment);
    return matchesSearch && matchesDepartment;
  });

  // ============= PAGINATION =============
  const totalPages = Math.ceil(filteredEnfermeros.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedEnfermeros = filteredEnfermeros.slice(startIndex, endIndex);

  // Funciones para el modal de edición
  const handleEditUser = (user) => {
    setUserToEdit(user);
    setShowEditModal(true);
    setShowDetail(false); // Cerrar el modal de detalle si está abierto
  };

  const handleEditSuccess = (updatedUser) => {
    console.log('Usuario actualizado:', updatedUser);
    // Actualizar la lista de enfermeros
    setEnfermeros(prev => 
      prev.map(e => e.id === updatedUser.id ? updatedUser : e)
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

  const handleAddEnfermero = () => {
    setEditingEnfermero(null); 
    setShowAddModal(true);
  };

  const handleUserCreated = (userData) => {
    // Actualizar la lista de enfermeros cuando se cree uno nuevo
    console.log('Nuevo enfermero creado:', userData);
    loadEnfermeros(); // Recargar la lista desde el servidor
  };

  const handleEditEnfermero = (enfermero) => {
    setEditingEnfermero(enfermero);
    setShowAddModal(true);
  };

  // Removed obsolete handleSave function - now handled by UserEditModal


  const handleViewDetail = (enfermeroId) => {
    loadEnfermeroDetail(enfermeroId);
  };

  const handleCloseDetail = () => {
    setSelectedEnfermero(null);
  };

  const handleToggleStatus = async (enfermeroId, currentStatus) => {
    await toggleUserStatus(enfermeroId, currentStatus, setEnfermeros, 'enfermero');
  };

  const handleEditFromDetail = (enfermero) => {
    setEditingEnfermero(enfermero);
    setShowAddModal(true);
    setSelectedEnfermero(null);
  };

  const EnfermeroCard = ({ enfermero }) => {
    const getStatusText = (status) => {
      switch(status) {
        case 'ACTIVE': return 'activo';
        case 'PENDING': return 'pendiente';
        case 'INACTIVE': return 'inactivo';
        default: return status?.toLowerCase() || 'desconocido';
      }
    };

    const statusClass = getStatusText(enfermero.status);
    
    return (
      <Card variant="default" shadow="medium" className="enfermero-card">
        <CardBody className="enfermero-card__body">
          <div className="enfermero-card__header">
            <div className="enfermero-avatar">
              <span className="enfermero-initials">
                {enfermero.fullname?.split(' ').map(n => n[0]).join('') || 'N/A'}
              </span>
              <div className={`enfermero-status enfermero-status--${statusClass}`}>
                <div className="status-dot"></div>
              </div>
            </div>
            <div className="enfermero-info">
              <h3 className="enfermero-name">{enfermero.fullname || 'Sin nombre'}</h3>
              <p className="enfermero-role">{enfermero.department?.name || 'Sin departamento'}</p>
              <div className="enfermero-badges">
                <span className="licencia-badge">
                  Licencia: {enfermero.license_number || 'Pendiente'}
                </span>
                <span className={`status-badge status-badge--${statusClass}`}>
                  {getStatusText(enfermero.status)}
                </span>
              </div>
            </div>
          </div>

          <div className="enfermero-card__content">
            <div className="enfermero-stats">
              <div className="stat-item">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M17 21V19C17 17.9391 16.5786 16.9217 15.8284 16.1716C15.0783 15.4214 14.0609 15 13 15H5C3.93913 15 2.92172 15.4214 2.17157 16.1716C1.42143 16.9217 1 17.9391 1 19V21" stroke="currentColor" strokeWidth="2"/>
                  <circle cx="9" cy="7" r="4" stroke="currentColor" strokeWidth="2"/>
                </svg>
                <div className="stat-info">
                  <span className="stat-number">{enfermero.age || 'N/A'}</span>
                  <span className="stat-label">Años</span>
                </div>
              </div>
              <div className="stat-item">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" stroke="currentColor" strokeWidth="2"/>
                  <line x1="16" y1="2" x2="16" y2="6" stroke="currentColor" strokeWidth="2"/>
                  <line x1="8" y1="2" x2="8" y2="6" stroke="currentColor" strokeWidth="2"/>
                  <line x1="3" y1="10" x2="21" y2="10" stroke="currentColor" strokeWidth="2"/>
                </svg>
                <div className="stat-info">
                  <span className="stat-number">
                    {Math.floor((new Date() - new Date(enfermero.createdAt)) / (365.25 * 24 * 60 * 60 * 1000)) || 0}
                  </span>
                  <span className="stat-label">Años reg.</span>
                </div>
              </div>
            </div>

            <div className="enfermero-contact">
              <div className="contact-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M4 4H20C21.1 4 22 4.9 22 6V18C22 19.1 21.1 20 20 20H4C2.9 20 2 19.1 2 18V6C2 4.9 2.9 4 4 4Z" stroke="currentColor" strokeWidth="2"/>
                  <polyline points="22,6 12,13 2,6" stroke="currentColor" strokeWidth="2"/>
                </svg>
                <span>{enfermero.email}</span>
              </div>
              <div className="contact-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M22 16.92V19.92C22 20.52 21.39 21.07 20.8 20.92C16.93 20.17 13.4 18.32 10.62 15.54C7.85 12.77 6 9.24 5.25 5.37C5.1 4.78 5.65 4.17 6.25 4.17H9.25C9.83 4.17 10.3 4.65 10.35 5.23C10.44 6.39 10.67 7.52 11.02 8.57C11.17 9.04 11.01 9.55 10.64 9.85L9.07 11.1C10.62 14.14 13.86 17.38 16.9 18.93L18.15 17.36C18.45 16.99 18.96 16.83 19.43 16.98C20.48 17.33 21.61 17.56 22.77 17.65C23.35 17.7 23.83 18.17 23.83 18.75L22 16.92Z" stroke="currentColor" strokeWidth="2"/>
                </svg>
                <span>{enfermero.phone || 'Sin teléfono'}</span>
              </div>
              <div className="contact-item">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" stroke="currentColor" strokeWidth="2"/>
                  <line x1="16" y1="2" x2="16" y2="6" stroke="currentColor" strokeWidth="2"/>
                  <line x1="8" y1="2" x2="8" y2="6" stroke="currentColor" strokeWidth="2"/>
                  <line x1="3" y1="10" x2="21" y2="10" stroke="currentColor" strokeWidth="2"/>
                </svg>
                <span>Registrado: {new Date(enfermero.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          </div>

          <div className="enfermero-card__actions">
            <Button
              variant="outline"
              size="small"
              onClick={() => handleViewDetail(enfermero.id)}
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
              variant={enfermero.status === 'ACTIVE' ? 'secondary' : 'success'}
              size="small"
              className={enfermero.status === 'ACTIVE' ? 'action-btn--deactivate' : 'action-btn--activate'}
              onClick={() => handleToggleStatus(enfermero.id, enfermero.status)}
            >
              {enfermero.status === 'ACTIVE' ? 'Desactivar' : 'Activar'}
            </Button>
          </div>
        </CardBody>
      </Card>
    );
  };

  return (
    <div className="gestion-enfermeros">
      <div className="admin-content-header">
        <div className="header-content">
          <div className="header-info">
            <h1 className="page-title">Gestión de Enfermeros</h1>
            <p className="page-subtitle">
              Administra el personal de enfermería, turnos y asignaciones
            </p>
          </div>
          <div className="header-actions">
            <Button variant="primary" size="medium" onClick={handleAddEnfermero}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="2"/>
              </svg>
              Agregar Enfermero
            </Button>
          </div>
        </div>
      </div>

      <div className="gestion-enfermeros__content">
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
                    onClick={loadEnfermeros}
                  >
                    Reintentar
                  </Button>
                </div>
              )}
              <div className="filters-grid">
                <div className="filter-group">
                  <label className="filter-label">Buscar enfermeros</label>
                  <Input
                    type="text"
                    placeholder="Buscar por nombre o email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="search-input"
                  />
                </div>
                <div className="filter-group">
                  <label className="filter-label">Departamento</label>
                  <select
                    value={selectedDepartment}
                    onChange={(e) => setSelectedDepartment(e.target.value)}
                    className="status-select"
                  >
                    <option value="all">Todos los departamentos</option>
                    {departments.map(department => (
                      <option key={department.id} value={department.name}>
                        {department.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="filter-stats">
                  <div className="stat-item">
                    <span className="stat-number">{filteredEnfermeros.length}</span>
                    <span className="stat-label">Enfermeros</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-number">
                      {filteredEnfermeros.filter(e => e.status === 'ACTIVE').length}
                    </span>
                    <span className="stat-label">Activos</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-number">
                      {filteredEnfermeros.filter(e => e.status === 'PENDING').length}
                    </span>
                    <span className="stat-label">Pendientes</span>
                  </div>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="enfermeros-section">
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
              <div className="enfermeros-grid">
                {paginatedEnfermeros.map((enfermero, index) => (
                  <div key={enfermero.id} className="enfermero-item" style={{animationDelay: `${index * 0.1}s`}}>
                    <EnfermeroCard enfermero={enfermero} />
                  </div>
                ))}
              </div>
              
              {/* Componente de paginación */}
              {filteredEnfermeros.length > itemsPerPage && (
                <div className="pagination-container">
                  <div className="pagination-info">
                    <span>
                      Mostrando {startIndex + 1}-{Math.min(endIndex, filteredEnfermeros.length)} de {filteredEnfermeros.length} enfermeros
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

          {!isLoading && filteredEnfermeros.length === 0 && (
            <div className="empty-state">
              <div className="empty-icon">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                  <path d="M16 16S14 14 12 14S8 16 8 16" stroke="currentColor" strokeWidth="2"/>
                  <line x1="9" y1="9" x2="9.01" y2="9" stroke="currentColor" strokeWidth="2"/>
                  <line x1="15" y1="9" x2="15.01" y2="9" stroke="currentColor" strokeWidth="2"/>
                </svg>
              </div>
              <h3 className="empty-title">No se encontraron enfermeros</h3>
              <p className="empty-description">
                No hay enfermeros que coincidan con los criterios de búsqueda.
                <br />Intenta con otros términos o agrega un nuevo enfermero.
              </p>
              <Button variant="primary" size="medium" onClick={handleAddEnfermero}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="2"/>
                </svg>
                Agregar Primer Enfermero
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Modal de detalle del enfermero */}
      {/* Modal de detalle del enfermero */}
      <UserDetailModal
        isOpen={showDetail}
        user={selectedEnfermero}
        userRole="ENFERMERO"
        onClose={handleCloseDetail}
        onEdit={handleEditUser}
        isLoading={detailLoading}
      />

      {/* Modal para editar enfermero */}
      <UserEditModal
        isOpen={showEditModal}
        user={userToEdit}
        onClose={handleCloseEdit}
        onSuccess={handleEditSuccess}
      />

      {/* Modal para agregar enfermero */}
      <UserForm
        isOpen={showAddModal}
        onClose={() => { setShowAddModal(false); setEditingEnfermero(null); }}
        userRole="ENFERMERO"
        onSuccess={handleUserCreated}
      />
    </div>
  );
};

export default GestionEnfermeros;