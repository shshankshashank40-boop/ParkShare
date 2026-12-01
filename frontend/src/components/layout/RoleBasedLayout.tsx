import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { usePermissions } from '../../hooks/usePermissions.ts';
import { ROLE_NAVIGATION, NavItemConfig } from '../../config/navigation.ts';
import { ROLE_LABELS, ROLES } from '../../config/rbac.ts';

interface RoleBasedLayoutProps {
  children: React.ReactNode;
}

export const RoleBasedLayout: React.FC<RoleBasedLayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const { activeRole, hasPermission } = usePermissions();
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  if (!user || !activeRole) {
    return <>{children}</>;
  }

  const rawItems = ROLE_NAVIGATION[activeRole] || [];
  const navItems: NavItemConfig[] = rawItems.filter((item) => hasPermission(item.permission));
  const roleMeta = ROLE_LABELS[activeRole] || ROLE_LABELS[ROLES.DRIVER];

  const isRouteActive = (route: string) => {
    const currentFull = `${location.pathname}${location.search}`;
    if (route.includes('?')) {
      return currentFull === route;
    }
    return location.pathname === route && !location.search;
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-[#F9FAFB]">
      {/* Collapsible Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col border-r border-gray-200 bg-white transition-all duration-200 shrink-0 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          {!collapsed && (
            <div className="min-w-0">
              <span
                className={`inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${roleMeta.badgeClass}`}
              >
                {roleMeta.label}
              </span>
              {user.organizationName && activeRole === ROLES.CORPORATE_MANAGER && (
                <p className="text-[11px] font-semibold text-gray-500 truncate mt-1">
                  {user.organizationName}
                </p>
              )}
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-gray-400 hover:text-charcoal-900 hover:bg-gray-100 transition-colors ml-auto"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isRouteActive(item.route);
            return (
              <div key={item.route}>
                <Link
                  to={item.route}
                  title={collapsed ? item.label : undefined}
                  className={`flex items-center ${
                    collapsed ? 'justify-center px-2' : 'space-x-3 px-3.5'
                  } py-2.5 rounded-xl text-xs font-bold transition-all ${
                    active
                      ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                      : 'text-gray-600 hover:bg-emerald-50 hover:text-emerald-700'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>

                {!collapsed && item.children && item.children.length > 0 && (
                  <div className="ml-6 mt-1 space-y-1 border-l border-gray-200 pl-3">
                    {item.children
                      .filter((c) => hasPermission(c.permission))
                      .map((child) => (
                        <Link
                          key={child.route}
                          to={child.route}
                          className={`block py-1.5 text-[11px] font-semibold transition-colors ${
                            isRouteActive(child.route)
                              ? 'text-emerald-600'
                              : 'text-gray-500 hover:text-charcoal-900'
                          }`}
                        >
                          {child.label}
                        </Link>
                      ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="p-3 border-t border-gray-100">
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/login');
            }}
            title={collapsed ? 'Sign Out' : undefined}
            className={`w-full flex items-center ${
              collapsed ? 'justify-center px-2' : 'space-x-3 px-3.5'
            } py-2.5 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 transition-colors`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Role Workspace */}
      <div className="flex-1 min-w-0 pb-20 md:pb-0">{children}</div>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-200 px-2 py-1.5 flex items-center justify-around shadow-lg">
        {navItems.slice(0, 4).map((item) => {
          const Icon = item.icon;
          const active = isRouteActive(item.route);
          return (
            <Link
              key={item.route}
              to={item.route}
              className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl text-[10px] font-bold transition-colors ${
                active ? 'text-emerald-600' : 'text-gray-500 hover:text-charcoal-900'
              }`}
            >
              <Icon className={`w-4 h-4 mb-0.5 ${active ? 'text-emerald-600' : 'text-gray-400'}`} />
              <span className="truncate max-w-[70px]">{item.label.split(' ')[0]}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};
