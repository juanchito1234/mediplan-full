import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import Sidebar from '../Sidebar/Sidebar';

// Importar los componentes admin creados
import AdminDashboard from '../Admin/Dashboard/AdminDashboard';
import GestionMedicos from '../Admin/GestionMedicos/GestionMedicos';
import GestionEnfermeros from '../Admin/GestionEnfermeros/GestionEnfermeros';
import GestionPacientes from '../Admin/GestionPacientes/GestionPacientes';
import GestionAdministradores from '../Admin/GestionAdministradores/GestionAdministradores';
import CargaMasiva from '../Admin/CargaMasiva/CargaMasiva';
import InformesFinancieros from '../Admin/InformesFinancieros/InformesFinancieros';
import Inventario from '../Admin/Inventario/Inventario';
import Eventos from '../Admin/Eventos/Eventos';
// Componente unificado de perfil
import MiPerfil from '../ui/MiPerfil/MiPerfil';

import './AdminPanel.css';

const AdminPanel = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Categorías específicas para el rol de Administrador
  const adminCategories = [
    {
      id: 'dashboard',
      name: 'Dashboard',
      icon:
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="3" y="3" width="7" height="9" rx="1" stroke="currentColor" strokeWidth="2"/>
          <rect x="14" y="3" width="7" height="5" rx="1" stroke="currentColor" strokeWidth="2"/>
          <rect x="14" y="12" width="7" height="9" rx="1" stroke="currentColor" strokeWidth="2"/>
          <rect x="3" y="16" width="7" height="5" rx="1" stroke="currentColor" strokeWidth="2"/>
        </svg>
    },
    {
      id: 'medicos',
      name: 'Gestión Médicos',
      icon:
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M10 2.35418C10.7329 1.52375 11.8053 1 13 1C15.2091 1 17 2.79086 17 5C17 7.20914 15.2091 9 13 9C11.8053 9 10.7329 8.47624 10 7.64582M13 19H1V18C1 14.6863 3.68629 12 7 12C10.3137 12 13 14.6863 13 18V19ZM13 19H19V18C19 14.6863 16.3137 12 13 12C11.9071 12 10.8825 12.2922 10 12.8027M11 5C11 7.20914 9.20914 9 7 9C4.79086 9 3 7.20914 3 5C3 2.79086 4.79086 1 7 1C9.20914 1 11 2.79086 11 5Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    },
    {
      id: 'enfermeros',
      name: 'Gestión Enfermeros',
      icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M20 21V19C20 17.9391 19.5786 16.9217 18.8284 16.1716C18.0783 15.4214 17.0609 15 16 15H8C6.93913 15 5.92172 15.4214 5.17157 16.1716C4.42143 16.9217 4 17.9391 4 19V21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <circle cx="12" cy="7" r="4" stroke="currentColor" strokeWidth="2"/>
      </svg>
    },
    {
      id: 'pacientes',
      name: 'Gestión Pacientes',
      icon:
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M17 20H22V18C22 16.3431 20.6569 15 19 15C18.0444 15 17.1931 15.4468 16.6438 16.1429M17 20H7M17 20V18C17 17.3438 16.8736 16.717 16.6438 16.1429M7 20H2V18C2 16.3431 3.34315 15 5 15C5.95561 15 6.80686 15.4468 7.35625 16.1429M7 20V18C7 17.3438 7.12642 16.717 7.35625 16.1429M7.35625 16.1429C8.0935 14.301 9.89482 13 12 13C14.1052 13 15.9065 14.301 16.6438 16.1429M15 7C15 8.65685 13.6569 10 12 10C10.3431 10 9 8.65685 9 7C9 5.34315 10.3431 4 12 4C13.6569 4 15 5.34315 15 7ZM21 10C21 11.1046 20.1046 12 19 12C17.8954 12 17 11.1046 17 10C17 8.89543 17.8954 8 19 8C20.1046 8 21 8.89543 21 10ZM7 10C7 11.1046 6.10457 12 5 12C3.89543 12 3 11.1046 3 10C3 8.89543 3.89543 8 5 8C6.10457 8 7 8.89543 7 10Z" stroke="#21272A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    },
    {
      id: 'usuarios',
      name: 'Gestión Administradores',
      icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M16 7C16 9.20914 14.2091 11 12 11C9.79086 11 8 9.20914 8 7C8 4.79086 9.79086 3 12 3C14.2091 3 16 4.79086 16 7Z" stroke="#21272A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M12 14C8.13401 14 5 17.134 5 21H19C19 17.134 15.866 14 12 14Z" stroke="#21272A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    },
    {
      id: 'carga-masiva',
      name: 'Carga Masiva',
      icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="#21272A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <polyline points="14,2 14,8 20,8" stroke="#21272A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <line x1="16" y1="13" x2="8" y2="13" stroke="#21272A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <line x1="16" y1="17" x2="8" y2="17" stroke="#21272A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <polyline points="10,9 9,9 8,9" stroke="#21272A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    },
    {
      id: 'informes',
      name: 'Informes Financieros',
      icon: <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M1 4L4 5M4 5L1 14C2.77253 15.3334 5.22866 15.3334 7.00119 14M4 5L7.00006 14M4 5L10 3M16 5L19 4M16 5L13 14C14.7725 15.3334 17.2287 15.3334 19.0012 14M16 5L19.0001 14M16 5L10 3M10 1V3M10 19V3M10 19H7M10 19H13" stroke="#21272A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
      </svg>

    },
    {
      id: 'inventario',
      name: 'Inventario',
      icon:
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M4 7V17C4 19.2091 7.58172 21 12 21C16.4183 21 20 19.2091 20 17V7M4 7C4 9.20914 7.58172 11 12 11C16.4183 11 20 9.20914 20 7M4 7C4 4.79086 7.58172 3 12 3C16.4183 3 20 4.79086 20 7M20 12C20 14.2091 16.4183 16 12 16C7.58172 16 4 14.2091 4 12" stroke="#21272A" stroke-width="2" />
        </svg>

    },
    {
      id: 'eventos',
      name: 'Registro de Eventos',
      icon:
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M11 5H6C4.89543 5 4 5.89543 4 7V18C4 19.1046 4.89543 20 6 20H17C18.1046 20 19 19.1046 19 18V13M17.5858 3.58579C18.3668 2.80474 19.6332 2.80474 20.4142 3.58579C21.1953 4.36683 21.1953 5.63316 20.4142 6.41421L11.8284 15H9L9 12.1716L17.5858 3.58579Z" stroke="#21272A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>

    },
    {
      id: 'perfil',
      name: 'Mi Perfil',
      icon:
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M20 21V19C20 17.9391 19.5786 16.9217 18.8284 16.1716C18.0783 15.4214 17.0609 15 16 15H8C6.93913 15 5.92172 15.4214 5.17157 16.1716C4.42143 16.9217 4 17.9391 4 19V21" stroke="#21272A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12 11C14.2091 11 16 9.20914 16 7C16 4.79086 14.2091 3 12 3C9.79086 3 8 4.79086 8 7C8 9.20914 9.79086 11 12 11Z" stroke="#21272A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    }
  ];

  const handleCategorySelect = (categoryId) => {
    setSelectedCategory(categoryId);
  };

  const handleLogout = () => {
    // Usar la función logout del contexto de autenticación
    logout();
  };

  const renderContent = () => {
    switch (selectedCategory) {
      case 'dashboard':
        return <AdminDashboard onCategoryChange={handleCategorySelect} />;
      
      case 'medicos':
        return <GestionMedicos />;
      
      case 'enfermeros':
        return <GestionEnfermeros />;
      
      case 'pacientes':
        return <GestionPacientes />;

      case 'usuarios':
        return <GestionAdministradores />;

      case 'carga-masiva':
        return <CargaMasiva />;

      case 'informes':
        return <InformesFinancieros />;

      case 'activacion':
        return <ActivacionDesactivacion />;

      case 'permisos':
        return <Permisos />;

      case 'inventario':
        return <Inventario />;

      case 'eventos':
        return <Eventos />;

      case 'perfil':
        return <MiPerfil />;

      default:
        return (
          <div className="admin-content">
            <div className="admin-header">
              <h1>{adminCategories.find(cat => cat.id === selectedCategory)?.name || 'Sección'}</h1>
              <p>Contenido en desarrollo...</p>
            </div>

            <div className="content-card">
              <div className="placeholder-content">
                <div className="placeholder-icon">🚧</div>
                <h3>Sección en Desarrollo</h3>
                <p>Esta funcionalidad estará disponible próximamente.</p>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="admin-panel">
      <Sidebar
        userRole="Administrador"
        categories={adminCategories}
        selectedCategory={selectedCategory}
        onCategorySelect={handleCategorySelect}
        onLogout={handleLogout}
        onToggleCollapse={setIsSidebarCollapsed}
      />

      <div className={`admin-main-content ${isSidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        {renderContent()}
      </div>
    </div>
  );
};

export default AdminPanel;