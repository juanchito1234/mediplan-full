import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './Index.css';

const Index = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    // Simular carga de página
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  const handleMobileMenuToggle = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const scrollToSection = (sectionId) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      {/* Page Loader */}
      {isLoading && (
        <div className="page-loader">
          <div className="loader-spinner"></div>
        </div>
      )}

      {/* Header */}
      <header className="header">
        <nav className="nav-container">
          <div className="logo">MediPlan</div>

          <ul className={`nav-menu ${isMobileMenuOpen ? 'active' : ''}`}>
            <li>
              <a href="#quienes-somos" onClick={(e) => {
                e.preventDefault();
                scrollToSection('quienes-somos');
                setIsMobileMenuOpen(false);
              }}>
                Quiénes somos
              </a>
            </li>
            <li>
              <a href="#por-que-elegir" onClick={(e) => {
                e.preventDefault();
                scrollToSection('por-que-elegir');
                setIsMobileMenuOpen(false);
              }}>
                Por qué elegir MediPlan
              </a>
            </li>
            <li>
              <a href="#ser-parte" onClick={(e) => {
                e.preventDefault();
                scrollToSection('ser-parte');
                setIsMobileMenuOpen(false);
              }}>
                Quiero ser parte de MediPlan
              </a>
            </li>
          </ul>

          <div className="nav-actions">
            <Link to="/login" className="login-btn-header">
              Iniciar Sesión
            </Link>
            <button 
              className="mobile-menu-toggle" 
              onClick={handleMobileMenuToggle}
            >
              ☰
            </button>
          </div>
        </nav>
      </header>

      {/* Main Content */}
      <main className="main-content">
        <div className="content-left">
          <h1 className="main-title">Bienvenido a MediPlan</h1>
          <p className="main-description">
            Tu espacio digital para una atención médica más fácil, rápida y segura.
            Aquí podrás gestionar tus citas, acceder a tu historial clínico, recibir
            recordatorios personalizados y comunicarte con profesionales de la salud
            en cualquier momento. Nuestro objetivo es brindarte una experiencia
            confiable y sencilla, cuidando siempre de tu bienestar.
          </p>
          <Link to="/login" className="cta-button">
            Iniciar Sesión
            <span className="arrow-icon">→</span>
          </Link>
        </div>

        <div className="content-right">
          <div className="bg-decoration decoration-1"></div>
          <div className="bg-decoration decoration-2"></div>
          <img 
            src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80"
            alt="Médico profesional en cirugía" 
            className="hero-image" 
            loading="lazy"
          />
        </div>
      </main>


      {/* Footer */}
      <footer style={{ backgroundColor: '#2c3e50', color: 'white', padding: '2rem', textAlign: 'center', marginTop: '4rem' }}>
        <p>&copy; 2025 MediPlan. Todos los derechos reservados.</p>
      </footer>
    </>
  );
};

export default Index;