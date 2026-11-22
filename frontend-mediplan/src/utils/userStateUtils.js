/**
 * Utility function to toggle user status (ACTIVE/INACTIVE)
 * @param {string} userId - ID of the user to toggle
 * @param {string} currentStatus - Current status of the user ('ACTIVE' or 'INACTIVE')
 * @param {function} setStateFunction - State setter function to update the users list
 * @param {string} userType - Type of user for the success message (paciente, médico, enfermero, administrador)
 */
export const toggleUserStatus = async (userId, currentStatus, setStateFunction, userType = 'usuario') => {
    try {
        const token = localStorage.getItem('userToken');
        if (!token) {
            alert('No se encontró token de autenticación. Por favor, inicia sesión nuevamente.');
            return false;
        }

        const newStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';

        const response = await fetch(`${import.meta.env.VITE_API_URL}/users/state/${userId}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({
                status: newStatus,
            }),
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || data.msg || 'Hubo un error al cambiar el estado del usuario');
            return false;
        }

        // Actualizar el estado del usuario localmente para reflejar el cambio
        setStateFunction((prev) =>
            prev.map((user) =>
                user.id === userId
                    ? { ...user, status: newStatus }
                    : user
            )
        );

        alert(`${userType.charAt(0).toUpperCase() + userType.slice(1)} ${currentStatus === 'ACTIVE' ? 'desactivado' : 'activado'} correctamente`);
        return true;
    } catch (error) {
        console.error('Error al cambiar el estado del usuario:', error);
        alert('Error al conectar con el servidor');
        return false;
    }
};

/**
 * Get user status display text
 * @param {string} status - User status ('ACTIVE', 'INACTIVE', 'PENDING')
 * @returns {string} - Display text for the status
 */
export const getStatusText = (status) => {
    switch (status) {
        case 'ACTIVE': return 'activo';
        case 'PENDING': return 'pendiente';
        case 'INACTIVE': return 'inactivo';
        default: return status?.toLowerCase() || 'desconocido';
    }
};

/**
 * Get CSS class for status badge
 * @param {string} status - User status ('ACTIVE', 'INACTIVE', 'PENDING')
 * @returns {string} - CSS class name
 */
export const getStatusClass = (status) => {
    return getStatusText(status);
};