/**
 * Utilidades para manejar JWT tokens
 */

/**
 * Decodifica un JWT token sin verificar la firma
 * @param {string} token - El JWT token a decodificar
 * @returns {object|null} - El payload decodificado o null si hay error
 */
export const decodeJWT = (token) => {
  try {
    // JWT está compuesto por 3 partes separadas por puntos: header.payload.signature
    const parts = token.split('.');

    if (parts.length !== 3) {
      console.error('Token JWT inválido: no tiene 3 partes');
      return null;
    }

    // El payload es la segunda parte (índice 1)
    const payload = parts[1];

    // Decodificar Base64 URL (reemplazar caracteres específicos)
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');

    // Agregar padding si es necesario
    const padded = base64.padEnd(base64.length + (4 - base64.length % 4) % 4, '=');

    // Decodificar de Base64 a string
    const decoded = atob(padded);

    // Parsear JSON
    return JSON.parse(decoded);
  } catch (error) {
    console.error('Error al decodificar JWT:', error);
    return null;
  }
};

/**
 * Obtiene información del usuario desde el token almacenado en localStorage
 * @returns {object|null} - Información del usuario o null si no hay token
 */
export const getUserFromToken = () => {
  try {
    const token = localStorage.getItem('userToken');

    if (!token) {
      console.warn('No se encontró token en localStorage');
      return null;
    }

    const decoded = decodeJWT(token);

    if (!decoded) {
      console.error('No se pudo decodificar el token');
      return null;
    }

    return {
      id: decoded.id || decoded.userId || decoded.sub || decoded.user_id,
      email: decoded.email,
      role: decoded.role,
      fullname: decoded.fullname || decoded.name || decoded.full_name,
      phone: decoded.phone,
      department: decoded.department,
      specialty: decoded.specialty,
      license_number: decoded.license_number,
      date_of_birth: decoded.date_of_birth,
      status: decoded.status,
      createdAt: decoded.createdAt,
      updatedAt: decoded.updatedAt,
      // Información del token
      iat: decoded.iat, // Issued at
      exp: decoded.exp, // Expiration time
      iss: decoded.iss,  // Issuer
      // Mantener el token completo decodificado para debug
      _tokenPayload: decoded
    };
  } catch (error) {
    console.error('Error al obtener usuario del token:', error);
    return null;
  }
};

/**
 * Verifica si el token ha expirado
 * @param {string} token - El JWT token a verificar
 * @returns {boolean} - true si el token ha expirado, false en caso contrario
 */
export const isTokenExpired = (token) => {
  try {
    const decoded = decodeJWT(token);

    if (!decoded || !decoded.exp) {
      return true;
    }

    // exp está en segundos, Date.now() está en milisegundos
    const currentTime = Math.floor(Date.now() / 1000);

    return decoded.exp < currentTime;
  } catch (error) {
    console.error('Error al verificar expiración del token:', error);
    return true;
  }
};

/**
 * Obtiene el tiempo restante hasta la expiración del token
 * @param {string} token - El JWT token a verificar
 * @returns {number} - Segundos hasta la expiración, 0 si ya expiró
 */
export const getTimeUntilExpiration = (token) => {
  try {
    const decoded = decodeJWT(token);

    if (!decoded || !decoded.exp) {
      return 0;
    }

    const currentTime = Math.floor(Date.now() / 1000);
    const timeLeft = decoded.exp - currentTime;

    return Math.max(0, timeLeft);
  } catch (error) {
    console.error('Error al calcular tiempo de expiración:', error);
    return 0;
  }
};

/**
 * Formatea el tiempo restante en formato legible
 * @param {number} seconds - Segundos restantes
 * @returns {string} - Tiempo formateado (ej: "2h 30m", "45m", "30s")
 */
export const formatTimeRemaining = (seconds) => {
  if (seconds <= 0) return 'Expirado';

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  } else if (minutes > 0) {
    return `${minutes}m`;
  } else {
    return `${secs}s`;
  }
};

/**
 * Verifica si el usuario tiene un rol específico basado en el token
 * @param {string|array} requiredRole - Rol(es) requerido(s)
 * @returns {boolean} - true si el usuario tiene el rol, false en caso contrario
 */
export const hasRoleFromToken = (requiredRole) => {
  try {
    const user = getUserFromToken();

    if (!user || !user.role) {
      return false;
    }

    if (Array.isArray(requiredRole)) {
      return requiredRole.includes(user.role);
    }

    return user.role === requiredRole;
  } catch (error) {
    console.error('Error al verificar rol desde token:', error);
    return false;
  }
};