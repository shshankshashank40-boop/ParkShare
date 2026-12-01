import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, CheckCircle2, Car, Layers, Building2, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { ROLE_LABELS, ROLES } from '../../config/rbac.ts';
import { UserRole } from '../../types/index.ts';

const ROLE_ICONS: Record<UserRole, any> = {
  [ROLES.DRIVER]: Car,
  [ROLES.PARKING_OWNER]: Layers,
  [ROLES.CORPORATE_MANAGER]: Building2,
  [ROLES.SECURITY_GUARD]: Shield,
  [ROLES.ADMIN]: Shield,
};

export const RoleSwitcher: React.FC<{ onSwitchComplete?: () => void }> = ({
  onSwitchComplete,
}) => {
  const { user, switchRole } = useAuth();
  const [open, setOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const navigate = useNavigate();

  if (!user) return null;

  const activeMeta = ROLE_LABELS[user.activeRole] || ROLE_LABELS[ROLES.DRIVER];
  const ActiveIcon = ROLE_ICONS[user.activeRole] || Car;
  const authorizedRoles = user.roles || [];
  const isDriverWithoutAdmin =
    user.activeRole === ROLES.DRIVER && !authorizedRoles.includes(ROLES.ADMIN);

  // Single-role users and active Driver sessions get a read-only role badge (no Parking Owner dropdown)
  if (authorizedRoles.length <= 1 || isDriverWithoutAdmin) {
    return (
      <div
        className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold ${activeMeta.badgeClass}`}
      >
        <ActiveIcon className="w-3.5 h-3.5" />
        <span>{activeMeta.label}</span>
      </div>
    );
  }

  const handleSelectRole = async (role: UserRole) => {
    if (role === user.activeRole) {
      setOpen(false);
      return;
    }
    setSwitching(true);
    try {
      const res = await switchRole(role);
      setOpen(false);
      onSwitchComplete?.();
      navigate(res.dashboardRoute, { replace: true });
    } catch (err: any) {
      alert(err.message || 'Role switch denied by server');
    } finally {
      setSwitching(false);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        disabled={switching}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-all ${activeMeta.badgeClass}`}
      >
        <ActiveIcon className="w-3.5 h-3.5" />
        <span>{switching ? 'Switching...' : activeMeta.label}</span>
        <ChevronDown className="w-3.5 h-3.5 opacity-70" />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-gray-100 py-1.5 z-50">
          <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400 border-b border-gray-100">
            Authorized Roles
          </div>
          {authorizedRoles.map((r) => {
            const meta = ROLE_LABELS[r] || ROLE_LABELS[ROLES.DRIVER];
            const Icon = ROLE_ICONS[r] || Car;
            const isActive = r === user.activeRole;
            return (
              <button
                key={r}
                type="button"
                onClick={() => handleSelectRole(r)}
                className={`w-full flex items-center space-x-2.5 px-3 py-2 text-xs text-left hover:bg-gray-50 transition-colors ${
                  isActive ? 'font-bold text-emerald-700 bg-emerald-50/40' : 'text-gray-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{meta.label}</span>
                {isActive && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 ml-auto" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
