import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.tsx';
import { usePermissions } from '../../hooks/usePermissions.ts';
import { Permission } from '../../config/rbac.ts';
import { UserRole } from '../../types/index.ts';
import { UnauthorizedPage } from '../../pages/UnauthorizedPage.tsx';

interface RoleRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
  requiredPermission?: Permission;
}

export const RoleRoute: React.FC<RoleRouteProps> = ({
  children,
  allowedRoles,
  requiredPermission,
}) => {
  const { user, isLoading } = useAuth();
  const { hasPermission } = usePermissions();

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-semibold text-gray-500">Checking role authorization...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Strictly validate against backend-verified activeRole and roles array
  const isRoleAuthorized =
    !allowedRoles ||
    (allowedRoles.includes(user.activeRole) && user.roles.includes(user.activeRole));

  const isPermissionAuthorized = !requiredPermission || hasPermission(requiredPermission);

  if (!isRoleAuthorized || !isPermissionAuthorized) {
    return <UnauthorizedPage requiredRoles={allowedRoles} />;
  }

  return <>{children}</>;
};
