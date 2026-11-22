import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button, Input, MedicalInputIcons } from '../ui';
import Icons from '../ui/Icons';
import './Sidebar.css';

const Sidebar = ({ userRole, categories, selectedCategory, onCategorySelect, onLogout, onToggleCollapse }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => { 
    const checkIfMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };

    checkIfMobile();
    window.addEventListener('resize', checkIfMobile);

    return () => window.removeEventListener('resize', checkIfMobile);
  }, []);

  const handleToggleSidebar = () => {
    if (isMobile) {
      setIsMobileOpen(!isMobileOpen);
    } else {
      const newCollapsed = !isCollapsed;
      setIsCollapsed(newCollapsed);
      if (onToggleCollapse) {
        onToggleCollapse(newCollapsed);
      }
    }
  };

  const handleCategoryClick = (categoryId) => {
    onCategorySelect(categoryId);
    if (isMobile) {
      setIsMobileOpen(false);
    }
  };

  return (
    <>
      {/* Mobile Navbar */}
      {isMobile && (
        <div className="mobile-navbar">
          <h2>{userRole}</h2>
          <button 
            className={`mobile-hamburger ${isMobileOpen ? 'active' : ''}`}
            onClick={handleToggleSidebar}
          >
            <span></span>
            <span></span>
            <span></span>
          </button>
        </div>
      )}

      {/* Mobile Overlay */}
      {isMobile && (
        <div 
          className={`mobile-overlay ${isMobileOpen ? 'active' : ''}`}
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`categories-sidebar ${isCollapsed ? 'collapsed' : ''} ${isMobileOpen ? 'mobile-open' : ''}`}>
        {!isMobile && !isCollapsed && (
          <div className="sidebar-header">
            <h2>{userRole}</h2>
            <button 
              className="collapse-btn"
              onClick={handleToggleSidebar}
              title="Colapsar sidebar"
            >
              <Icons.ChevronLeftIcon size={20} />
            </button>
          </div>
        )}

        {/* Botón hamburguesa cuando está colapsado */}
        {!isMobile && isCollapsed && (
          <button 
            className="hamburger-trigger"
            onClick={handleToggleSidebar}
            title="Expandir sidebar"
          >
            <Icons.MenuIcon size={20} />
          </button>
        )}

      <nav className="categories-nav">
        {categories?.map(category => (
          <button
            key={category.id}
            className={`category-item ${selectedCategory === category.id ? 'active' : ''}`}
            onClick={() => handleCategoryClick(category.id)}
          >
            <span className="category-icon">{category.icon}</span>
            <span className="category-text">{category.name}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button className="logout-btn" onClick={onLogout}>
          Cerrar sesión
        </button>
      </div>
    </div>
    </>
  );
};

export default Sidebar;