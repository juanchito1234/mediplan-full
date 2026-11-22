import { useState, useEffect } from 'react';
import { Card, CardHeader, CardBody, Button } from '../../ui';
import './AdminDashboard.css';

const AdminDashboard = ({ onCategoryChange }) => {
  const [stats, setStats] = useState({
    totalMedicos: 0,
    totalEnfermeros: 0,
    totalPacientes: 0,
    citasHoy: 0
  });

  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simular carga de estadísticas
    setTimeout(() => {
      setStats({
        totalMedicos: 15,
        totalEnfermeros: 25,
        totalPacientes: 150,
        citasHoy: 8
      });
      setIsLoading(false);
    }, 1000);
  }, []);

  const StatCard = ({ title, value, icon, color, trend }) => (
    <Card variant="default" shadow="medium" className={`stat-card stat-card--${color}`}>
      <CardBody className="stat-card__body">
        <div className="stat-card__content">
          <div className="stat-card__info">
            <h3 className="stat-card__title">{title}</h3>
            <div className="stat-card__value">
              {isLoading ? (
                <div className="stat-loading">
                  <div className="stat-skeleton"></div>
                </div>
              ) : (
                <>
                  <span className="stat-number">{value}</span>
                  {trend && (
                    <span className={`stat-trend stat-trend--${trend > 0 ? 'up' : 'down'}`}>
                      {trend > 0 ? '↗' : '↘'} {Math.abs(trend)}%
                    </span>
                  )}
                </>
              )}
            </div>
          </div>
          <div className="stat-card__icon">
            {icon}
          </div>
        </div>
      </CardBody>
    </Card>
  );

  const QuickAction = ({ title, description, icon, onClick, color }) => (
    <Card variant="default" shadow="small" className="quick-action-card">
      <CardBody className="quick-action__body">
        <div className="quick-action__icon">
          {icon}
        </div>
        <div className="quick-action__content">
          <h4 className="quick-action__title">{title}</h4>
          <p className="quick-action__description">{description}</p>
        </div>
        <Button 
          variant={color} 
          size="medium" 
          onClick={onClick}
          className="quick-action__button"
        >
          Acceder
        </Button>
      </CardBody>
    </Card>
  );

  return (
    <div className="admin-dashboard">
      <div className="admin-content-header">
        <div className="dashboard-header__content">
          <h1 className="dashboard-title">Panel de Administración</h1>
          <p className="dashboard-subtitle">
            Gestiona todos los aspectos de MediPlan desde este panel centralizado
          </p>
        </div>
        <div className="dashboard-header__actions">
          <Button variant="outline" size="medium">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M21 21L16.5 16.5M19 11C19 15.4183 15.4183 19 11 19C6.58172 19 3 15.4183 3 11C3 6.58172 6.58172 3 11 3C15.4183 3 19 6.58172 19 11Z" stroke="currentColor" strokeWidth="2"/>
            </svg>
            Buscar
          </Button>
          <Button variant="primary" size="medium">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="2"/>
            </svg>
            Nuevo Registro
          </Button>
        </div>
      </div>

      <div className="admin-dashboard__content">
        <section className="dashboard-section">
          <h2 className="section-title">Acciones Rápidas</h2>
          <div className="quick-actions-grid">
            <QuickAction
              title="Gestión de Médicos"
              description="Administrar médicos, especialidades y horarios"
              color="primary"
              icon={
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                  <path d="M9 12L11 14L15 10" stroke="currentColor" strokeWidth="2"/>
                  <path d="M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z" stroke="currentColor" strokeWidth="2"/>
                </svg>
              }
              onClick={() => onCategoryChange && onCategoryChange('medicos')}
            />

            <QuickAction
              title="Gestión de Enfermeros"
              description="Administrar enfermeros y turnos de trabajo"
              color="success"
              icon={
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                  <path d="M12 2L13.09 8.26L22 9L13.09 9.74L12 16L10.91 9.74L2 9L10.91 8.26L12 2Z" stroke="currentColor" strokeWidth="2"/>
                </svg>
              }
              onClick={() => onCategoryChange && onCategoryChange('enfermeros')}
            />

            <QuickAction
              title="Gestión de Pacientes"
              description="Administrar pacientes y historiales médicos"
              color="secondary"
              icon={
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                  <path d="M16 21V19C16 17.9391 15.5786 16.9217 14.8284 16.1716C14.0783 15.4214 13.0609 15 12 15H5C3.93913 15 2.92172 15.4214 1.17157 16.1716C0.421427 16.9217 0 17.9391 0 19V21" stroke="currentColor" strokeWidth="2"/>
                  <circle cx="8.5" cy="7" r="4" stroke="currentColor" strokeWidth="2"/>
                  <polyline points="17,11 19,13 23,9" stroke="currentColor" strokeWidth="2"/>
                </svg>
              }
              onClick={() => onCategoryChange && onCategoryChange('pacientes')}
            />
          </div>
        </section>
      </div>
    </div>
  );
};

export default AdminDashboard;