import React, { createContext, useContext, useState } from 'react';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('safelink_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('safelink_token') || null);

  const setSession = (userData, jwtToken) => {
    setUser(userData);
    setToken(jwtToken);
    localStorage.setItem('safelink_user', JSON.stringify(userData));
    localStorage.setItem('safelink_token', jwtToken);
  };

  const updateUser = (partialUser) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...partialUser };
      localStorage.setItem('safelink_user', JSON.stringify(updated));
      return updated;
    });
  };

  const login = async (email, password) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (data.success && data.user && data.token) {
        setSession(data.user, data.token);
        return { success: true, user: data.user };
      }
      return { success: false, message: data.message };
    } catch (err) {
      return { success: false, message: 'No se pudo conectar con el servidor central.' };
    }
  };

  const logout = async () => {
    const activeToken = localStorage.getItem('safelink_token');
    if (activeToken) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${activeToken}` }
        });
      } catch {
        // continuar cierre de sesión local incluso si el servidor no responde
      }
    }
    setUser(null);
    setToken(null);
    localStorage.removeItem('safelink_user');
    localStorage.removeItem('safelink_token');
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, setSession, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
