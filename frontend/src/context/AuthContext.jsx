import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api.js';

const AuthContext = createContext(null);

// Parse JWT token payload safely
function parseJwt(token) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

// Strict Client-Side Validators
export const validators = {
  isValidEmail: (email) => {
    if (!email || typeof email !== 'string') return false;
    const re = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return re.test(email.trim());
  },
  isValidPassword: (password) => {
    return typeof password === 'string' && password.length >= 6;
  },
  validateLogin: (email, password) => {
    const errors = {};
    if (!email || !email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!validators.isValidEmail(email)) {
      errors.email = 'Please enter a valid email address (e.g. name@company.com).';
    }

    if (!password) {
      errors.password = 'Password is required.';
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }
    return errors;
  },
  validateRegister: ({ name, email, password, confirmPassword }) => {
    const errors = {};
    if (!name || !name.trim()) {
      errors.name = 'Full name is required.';
    } else if (name.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters.';
    }

    if (!email || !email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!validators.isValidEmail(email)) {
      errors.email = 'Please provide a valid corporate or personal email.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    return errors;
  }
};

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('neuro_token') || '');
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  // Validate token integrity and expiration on mount
  useEffect(() => {
    async function initAuth() {
      if (!token) {
        setLoading(false);
        return;
      }

      const decoded = parseJwt(token);
      if (!decoded || (decoded.exp && decoded.exp * 1000 < Date.now())) {
        console.warn('[Auth] Token expired or corrupt. Clearing session.');
        logout();
        setLoading(false);
        return;
      }

      try {
        const res = await api.auth.getMe();
        const currentUser = res.user || res.vendor;
        if (res.success && currentUser) {
          setUser(currentUser);
        } else {
          logout();
        }
      } catch (err) {
        console.warn('[Auth] Session validation failed:', err.message);
        logout();
      } finally {
        setLoading(false);
      }
    }

    initAuth();

    const handleExpired = () => {
      logout();
      setAuthError('Your session has expired. Please sign in again.');
    };

    window.addEventListener('neuro_auth_expired', handleExpired);
    return () => window.removeEventListener('neuro_auth_expired', handleExpired);
  }, [token]);

  // Strict Login Function
  const login = async (email, password) => {
    setAuthError('');
    const validationErrors = validators.validateLogin(email, password);
    if (Object.keys(validationErrors).length > 0) {
      const firstError = Object.values(validationErrors)[0];
      setAuthError(firstError);
      throw new Error(firstError);
    }

    const res = await api.auth.login({
      email: email.trim().toLowerCase(),
      password
    });

    const currentUser = res.user || res.vendor;
    if (res.token && currentUser) {
      localStorage.setItem('neuro_token', res.token);
      setToken(res.token);
      setUser(currentUser);
      return currentUser;
    }

    throw new Error('Unexpected response during authentication.');
  };

  // Strict Register Function
  const register = async (userData) => {
    setAuthError('');
    const validationErrors = validators.validateRegister(userData);
    if (Object.keys(validationErrors).length > 0) {
      const firstError = Object.values(validationErrors)[0];
      setAuthError(firstError);
      throw new Error(firstError);
    }

    const res = await api.auth.register({
      name: userData.name.trim(),
      email: userData.email.trim().toLowerCase(),
      password: userData.password,
      company: userData.company ? userData.company.trim() : ''
    });

    const currentUser = res.user || res.vendor;
    if (res.token && currentUser) {
      localStorage.setItem('neuro_token', res.token);
      setToken(res.token);
      setUser(currentUser);
      return { user: currentUser, vendor: currentUser, initialApiKey: res.initialApiKey };
    }

    throw new Error('Registration failed.');
  };

  const logout = () => {
    localStorage.removeItem('neuro_token');
    setToken('');
    setUser(null);
  };

  const refreshUser = async () => {
    try {
      const res = await api.auth.getMe();
      const currentUser = res.user || res.vendor;
      if (res.success && currentUser) {
        setUser(currentUser);
      }
    } catch (err) {
      console.warn('Failed to refresh user:', err);
    }
  };

  const isSuperAdmin = user?.role === 'superadmin' || user?.role === 'admin';
  const isClient = user?.role === 'client' || user?.role === 'vendor' || !isSuperAdmin;
  const isTenant = isClient; // Backward compatibility alias

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        authError,
        setAuthError,
        login,
        register,
        logout,
        refreshUser,
        isAuthenticated: !!token && !!user,
        isSuperAdmin,
        isClient,
        isTenant
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
export default AuthProvider;
