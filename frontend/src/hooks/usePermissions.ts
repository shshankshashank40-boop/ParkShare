import { useAuth } from '../context/AuthContext.tsx';
import { Permission, getDashboardRoute } from '../config/rbac.ts';
import { UserRole } from '../types/index.ts';

export const usePermissions = () => {
  const { user, effectivePermissions, dashboardRoute } = useAuth();

  const hasPermission = (permission: Permission): boolean => {
    if (!user) return false;
    return effectivePermissions.includes(permission);
  };

  const hasAnyPermission = (permissions: Permission[]): boolean => {
    if (!user) return false;
    return permissions.some((p) => effectivePermissions.includes(p));
  };

  const hasRole = (role: UserRole): boolean => {
    if (!user) return false;
    return user.activeRole === role && user.roles.includes(role);
  };

  return {
    activeRole: user?.activeRole || null,
    authorizedRoles: user?.roles || [],
    effectivePermissions,
    dashboardRoute: dashboardRoute || getDashboardRoute(user?.activeRole),
    hasPermission,
    hasAnyPermission,
    hasRole,
  };
};
