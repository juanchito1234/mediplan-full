import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth debe ser usado dentro de un AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    useEffect(() => {
        checkAuthStatus();
    }, []);

    const checkAuthStatus = () => {
        try {
            const token = localStorage.getItem('userToken');
            const userRole = localStorage.getItem('userRole');
            const userData = localStorage.getItem('userData');
            const refreshToken = localStorage.getItem('refreshToken');

            if (token && userRole) {
                setUser({
                    token,
                    role: userRole,
                    data: userData ? JSON.parse(userData) : null
                });
                setIsAuthenticated(true);
            } else {
                setUser(null);
                setIsAuthenticated(false);
            }
        } catch (error) {
            console.error('Error checking auth status:', error);
            setUser(null);
            setIsAuthenticated(false);
        } finally {
            setIsLoading(false);
        }
    };

    const login = (token, role, userData = null, refreshToken = null) => {
        localStorage.setItem('userToken', token);
        localStorage.setItem('userRole', role);
        if (userData) {
            localStorage.setItem('userData', JSON.stringify(userData));
        }
        if (refreshToken) {
            localStorage.setItem('refreshToken', refreshToken);
        }

        const newUser = {
            token,
            role,
            data: userData
        };

        setUser(newUser);
        setIsAuthenticated(true);
    };

    const logout = async () => {
        try {
            // Obtener refreshToken para hacer logout en el backend
            const refreshToken = localStorage.getItem('refreshToken');
            
            // Hacer petición de logout al backend si hay refreshToken
            if (refreshToken) {
                await fetch('http://localhost:3000/api/v1/auth/logout', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ refreshToken }),
                });
            }
        } catch (error) {
            console.error('Error al cerrar sesión en el backend:', error);
        } finally {
            // Limpiar elementos específicos primero
            const itemsToRemove = [
                'userToken',
                'userRole', 
                'userData',
                'refreshToken',
                'tempEmail',
                'userEmail',
                'tempToken',
                'authToken'
            ];
            
            itemsToRemove.forEach(item => {
                localStorage.removeItem(item);
            });
            
            // Luego limpiar todo el localStorage por si hay otros elementos
            localStorage.clear();
            
            // Resetear estado
            setUser(null);
            setIsAuthenticated(false);
            
            // Redirigir al landing page usando window.location para forzar navegación completa
            window.location.href = '/';
        }
    };

    const hasRole = (requiredRole) => {
        if (!user || !user.role) return false;

        // Si es un array de roles, verificar si el usuario tiene alguno
        if (Array.isArray(requiredRole)) {
            return requiredRole.includes(user.role);
        }

        // Verificación de rol específico
        return user.role === requiredRole;
    };

    const hasPermission = (requiredRoles) => {
        if (!user || !user.role) return false;

        // Jerarquía de permisos: ADMIN puede acceder a todo
        if (user.role === 'ADMIN') return true;

        // Verificar si el rol del usuario está en los roles requeridos
        if (Array.isArray(requiredRoles)) {
            return requiredRoles.includes(user.role);
        }

        return user.role === requiredRoles;
    };

    const value = {
        user,
        isLoading,
        isAuthenticated,
        login,
        logout,
        hasRole,
        hasPermission,
        checkAuthStatus
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthContext;