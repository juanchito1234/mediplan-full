import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import './Verify2fa.css'

const Verify2FA = () => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email || localStorage.getItem('userEmail') || localStorage.getItem('tempEmail');
  const [isVerifying, setIsVerifying] = useState(false);
  const [shouldRedirect, setShouldRedirect] = useState(false);
  const { login, isAuthenticated, user } = useAuth();

  // Efecto para redirigir cuando el usuario esté autenticado
  useEffect(() => {
    if (shouldRedirect && isAuthenticated && user?.role) {
      const roleRoutes = {
        ADMIN: '/admin',
        MEDICO: '/medico',
        ENFERMERO: '/enfermero',
        PACIENTE: '/paciente'
      };
      
      const redirectPath = roleRoutes[user.role] || '/';
      navigate(redirectPath);
    }
  }, [shouldRedirect, isAuthenticated, user, navigate]);

  const handleVerify = async () => {
    if (!code) return setError('Ingrese el código de verificación');
    setIsVerifying(true);
    setError('');
    try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/auth/verify-2fa`, { 
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, code }) 
        });
        const data = await res.json();
        
        if (!res.ok) {
            return setError(data.msg || 'Código de verificación incorrecto');
        }
        
        // Decodificar el JWT para obtener información del usuario
        try {
          const tokenPayload = JSON.parse(atob(data.accessToken.split('.')[1]));
          
          if (tokenPayload.role) {
            // Usar el hook useAuth para manejar el login correctamente
            const userData = {
              userId: tokenPayload.userId,
              email: tokenPayload.email || email,
              departmentId: tokenPayload.departmentId,
              patientHistoryId: tokenPayload.patientHistoryId
            };
            
            // Guardar también el refreshToken
            if (data.refreshToken) {
              localStorage.setItem('refreshToken', data.refreshToken);
            }
            
            // Login usando el hook (esto guardará con los nombres correctos)
            login(data.accessToken, tokenPayload.role, userData);
            localStorage.setItem('user', JSON.stringify(userData));
            
            // Activar la redirección automática
            setShouldRedirect(true);
          } else {
            setError('Token inválido: sin información de rol');
          }
        } catch (tokenError) {
          console.error('Error decodificando token:', tokenError);
          setError('Error procesando la respuesta del servidor');
        }
    } catch (err) {
        console.error('Error durante la verificación 2FA:', err);
        setError('Error de conexión. Por favor, intenta de nuevo.');
    } finally {
        setIsVerifying(false);
    }
    };

  return (
    <div className="verify-container">
      <div className="verify-box">
        <div className="verify-header">
          <div className="verify-logo">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M12 1L3 5V11C3 16.55 6.84 21.74 12 23C17.16 21.74 21 16.55 21 11V5L12 1Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/>
              <path d="M9 12L11 14L15 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <h2>Verificación de Seguridad</h2>
          <p className="verify-subtitle">
            Hemos enviado un código de verificación a tu email. Ingrésalo para continuar.
          </p>
        </div>
        <input
          type="text"
          placeholder="Código"
          value={code}
          onChange={e => {
            const numericValue = e.target.value.replace(/\D/g, '');
            setCode(numericValue);
          }}
          maxLength={6}
          inputMode="numeric"
          pattern="[0-9]*"
        />
        {error && <p className="error-message">{error}</p>}
        <button onClick={handleVerify} disabled={isVerifying}>
          {isVerifying ? 'Verificando...' : 'Verificar'}
        </button>
      </div>
    </div>
  );
};

export default Verify2FA;
