import { useState, useEffect } from 'react';

const useAuth = () => {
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

            console.log('[Auth] Verificando estado de auth:', {
                hasToken: !!token,
                hasRole: !!userRole,
                hasRefreshToken: !!refreshToken
            });

            if (token && userRole) {
                setUser({
                    token,
                    role: userRole,
                    data: userData ? JSON.parse(userData) : null
                });
                setIsAuthenticated(true);
                console.log('[Auth] Usuario autenticado:', userRole);
            } else {
                setUser(null);
                setIsAuthenticated(false);
                console.log('[Auth] Usuario no autenticado');
            }
        } catch (error) {
            console.error('Error checking auth status:', error);
            setUser(null);
            setIsAuthenticated(false);
        } finally {
            setIsLoading(false);
        }
    };

    const login = (token, role, userData = null) => {
        console.log('[Auth] useAuth.login ejecutándose con:', { token: token?.substring(0, 20) + '...', role, userData });

        localStorage.setItem('userToken', token);
        localStorage.setItem('userRole', role);
        if (userData) {
            localStorage.setItem('userData', JSON.stringify(userData));
        }

        setUser({
            token,
            role,
            data: userData
        });
        setIsAuthenticated(true);

        console.log('[Auth] Login completado. Estado actualizado:', {
            isAuthenticated: true,
            userRole: role
        });
    };

    const logout = () => {
        localStorage.removeItem('userToken');
        localStorage.removeItem('userRole');
        localStorage.removeItem('userData');
        localStorage.removeItem('refreshToken');
        setUser(null);
        setIsAuthenticated(false);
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

    return {
        user,
        isLoading,
        isAuthenticated,
        login,
        logout,
        hasRole,
        hasPermission,
        checkAuthStatus
    };
};

export default useAuth;