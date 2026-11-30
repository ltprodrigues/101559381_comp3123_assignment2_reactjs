import { createContext, useEffect, useState } from 'react';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [token, setToken] = useState(
        () => localStorage.getItem('token')
    );
    const [sessionMessage, setSessionMessage] = useState('');

    const login = (newToken) => {
        localStorage.setItem('token', newToken);
        setSessionMessage('');
        setToken(newToken);
    };

    const logout = () => {
        localStorage.removeItem('token');
        setSessionMessage('');
        setToken(null);
    };

    const clearSessionMessage = () => {
        setSessionMessage('');
    };

    useEffect(() => {
        const handleStorage = (event) => {
            if (event.key === 'token' || event.key === null) {
                setSessionMessage('');
                setToken(localStorage.getItem('token'));
            }
        };

        const handleSessionExpired = () => {
            localStorage.removeItem('token');
            setSessionMessage(
                'Your session is invalid or has expired. Please log in again.'
            );
            setToken(null);
        };

        window.addEventListener('storage', handleStorage);
        window.addEventListener(
            'session-expired',
            handleSessionExpired
        );

        return () => {
            window.removeEventListener('storage', handleStorage);
            window.removeEventListener(
                'session-expired',
                handleSessionExpired
            );
        };
    }, []);

    return (
        <AuthContext.Provider
            value={{
                token,
                isAuthenticated: Boolean(token),
                sessionMessage,
                clearSessionMessage,
                login,
                logout
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}