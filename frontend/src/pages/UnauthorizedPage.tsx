import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { ROLE_LABELS, getDashboardRoute } from '../config/rbac.ts';
import { UserRole } from '../types/index.ts';

interface UnauthorizedPageProps {
  requiredRoles?: UserRole[];
}

export const UnauthorizedPage: React.FC<UnauthorizedPageProps> = ({ requiredRoles }) => {
  const { user, dashboardRoute } = useAuth();
  const navigate = useNavigate();

  const targetDashboard = dashboardRoute || getDashboardRoute(user?.activeRole);
  const currentRoleLabel = user?.activeRole
    ? ROLE_LABELS[user.activeRole]?.label || user.activeRole
    : 'Guest';

  return (
    <div className="min-h-[75vh] bg-[#F9FAFB] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl border border-gray-100 shadow-xl p-8 text-center space-y-5">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div className="space-y-1.5">
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-rose-600">
            403 Access Denied
          </span>
          <h1 className="text-2xl font-extrabold text-charcoal-900">
            Insufficient Role Permissions
          </h1>
          <p className="text-xs text-gray-500 leading-relaxed">
            Your active session is currently operating as{' '}
            <span className="font-bold text-charcoal-900">{currentRoleLabel}</span>, which is not authorized to view this page.
          </p>
          {requiredRoles && requiredRoles.length > 0 && (
            <p className="text-[11px] text-gray-400 pt-1">
              Required role:{' '}
              {requiredRoles.map((r) => ROLE_LABELS[r]?.label || r).join(' or ')}
            </p>
          )}
        </div>

        <button
          onClick={() => navigate(targetDashboard, { replace: true })}
          className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs sm:text-sm shadow-md shadow-emerald-600/20 flex items-center justify-center space-x-2 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to My Authorized Dashboard</span>
        </button>
      </div>
    </div>
  );
};
