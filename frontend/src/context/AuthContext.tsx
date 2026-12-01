import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole, Vehicle, NotificationItem } from '../types/index.ts';
import { Permission, ROLES, getDashboardRoute } from '../config/rbac.ts';
import { api } from '../services/api.ts';

interface AuthContextType {
  user: User | null;
  effectivePermissions: Permission[];
  dashboardRoute: string;
  vehicles: Vehicle[];
  notifications: NotificationItem[];
  unreadCount: number;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ user: User; dashboardRoute: string }>;
  register: (data: any) => Promise<{ user: User; dashboardRoute: string }>;
  logout: () => Promise<void>;
  switchRole: (role: UserRole) => Promise<{ user: User; dashboardRoute: string }>;
  refreshUser: () => Promise<void>;
  refreshVehicles: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  markNotificationsAsRead: (id?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [effectivePermissions, setEffectivePermissions] = useState<Permission[]>([]);
  const [dashboardRoute, setDashboardRoute] = useState<string>('/login');
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const applyAuthData = (data: any) => {
    const nextUser: User | null = data?.user || null;
    setUser(nextUser);
    setEffectivePermissions(data?.effectivePermissions || []);
    setDashboardRoute(data?.dashboardRoute || getDashboardRoute(nextUser?.activeRole));
  };

  const clearRoleCachedData = () => {
    setVehicles([]);
  };

  const refreshUser = async () => {
    try {
      const data: any = await api.get('/auth/me');
      applyAuthData(data);
    } catch {
      setUser(null);
      setEffectivePermissions([]);
      setDashboardRoute('/login');
    }
  };

  const refreshVehicles = async () => {
    if (!user || user.activeRole !== ROLES.DRIVER) {
      setVehicles([]);
      return;
    }
    try {
      const data: any = await api.get('/vehicles');
      setVehicles(data.vehicles || []);
    } catch {
      setVehicles([]);
    }
  };

  const refreshNotifications = async () => {
    if (!user) return;
    try {
      const data: any = await api.get('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      setNotifications([]);
      setUnreadCount(0);
    }
  };

  const markNotificationsAsRead = async (id = 'all') => {
    try {
      await api.patch(`/notifications/${id}/read`);
      await refreshNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      setIsLoading(true);
      await refreshUser();
      setIsLoading(false);
    };
    initAuth();
  }, []);

  useEffect(() => {
    if (user) {
      if (user.activeRole === ROLES.DRIVER) {
        refreshVehicles();
      } else {
        clearRoleCachedData();
      }
      refreshNotifications();
      const interval = setInterval(refreshNotifications, 15000);
      const handleFocus = () => refreshNotifications();
      window.addEventListener('focus', handleFocus);
      return () => {
        clearInterval(interval);
        window.removeEventListener('focus', handleFocus);
      };
    } else {
      clearRoleCachedData();
      setNotifications([]);
      setUnreadCount(0);
    }
  }, [user?._id, user?.activeRole]);

  const login = async (email: string, password: string) => {
    const data: any = await api.post('/auth/login', { email, password });
    clearRoleCachedData();
    applyAuthData(data);
    return {
      user: data.user,
      dashboardRoute: data.dashboardRoute || getDashboardRoute(data.user?.activeRole),
    };
  };

  const register = async (formData: any) => {
    const data: any = await api.post('/auth/register', formData);
    clearRoleCachedData();
    applyAuthData(data);
    return {
      user: data.user,
      dashboardRoute: data.dashboardRoute || getDashboardRoute(data.user?.activeRole),
    };
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
      setEffectivePermissions([]);
      setDashboardRoute('/login');
      clearRoleCachedData();
      setNotifications([]);
      setUnreadCount(0);
    }
  };

  const switchRole = async (role: UserRole) => {
    clearRoleCachedData();
    const data: any = await api.post('/auth/switch-role', { role });
    applyAuthData(data);
    return {
      user: data.user,
      dashboardRoute: data.dashboardRoute || getDashboardRoute(data.user?.activeRole),
    };
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        effectivePermissions,
        dashboardRoute,
        vehicles,
        notifications,
        unreadCount,
        isLoading,
        login,
        register,
        logout,
        switchRole,
        refreshUser,
        refreshVehicles,
        refreshNotifications,
        markNotificationsAsRead,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
