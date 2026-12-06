import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('ecobasket_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('ecobasket_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('ecobasket_token')));

  // Verify token validity on initial app mount
  useEffect(() => {
    const verifySession = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await authAPI.getProfile();
        setUser(res.data.data);
        localStorage.setItem('ecobasket_user', JSON.stringify(res.data.data));
      } catch {
        localStorage.removeItem('ecobasket_token');
        localStorage.removeItem('ecobasket_user');
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    verifySession();
  }, [token]);

  const saveSession = (userData, jwtToken) => {
    localStorage.setItem('ecobasket_token', jwtToken);
    localStorage.setItem('ecobasket_user', JSON.stringify(userData));
    setToken(jwtToken);
    setUser(userData);
  };

  const login = async (email, password) => {
    const res = await authAPI.login({ email, password });
    const { user: userData, token: jwtToken } = res.data.data;
    saveSession(userData, jwtToken);
    return userData;
  };

  const register = async (name, email, password) => {
    const res = await authAPI.register({ name, email, password });
    const { user: userData, token: jwtToken } = res.data.data;
    saveSession(userData, jwtToken);
    return userData;
  };

  const logout = () => {
    localStorage.removeItem('ecobasket_token');
    localStorage.removeItem('ecobasket_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
