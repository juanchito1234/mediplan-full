import { useState, useEffect } from 'react';
import { Card, CardHeader, CardBody, Button, Input, UserDetailModal, UserEditModal } from '../../ui';
import UserForm from '../UserForm/UserForm';
import { toggleUserStatus, getStatusText } from '../../../utils/userStateUtils';
import './GestionAdministradores.css';

const GestionAdministradores = () => {
  const [administradores, setAdministradores] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [error, setError] = useState(null);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 3;
  
  // Detail view state
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  // Edit modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [userToEdit, setUserToEdit] = useState(null);

  // ============= EFFECTS =============
  useEffect(() => {
    loadAdministradores();
  }, []);

  // Removed obsolete useEffect for editedUser

  // ============= API FUNCTIONS =============
  const loadAdministradores = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const token = localStorage.getItem('userToken');
      if (!token) {
        throw new Error('No se encontró token de autenticación');
      }

  const response = await fetch('http://localhost:3000/api/v1/users/role/ADMIN', {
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
        throw new Error(`Error al cargar administradores: ${response.status}`);
      }

      const data = await response.json();
      console.log('Administradores cargados:', data);
      setAdministradores(data || []);
    } catch (error) {
      console.error('Error loading administradores:', error);
      setError(error.message);
      setAdministradores([]);
    } finally {
      setIsLoading(false);
    }
  };

  const loadAdminDetail = async (adminId) => {
    try {
      setDetailLoading(true);
      setError(null);

      const token = localStorage.getItem('userToken');
      if (!token) {
        throw new Error('Token de autenticación no encontrado');
      }

  const response = await fetch(`http://localhost:3000/api/v1/users/id/ADMIN/${adminId}`, {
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
        throw new Error(`Error al cargar detalle del administrador: ${response.status}`);
      }

      const data = await response.json();
      console.log('Detalle del administrador:', data);
      setSelectedAdmin(data);
      setShowDetail(true);
    } catch (error) {
      console.error('Error loading admin detail:', error);
      setError(error.message);
    } finally {
      setDetailLoading(false);
    }
  };

  // ============= FILTER & HANDLERS =============
  const filteredAdministradores = administradores.filter(admin => {
    const matchesSearch = admin.fullname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         admin.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = selectedStatus === 'all' || admin.status === selectedStatus;
    return matchesSearch && matchesStatus;
  });

  // ============= PAGINATION =============
  const totalPages = Math.ceil(filteredAdministradores.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedAdministradores = filteredAdministradores.slice(startIndex, endIndex);

  // Funciones para el modal de edición
  const handleEditUser = (user) => {
    setUserToEdit(user);
    setShowEditModal(true);
    setShowDetail(false); // Cerrar el modal de detalle si está abierto
  };

  const handleEditSuccess = (updatedUser) => {
    console.log('Usuario actualizado:', updatedUser);
    // Actualizar la lista de administradores
    setAdministradores(prev => 
      prev.map(a => a.id === updatedUser.id ? updatedUser : a)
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

  const handleAddAdmin = () => {
    setShowAddModal(true);
  };

  const handleUserCreated = (userData) => {
    console.log('Nuevo administrador creado:', userData);
    loadAdministradores();
  };

  const handleEditAdmin = (admin) => {
    setEditingAdmin(admin);
    setShowAddModal(true);
  };

  // Removed obsolete handleSave function - now handled by UserEditModal

  const handleViewDetail = (adminId) => {
    loadAdminDetail(adminId);
  };

  const handleCloseDetail = () => {
    setSelectedAdmin(null);
  };

  const handleToggleStatus = async (adminId, currentStatus) => {
    await toggleUserStatus(adminId, currentStatus, setAdministradores, 'administrador');
  };

  const handleEditFromDetail = (admin) => {
    setEditingAdmin(admin);
    setShowAddModal(true);
    setSelectedAdmin(null);
  };

  // ============= COMPONENTS =============
  const getStatusText = (status) => {
    switch(status) {
      case 'ACTIVE': return 'activo';
      case 'PENDING': return 'pendiente';
      case 'INACTIVE': return 'inactivo';
      default: return status?.toLowerCase() || 'desconocido';
    }
  };

  const AdminCard = ({ admin }) => {
    const statusClass = getStatusText(admin.status);
    
    return (
      <Card variant="default" shadow="medium" className="admin-card">
        <CardBody className="admin-card__body">
          <div className="admin-card__header">
            <div className="admin-avatar">
              <span className="admin-initials">
                {admin.fullname?.split(' ').map(n => n[0]).join('') || 'A'}
              </span>
              <div className={`admin-status admin-status--${statusClass}`}>
                <div className="status-dot"></div>
              </div>
            </div>
            <div className="admin-info">
              <h3 className="admin-name">{admin.fullname || 'Sin nombre'}</h3>
              <p className="admin-role">Administrador del Sistema</p>
              <div className="admin-badges">
                <span className={`status-badge status-badge--${statusClass}`}>
                  {getStatusText(admin.status)}
                </span>
              </div>
            </div>
          </div>

          <div className="admin-card__content">
            <div className="admin-contact">
              <div className="contact-item">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                  <polyline points="22,6 12,13 2,6"/>
                </svg>
                <span>{admin.email}</span>
              </div>
              <div className="contact-item">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                </svg>
                <span>{admin.phone || 'Sin teléfono'}</span>
              </div>
              <div className="contact-item">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                  <line x1="16" y1="2" x2="16" y2="6"/>
                  <line x1="8" y1="2" x2="8" y2="6"/>
                  <line x1="3" y1="10" x2="21" y2="10"/>
                </svg>
                <span>Registrado: {new Date(admin.createdAt).toLocaleDateString('es-ES', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric'
                })}</span>
              </div>
            </div>
          </div>

          <div className="admin-card__actions">
            <Button
              variant="outline"
              size="small"
              onClick={() => handleViewDetail(admin.id)}
              disabled={detailLoading}
              className="action-btn action-btn--view"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
              {detailLoading ? 'Cargando...' : 'Ver Detalle'}
            </Button>
            <Button
              variant={admin.status === 'ACTIVE' ? 'secondary' : 'success'}
              size="small"
              className={`action-btn ${admin.status === 'ACTIVE' ? 'action-btn--deactivate' : 'action-btn--activate'}`}
              onClick={() => handleToggleStatus(admin.id, admin.status)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                {admin.status === 'ACTIVE' ? (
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
              {admin.status === 'ACTIVE' ? 'Desactivar' : 'Activar'}
            </Button>
          </div>
        </CardBody>
      </Card>
    );
  };

  return (
    <div className="gestion-administradores">
      <div className="admin-content-header">
        <div className="header-content">
          <div className="header-info">
            <h1 className="page-title">Gestión de Administradores</h1>
            <p className="page-subtitle">
              Administra los usuarios con permisos administrativos del sistema
            </p>
          </div>
          <div className="header-actions">
            <Button variant="primary" size="medium" onClick={handleAddAdmin}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="2"/>
              </svg>
              Agregar Administrador
            </Button>
          </div>
        </div>
      </div>

      <div className="gestion-administradores__content">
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
                    onClick={loadAdministradores}
                  >
                    Reintentar
                  </Button>
                </div>
              )}
              <div className="filters-grid">
                <div className="filter-group">
                  <label className="filter-label">Buscar administradores</label>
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
                    <span className="stat-number">{filteredAdministradores.length}</span>
                    <span className="stat-label">Administradores</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-number">
                      {filteredAdministradores.filter(a => a.status === 'ACTIVE').length}
                    </span>
                    <span className="stat-label">Activos</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-number">
                      {filteredAdministradores.filter(a => a.status === 'PENDING').length}
                    </span>
                    <span className="stat-label">Pendientes</span>
                  </div>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="administradores-section">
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
              <div className="administradores-grid">
                {paginatedAdministradores.map((admin, index) => (
                  <div key={admin.id} className="admin-item" style={{animationDelay: `${index * 0.1}s`}}>
                    <AdminCard admin={admin} />
                  </div>
                ))}
              </div>
              
              {/* Componente de paginación */}
              {filteredAdministradores.length > itemsPerPage && (
                <div className="pagination-container">
                  <div className="pagination-info">
                    <span>
                      Mostrando {startIndex + 1}-{Math.min(endIndex, filteredAdministradores.length)} de {filteredAdministradores.length} administradores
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

          {!isLoading && filteredAdministradores.length === 0 && (
            <div className="empty-state">
              <div className="empty-icon">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                  <path d="M16 16S14 14 12 14S8 16 8 16" stroke="currentColor" strokeWidth="2"/>
                  <line x1="9" y1="9" x2="9.01" y2="9" stroke="currentColor" strokeWidth="2"/>
                  <line x1="15" y1="9" x2="15.01" y2="9" stroke="currentColor" strokeWidth="2"/>
                </svg>
              </div>
              <h3 className="empty-title">No se encontraron administradores</h3>
              <p className="empty-description">
                No hay administradores que coincidan con los criterios de búsqueda.
                <br />Intenta con otros términos o agrega un nuevo administrador.
              </p>
              <Button variant="primary" size="medium" onClick={handleAddAdmin}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="2"/>
                </svg>
                Agregar Primer Administrador
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Modal de detalle del administrador */}
      <UserDetailModal
        isOpen={showDetail}
        user={selectedAdmin}
        userRole="ADMIN"
        onClose={handleCloseDetail}
        onEdit={handleEditUser}
        isLoading={detailLoading}
      />

      {/* Modal para editar administrador */}
      <UserEditModal
        isOpen={showEditModal}
        user={userToEdit}
        onClose={handleCloseEdit}
        onSuccess={handleEditSuccess}
      />

      {/* Modal para agregar administrador */}
      <UserForm
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        userRole="ADMIN"
        onSuccess={handleUserCreated}
      />
    </div>
  );
};

export default GestionAdministradores;