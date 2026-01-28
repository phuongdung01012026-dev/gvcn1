import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

interface User {
  id: string;
  username: string;
  name: string;
  role: 'admin' | 'app';
  avatar?: string;
}

interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check localStorage on mount
    const storedUser = localStorage.getItem('hms_user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  const login = async (u: string, p: string) => {
    // Mock Authentication Logic
    // In a real app, this would call provider.login() or an API endpoint
    await new Promise(resolve => setTimeout(resolve, 500)); // Fake latency

    if (u === 'gv' && p === '123') {
      const userData: User = { 
        id: 'u_teacher', 
        username: 'gv', 
        name: 'Nguyễn Văn Teacher', 
        role: 'admin' 
      };
      setUser(userData);
      localStorage.setItem('hms_user', JSON.stringify(userData));
      return true;
    } 
    
    if (u === 'ph' && p === '123') {
      const userData: User = { 
        id: 'u_parent', 
        username: 'ph', 
        name: 'Phụ huynh bé An', 
        role: 'app' 
      };
      setUser(userData);
      localStorage.setItem('hms_user', JSON.stringify(userData));
      return true;
    }

    return false;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('hms_user');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user, loading }}>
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
