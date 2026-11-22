/**
 * Script de prueba para las utilidades JWT
 * Ejecuta este archivo en la consola del navegador para probar las funciones
 */

// Ejemplo de token JWT de prueba (este es solo un ejemplo, no es un token real válido)
const testToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkRyLiBKdWFuIFBlcmV6IiwiZW1haWwiOiJqcGVyZXpAbWVkaXBsYW4uY29tIiwicm9sZSI6Ik1FRElDTyIsImlkIjoxMjMsImZ1bGxuYW1lIjoiRHIuIEp1YW4gUGVyZXoiLCJsaWNlbnNlX251bWJlciI6Ik1FRDEyMzQ1IiwicGhvbmUiOiIrNTIxNTU1MTIzNDU2NyIsImRlcGFydG1lbnQiOnsiaWQiOjEsIm5hbWUiOiJDYXJkaW9sb2fDrWEifSwic3BlY2lhbHR5Ijp7ImlkIjoxLCJuYW1lIjoiQ2FyZGlvbG9nw61hIEludGVydmVuY2lvbmlzdGEifSwic3RhdHVzIjoiQUNUSVZFIiwiaWF0IjoxNTE2MjM5MDIyLCJleHAiOjE1MTYyNDI2MjJ9.sample_signature_here";

// Funciones de utilidad (copia estas en tu código)
const decodeJWT = (token) => {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      console.error('Token JWT inválido: no tiene 3 partes');
      return null;
    }
    const payload = parts[1];
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + (4 - base64.length % 4) % 4, '=');
    const decoded = atob(padded);
    return JSON.parse(decoded);
  } catch (error) {
    console.error('Error al decodificar JWT:', error);
    return null;
  }
};

// Probar la decodificación
console.log('=== PRUEBA DE DECODIFICACIÓN JWT ===');
const decoded = decodeJWT(testToken);
console.log('Token decodificado:', decoded);

// Probar con un token del localStorage (si existe)
console.log('\n=== PRUEBA CON TOKEN DEL LOCALSTORAGE ===');
const realToken = localStorage.getItem('userToken');
if (realToken) {
  console.log('Token encontrado en localStorage');
  const realDecoded = decodeJWT(realToken);
  console.log('Información del usuario:', realDecoded);
  
  // Verificar expiración
  if (realDecoded && realDecoded.exp) {
    const currentTime = Math.floor(Date.now() / 1000);
    const isExpired = realDecoded.exp < currentTime;
    const timeLeft = realDecoded.exp - currentTime;
    
    console.log('¿Token expirado?:', isExpired);
    console.log('Tiempo restante (segundos):', timeLeft);
    console.log('Expira en:', new Date(realDecoded.exp * 1000));
  }
} else {
  console.log('No se encontró token en localStorage');
  console.log('Para probar con un token real, inicia sesión en la aplicación');
}

console.log('\n=== INSTRUCCIONES ===');
console.log('1. Copia este código en la consola del navegador');
console.log('2. Asegúrate de estar logueado en MediPlan');
console.log('3. El script mostrará la información decodificada del token');
console.log('4. Revisa que los datos mostrados coincidan con tu perfil de usuario');

// Función helper para formatear tiempo restante
const formatTimeRemaining = (seconds) => {
  if (seconds <= 0) return 'Expirado';
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  else if (minutes > 0) return `${minutes}m`;
  else return `${secs}s`;
};

// Si hay token real, mostrar info formateada
if (realToken && decoded) {
  console.log('\n=== INFORMACIÓN FORMATEADA ===');
  console.log(`ID: ${decoded.id || decoded.sub || 'N/A'}`);
  console.log(`Nombre: ${decoded.fullname || decoded.name || 'N/A'}`);
  console.log(`Email: ${decoded.email || 'N/A'}`);
  console.log(`Rol: ${decoded.role || 'N/A'}`);
  console.log(`Licencia: ${decoded.license_number || 'N/A'}`);
  console.log(`Departamento: ${decoded.department?.name || 'N/A'}`);
  console.log(`Especialidad: ${decoded.specialty?.name || 'N/A'}`);
  console.log(`Estado: ${decoded.status || 'N/A'}`);
  
  if (decoded.exp) {
    const currentTime = Math.floor(Date.now() / 1000);
    const timeLeft = decoded.exp - currentTime;
    console.log(`Tiempo restante de sesión: ${formatTimeRemaining(timeLeft)}`);
  }
}