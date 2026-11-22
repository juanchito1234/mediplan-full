import React, { useState } from 'react';
import { Button, Card, CardHeader, CardBody, Input } from '../ui';
import Icons from '../ui/Icons';
import './ForgotPasswordModal.css';

const ForgotPasswordModal = ({ isOpen, onClose }) => {
  const [step, setStep] = useState(1); // 1: Email, 2: Code & New Password
  const [formData, setFormData] = useState({
    email: '',
    code: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Función para cerrar el modal y limpiar el estado
  const handleClose = () => {
    setStep(1);
    setFormData({
      email: '',
      code: '',
      newPassword: '',
      confirmPassword: ''
    });
    setError('');
    setSuccess('');
    setIsLoading(false);
    setShowPassword(false);
    setShowConfirmPassword(false);
    onClose();
  };

  // Función para manejar cambios en los inputs
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Limpiar errores cuando el usuario empiece a escribir
    if (error) setError('');
  };

  // Función para enviar el email y solicitar código de recuperación
  const handleRequestReset = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('http://localhost:3000/api/v1/auth/password-reset', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('Código de verificación enviado a tu correo electrónico');
        setStep(2);
      } else {
        setError(data.message || data.msg || 'Error al enviar el código de recuperación');
      }
    } catch (error) {
      console.error('Error en solicitud de recuperación:', error);
      setError('Error de conexión. Por favor, intenta de nuevo.');
    } finally {
      setIsLoading(false);
    }
  };

  // Función para verificar el código y establecer nueva contraseña
  const handleVerifyAndReset = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    // Validar que las contraseñas coincidan
    if (formData.newPassword !== formData.confirmPassword) {
      setError('Las contraseñas no coinciden');
      setIsLoading(false);
      return;
    }

    // Validar longitud de contraseña
    if (formData.newPassword.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch('http://localhost:3000/api/v1/auth/verify-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          code: formData.code,
          newPassword: formData.newPassword
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('¡Contraseña cambiada exitosamente! Ya puedes iniciar sesión con tu nueva contraseña.');
        // Cerrar el modal después de 2 segundos
        setTimeout(() => {
          handleClose();
        }, 2000);
      } else {
        setError(data.message || data.msg || 'Código incorrecto o expirado');
      }
    } catch (error) {
      console.error('Error en verificación de código:', error);
      setError('Error de conexión. Por favor, intenta de nuevo.');
    } finally {
      setIsLoading(false);
    }
  };

  // Función para volver al paso anterior
  const handleGoBack = () => {
    setStep(1);
    setError('');
    setSuccess('');
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <Card className="forgot-password-card">
          <CardHeader className="forgot-password-header">
            <div className="header-content">
              <div className="header-icon">
                <Icons.EmailIcon size={24} />
              </div>
              <h2 className="header-title">
                {step === 1 ? 'Recuperar Contraseña' : 'Verificar Código'}
              </h2>
              <p className="header-subtitle">
                {step === 1 
                  ? 'Ingresa tu correo electrónico para recibir un código de recuperación'
                  : 'Ingresa el código que recibiste y tu nueva contraseña'
                }
              </p>
            </div>
            <button className="close-button" onClick={handleClose}>
              <Icons.CloseIcon size={20} />
            </button>
          </CardHeader>

          <CardBody className="forgot-password-body">
            {/* Mensajes de éxito y error */}
            {success && (
              <div className="message success-message">
                <Icons.CheckIcon size={20} />
                <span>{success}</span>
              </div>
            )}
            
            {error && (
              <div className="message error-message">
                <Icons.AlertIcon size={20} />
                <span>{error}</span>
              </div>
            )}

            {/* Paso 1: Solicitar email */}
            {step === 1 && (
              <form onSubmit={handleRequestReset} className="reset-form">
                <Input
                  type="email"
                  name="email"
                  label="Correo Electrónico"
                  placeholder="tu.email@ejemplo.com"
                  value={formData.email}
                  onChange={handleInputChange}
                  icon={<Icons.EmailIcon size={20} />}
                  iconPosition="left"
                  size="large"
                  fullWidth
                  required
                  disabled={isLoading}
                />

                <div className="form-actions">
                  <Button
                    type="submit"
                    variant="primary"
                    size="large"
                    fullWidth
                    loading={isLoading}
                    disabled={isLoading}
                  >
                    {isLoading ? 'Enviando...' : 'Enviar Código'}
                  </Button>
                  
                  <Button
                    type="button"
                    variant="outline"
                    size="large"
                    fullWidth
                    onClick={handleClose}
                    disabled={isLoading}
                  >
                    Cancelar
                  </Button>
                </div>
              </form>
            )}

            {/* Paso 2: Verificar código y establecer nueva contraseña */}
            {step === 2 && (
              <form onSubmit={handleVerifyAndReset} className="reset-form">
                <Input
                  type="text"
                  name="code"
                  label="Código de Verificación"
                  placeholder="Ej: 123456"
                  value={formData.code}
                  onChange={handleInputChange}
                  icon={<Icons.LockIcon size={20} />}
                  iconPosition="left"
                  size="large"
                  fullWidth
                  required
                  disabled={isLoading}
                  maxLength="6"
                />

                <div className="password-input-wrapper">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    name="newPassword"
                    label="Nueva Contraseña"
                    placeholder="Mínimo 6 caracteres"
                    value={formData.newPassword}
                    onChange={handleInputChange}
                    icon={<Icons.LockIcon size={20} />}
                    iconPosition="left"
                    size="large"
                    fullWidth
                    required
                    disabled={isLoading}
                    minLength="6"
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={isLoading}
                  >
                    {showPassword ? <Icons.EyeOffIcon size={18} /> : <Icons.EyeIcon size={18} />}
                  </button>
                </div>

                <div className="password-input-wrapper">
                  <Input
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    label="Confirmar Nueva Contraseña"
                    placeholder="Repite tu nueva contraseña"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    icon={<Icons.LockIcon size={20} />}
                    iconPosition="left"
                    size="large"
                    fullWidth
                    required
                    disabled={isLoading}
                    minLength="6"
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    disabled={isLoading}
                  >
                    {showConfirmPassword ? <Icons.EyeOffIcon size={18} /> : <Icons.EyeIcon size={18} />}
                  </button>
                </div>

                <div className="form-actions">
                  <Button
                    type="submit"
                    variant="primary"
                    size="large"
                    fullWidth
                    loading={isLoading}
                    disabled={isLoading}
                  >
                    {isLoading ? 'Verificando...' : 'Cambiar Contraseña'}
                  </Button>
                  
                  <Button
                    type="button"
                    variant="outline"
                    size="large"
                    fullWidth
                    onClick={handleGoBack}
                    disabled={isLoading}
                  >
                    Volver
                  </Button>
                </div>
              </form>
            )}

            {/* Información adicional */}
            <div className="additional-info">
              <p>
                <Icons.InfoIcon size={16} />
                {step === 1 
                  ? 'Recibirás un código de 6 dígitos en tu correo electrónico'
                  : 'Revisa tu bandeja de entrada y spam'
                }
              </p>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
};

export default ForgotPasswordModal;