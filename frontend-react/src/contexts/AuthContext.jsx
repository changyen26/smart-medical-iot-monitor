import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [currentDoctor, setCurrentDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userType, setUserType] = useState(null); // 'user' or 'doctor'

  useEffect(() => {
    // 從 localStorage 恢復登入狀態
    const savedUser = localStorage.getItem('currentUser');
    const savedDoctor = localStorage.getItem('currentDoctor');
    const savedToken = localStorage.getItem('token');

    if (savedUser) {
      setCurrentUser(JSON.parse(savedUser));
      setUserType('user');
    } else if (savedDoctor && savedToken) {
      setCurrentDoctor(JSON.parse(savedDoctor));
      setUserType('doctor');
    }

    setLoading(false);
  }, []);

  const userLogin = async (uid) => {
    try {
      const response = await api.userLogin(uid);
      const user = response.data;

      setCurrentUser(user);
      setUserType('user');
      localStorage.setItem('currentUser', JSON.stringify(user));

      return user;
    } catch (error) {
      throw new Error(error.response?.data?.error || '登入失敗');
    }
  };

  const doctorLogin = async (username, password) => {
    try {
      const response = await api.doctorLogin(username, password);
      const { access_token, doctor } = response.data;

      api.setToken(access_token);
      setCurrentDoctor(doctor);
      setUserType('doctor');
      localStorage.setItem('currentDoctor', JSON.stringify(doctor));

      return doctor;
    } catch (error) {
      throw new Error(error.response?.data?.error || '登入失敗');
    }
  };

  const logout = () => {
    setCurrentUser(null);
    setCurrentDoctor(null);
    setUserType(null);
    localStorage.removeItem('currentUser');
    localStorage.removeItem('currentDoctor');
    api.clearToken();
  };

  const value = {
    currentUser,
    currentDoctor,
    userType,
    loading,
    userLogin,
    doctorLogin,
    logout,
    isAuthenticated: !!(currentUser || currentDoctor),
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
