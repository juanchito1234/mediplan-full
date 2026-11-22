import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Card, CardBody, CardHeader, Input, MedicalInputIcons } from '../ui';
import ForgotPasswordModal from './ForgotPasswordModal';
import './Login.css';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);
  const navigate = useNavigate();

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Limpiar error cuando el usuario empiece a escribir
    if (error) setError('');
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      // Intenta autenticación con el backend primero
      const backendResponse = await fetch(`${import.meta.env.VITE_API_URL}/auth/sign-in`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          current_password: formData.password
        }),
      });

      if (backendResponse.ok) {
        const data = await backendResponse.json();
        
        if (data.msg && data.msg.includes('código de verificación') && data.email) {
          localStorage.setItem('tempEmail', data.email);
          setIsLoading(false);
          navigate('/verify-2fa');
          return;
        }
        else if (data.requires2FA) {
          localStorage.setItem('tempToken', data.tempToken);
          localStorage.setItem('tempEmail', formData.email);
          setIsLoading(false);
          navigate('/verify-2fa');
          return;
        } 
        else if (data.token && data.user) {
          localStorage.setItem('authToken', data.token);
          localStorage.setItem('userRole', data.user.role);
          localStorage.setItem('tempEmail', data.user.email);
          localStorage.setItem('user', JSON.stringify(data.user));
          
          if (data.user.patientHistoryId) {
            localStorage.setItem('patientHistoryId', data.user.patientHistoryId);
          }
          
          const roleRoutes = {
            admin: '/admin',
            medico: '/medico',
            enfermero: '/enfermero',
            paciente: '/paciente'
          };
          setIsLoading(false);
          navigate(roleRoutes[data.user.role] || '/dashboard');
          return;
        }
        else {
          setError('Respuesta inesperada del servidor');
          setIsLoading(false);
          return;
        }
      } else {
        const errorData = await backendResponse.json();
        setError(errorData.msg || errorData.message || 'Email o contraseña incorrectos');
        setIsLoading(false);
        return;
      }
    } catch (backendError) {
      console.error('Error durante el login:', backendError);
      setError('Error de conexión. Por favor, intenta de nuevo.');
      setIsLoading(false);
    }
  };

  return (
    <div className="login-container">
      <Card variant="primary" shadow="large" className="login-card animate-fade-in">
        <CardHeader className="login-card__header">
          <div className="login-card__logo">
            <div className="medical-logo">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
                <path d="M11 2V12C11 13.1046 10.1046 14 9 14C7.89543 14 7 13.1046 7 12V2" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M7 2H11" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M16 14V16C16 19.3137 13.3137 22 10 22C6.68629 22 4 19.3137 4 16V14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                <circle cx="20" cy="8" r="2" stroke="currentColor" strokeWidth="2.5"/>
                <path d="M20 10C21.1046 10 22 10.8954 22 12V14C22 15.1046 21.1046 16 20 16C18.8954 16 18 15.1046 18 14V12C18 10.8954 18.8954 10 20 10Z" stroke="currentColor" strokeWidth="2.5"/>
                <path d="M18 12H16" stroke="currentColor" strokeWidth="2.5"/>
              </svg>
            </div>
            <h1 className="login-card__title">MediPlan</h1>
          </div>
          <p className="login-card__subtitle">
            Plataforma Médica Profesional
          </p>
        </CardHeader>

        <CardBody className="login-card__body">
          <form onSubmit={handleSubmit} className="login-form">
            <Input
              type="email"
              name="email"
              label="Correo Electrónico"
              placeholder="doctor@ejemplo.com"
              value={formData.email}
              onChange={handleInputChange}
              error={error && error.includes('email') ? error : null}
              icon={MedicalInputIcons.email()}
              iconPosition="left"
              size="large"
              fullWidth
              required
            />

            <div className="password-input-group">
              <Input
                type={showPassword ? 'text' : 'password'}
                name="password"
                label="Contraseña"
                placeholder="Ingresa tu contraseña"
                value={formData.password}
                onChange={handleInputChange}
                error={error && !error.includes('email') ? error : null}
                icon={MedicalInputIcons.password()}
                iconPosition="left"
                size="large"
                fullWidth
                required
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={togglePasswordVisibility}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {showPassword ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <path d="M17.94 17.94C16.2306 19.243 14.1491 19.9649 12 20C5 20 1 12 1 12C2.24389 9.68192 4.028 7.66544 6.17 6.17M9.9 4.24C10.5883 4.0789 11.2931 3.99836 12 4C19 4 23 12 23 12C22.393 13.1356 21.6691 14.2048 20.84 15.19M14.12 14.12C13.8454 14.4148 13.5141 14.6512 13.1462 14.8151C12.7782 14.9791 12.3809 15.0673 11.9781 15.0744C11.5753 15.0815 11.1752 15.0074 10.8016 14.8565C10.4281 14.7056 10.0887 14.4811 9.80385 14.1962C9.51897 13.9113 9.29439 13.5719 9.14351 13.1984C8.99262 12.8248 8.91853 12.4247 8.92563 12.0219C8.93274 11.6191 9.02091 11.2218 9.18488 10.8538C9.34884 10.4858 9.58525 10.1546 9.88 9.88" stroke="currentColor" strokeWidth="2"/>
                    <path d="M1 1L23 23" stroke="currentColor" strokeWidth="2"/>
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <path d="M1 12C1 12 5 4 12 4C19 4 23 12 23 12C23 12 19 20 12 20C5 20 1 12 1 12Z" stroke="currentColor" strokeWidth="2"/>
                    <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2"/>
                  </svg>
                )}
              </button>
            </div>

            <div className="login-actions">
              <Button
                type="submit"
                variant="primary"
                size="large"
                fullWidth
                loading={isLoading}
                disabled={isLoading}
                className="login-submit-btn"
              >
                {isLoading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
              </Button>

              <div className="login-forgot-password">
                <button
                  type="button"
                  className="forgot-password-link"
                  onClick={() => setShowForgotPasswordModal(true)}
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
            </div>
          </form>
        </CardBody>
      </Card>

      {/* Modal de Recuperar Contraseña */}
      <ForgotPasswordModal
        isOpen={showForgotPasswordModal}
        onClose={() => setShowForgotPasswordModal(false)}
      />
    </div>
  );
};

export default Login;