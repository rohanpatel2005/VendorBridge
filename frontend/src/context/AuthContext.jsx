import React, { createContext, useState, useEffect, useContext } from 'react';
import authService from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Initialize auth state: check if token exists and fetch user details
  const checkAuthState = async () => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const response = await authService.getCurrentUser();
        if (response.success && response.user) {
          // Response user may contain id, role. Let's merge standard properties or expand them later
          setUser(response.user);
        } else {
          localStorage.removeItem('token');
        }
      } catch (error) {
        console.error('Auth check error:', error);
        localStorage.removeItem('token');
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    checkAuthState();

    // Listen for axios interceptor's auto logout signal
    const handleAutoLogout = () => {
      setUser(null);
      localStorage.removeItem('token');
    };

    window.addEventListener('auth-logout', handleAutoLogout);
    return () => {
      window.removeEventListener('auth-logout', handleAutoLogout);
    };
  }, []);

  // Login handler
  const login = async (email, password) => {
    setLoading(true);
    try {
      const data = await authService.login(email, password);
      if (data.success) {
        localStorage.setItem('token', data.accessToken);
        setUser(data.user);
        return { success: true };
      }
      return { success: false, errors: data.errors || { message: 'Login failed' } };
    } catch (error) {
      const responseErrors = error.response?.data?.errors || { message: error.response?.data?.message || 'Login failed' };
      return { success: false, errors: responseErrors };
    } finally {
      setLoading(false);
    }
  };

  // Register handler
  const register = async (name, email, password, role) => {
    setLoading(true);
    try {
      const data = await authService.register(name, email, password, role);
      if (data.success) {
        localStorage.setItem('token', data.accessToken);
        setUser(data.user);
        return { success: true };
      }
      return { success: false, errors: data.errors || { message: 'Registration failed' } };
    } catch (error) {
      const responseErrors = error.response?.data?.errors || { message: error.response?.data?.message || 'Registration failed' };
      return { success: false, errors: responseErrors };
    } finally {
      setLoading(false);
    }
  };

  // Logout handler
  const logout = async () => {
    setLoading(true);
    try {
      await authService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
      localStorage.removeItem('token');
      setLoading(false);
    }
  };

  const value = {
    user,
    loading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
