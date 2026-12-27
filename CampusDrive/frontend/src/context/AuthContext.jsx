import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('cd_access_token'));
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cd_user') || 'null');
    } catch {
      return null;
    }
  });
  const [tenantData, setTenantData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [needsTenant, setNeedsTenant] = useState(false);

  const fetchTenantInfo = useCallback(async () => {
    const activeToken = localStorage.getItem('cd_access_token');
    if (!activeToken) {
      setTenantData(null);
      setNeedsTenant(false);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/tenants/me');
      setTenantData(data);
      if (data.user) {
        setUser(data.user);
        localStorage.setItem('cd_user', JSON.stringify(data.user));
      }
      setNeedsTenant(false);
    } catch (err) {
      if (err.response?.data?.code === 'NO_TENANT') {
        setTenantData(null);
        setNeedsTenant(true);
      } else if (err.response?.status === 401) {
        localStorage.removeItem('cd_access_token');
        localStorage.removeItem('cd_user');
        setToken(null);
        setUser(null);
        setTenantData(null);
        setNeedsTenant(false);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTenantInfo();
  }, [fetchTenantInfo, token]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    const accessToken = data.session?.access_token;
    if (accessToken) {
      localStorage.setItem('cd_access_token', accessToken);
      localStorage.setItem('cd_user', JSON.stringify(data.user));
      setToken(accessToken);
      setUser(data.user);
    }
    return data;
  };

  const signup = async (fullName, email, password) => {
    const { data } = await api.post('/auth/signup', {
      full_name: fullName,
      email,
      password,
    });
    const accessToken = data.session?.access_token;
    if (accessToken) {
      localStorage.setItem('cd_access_token', accessToken);
      localStorage.setItem('cd_user', JSON.stringify(data.user));
      setToken(accessToken);
      setUser(data.user);
    }
    return data;
  };

  const logout = () => {
    localStorage.removeItem('cd_access_token');
    localStorage.removeItem('cd_user');
    setToken(null);
    setUser(null);
    setTenantData(null);
    setNeedsTenant(false);
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        tenantData,
        loading,
        needsTenant,
        isAuthenticated: Boolean(token),
        login,
        signup,
        logout,
        refreshTenant: fetchTenantInfo,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
