import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Bell,
  Menu,
  X,
  LogOut,
  ChevronDown,
  CheckCircle2,
  Sun,
  Moon,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useTheme } from '../../context/ThemeContext.tsx';
import { usePermissions } from '../../hooks/usePermissions.ts';
import { ROLE_NAVIGATION } from '../../config/navigation.ts';
import { RoleSwitcher } from '../auth/RoleSwitcher.tsx';

export const Navbar: React.FC = () => {
  const { user, logout, notifications, unreadCount, markNotificationsAsRead } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { activeRole, dashboardRoute, hasPermission } = usePermissions();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const authorizedNavItems =
    user && activeRole
      ? (ROLE_NAVIGATION[activeRole] || []).filter((item) => hasPermission(item.permission))
      : [];

  const isNavItemActive = (route: string) => {
    const currentFull = `${location.pathname}${location.search}`;
    if (route.includes('?')) return currentFull === route;
    return location.pathname === route && !location.search;
  };

  return (
    <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to={user ? dashboardRoute : '/'} className="flex items-center space-x-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-md shadow-emerald-600/20 font-bold text-xl">
              P
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight text-charcoal-900">
                Park<span className="text-emerald-600">Share</span>
              </span>
              <span className="hidden sm:inline-block ml-2 text-[10px] uppercase font-semibold tracking-wider px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-100">
                India
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links (Strictly Authorized for Active Role) */}
          <div className="hidden md:flex items-center space-x-1 lg:space-x-2">
            {user ? (
              authorizedNavItems.slice(0, 4).map((item) => (
                <Link
                  key={item.route}
                  to={item.route}
                  className={`px-3 py-2 rounded-lg text-xs lg:text-sm font-medium transition-colors ${
                    isNavItemActive(item.route)
                      ? 'text-emerald-600 bg-emerald-50 font-semibold'
                      : 'text-gray-600 hover:text-charcoal-900 hover:bg-gray-50'
                  }`}
                >
                  {item.label}
                </Link>
              ))
            ) : (
              <>
                <Link
                  to="/search"
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    location.pathname === '/search'
                      ? 'text-emerald-600 bg-emerald-50 font-semibold'
                      : 'text-gray-600 hover:text-charcoal-900 hover:bg-gray-50'
                  }`}
                >
                  Find Parking
                </Link>
                <Link
                  to="/register"
                  className="px-3 py-2 rounded-lg text-sm font-medium text-gray-600 hover:text-charcoal-900 hover:bg-gray-50 transition-colors"
                >
                  List Your Space
                </Link>
              </>
            )}
          </div>

          {/* Right actions */}
          <div className="hidden md:flex items-center space-x-3">
            <button
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-lg text-gray-500 hover:text-charcoal-900 hover:bg-gray-100 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            {user ? (
              <>
                {/* Role Switcher (Shows ONLY roles authorized by backend) */}
                <RoleSwitcher
                  onSwitchComplete={() => {
                    setUserDropdownOpen(false);
                    setNotificationOpen(false);
                  }}
                />

                {/* Notifications */}
                <div className="relative">
                  <button
                    onClick={() => {
                      setNotificationOpen(!notificationOpen);
                      setUserDropdownOpen(false);
                    }}
                    className="p-2 text-gray-500 hover:text-charcoal-900 hover:bg-gray-100 rounded-lg relative transition-colors"
                  >
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 w-4 h-4 bg-emerald-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {notificationOpen && (
                    <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-50">
                      <div className="px-4 py-2 border-b border-gray-100 flex items-center justify-between">
                        <span className="text-xs font-bold text-charcoal-900">Notifications</span>
                        {unreadCount > 0 && (
                          <button
                            onClick={() => markNotificationsAsRead('all')}
                            className="text-[11px] font-semibold text-emerald-600 hover:text-emerald-700 flex items-center space-x-1"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Mark all read</span>
                          </button>
                        )}
                      </div>
                      <div className="max-h-72 overflow-y-auto divide-y divide-gray-50">
                        {notifications.length === 0 ? (
                          <div className="px-4 py-8 text-center text-xs text-gray-400">
                            No notifications yet.
                          </div>
                        ) : (
                          notifications.map((n) => (
                            <div
                              key={n._id}
                              onClick={() => !n.isRead && markNotificationsAsRead(n._id)}
                              className={`px-4 py-3 cursor-pointer hover:bg-gray-50 transition-colors ${
                                !n.isRead ? 'bg-emerald-50/30' : ''
                              }`}
                            >
                              <p className="text-xs font-semibold text-charcoal-900">{n.title}</p>
                              <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{n.message}</p>
                              <span className="text-[10px] text-gray-400 mt-1 block">
                                {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* User Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => {
                      setUserDropdownOpen(!userDropdownOpen);
                      setNotificationOpen(false);
                    }}
                    className="flex items-center space-x-2 pl-2 pr-3 py-1.5 rounded-full hover:bg-gray-100 border border-gray-200 transition-colors"
                  >
                    <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-xs font-semibold text-charcoal-900 max-w-[100px] truncate">{user.name}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                  </button>

                  {userDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-50">
                      <div className="px-4 py-2 border-b border-gray-100">
                        <p className="text-xs font-bold text-charcoal-900 truncate">{user.name}</p>
                        <p className="text-[11px] text-gray-400 truncate">{user.email}</p>
                      </div>

                      {authorizedNavItems.map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.route}
                            to={item.route}
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center space-x-2.5 px-4 py-2 text-xs text-gray-700 hover:bg-gray-50"
                          >
                            <Icon className="w-4 h-4 text-gray-400" />
                            <span>{item.label}</span>
                          </Link>
                        );
                      })}

                      {!authorizedNavItems.some((i) => i.route === '/profile') && (
                        <Link
                          to="/profile"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center space-x-2.5 px-4 py-2 text-xs text-gray-700 hover:bg-gray-50"
                        >
                          <UserIcon className="w-4 h-4 text-gray-400" />
                          <span>Profile &amp; Settings</span>
                        </Link>
                      )}

                      <div className="border-t border-gray-100 my-1" />
                      <button
                        onClick={async () => {
                          setUserDropdownOpen(false);
                          await logout();
                          navigate('/');
                        }}
                        className="w-full flex items-center space-x-2.5 px-4 py-2 text-xs text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-semibold text-gray-700 hover:text-charcoal-900 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm shadow-emerald-600/20 transition-all hover:scale-[1.02]"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>

          {/* Mobile hamburger */}
          <div className="flex items-center md:hidden space-x-2">
            <button
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 text-gray-500 hover:text-charcoal-900 rounded-lg"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5" />}
            </button>
            {user && (
              <button
                onClick={() => setNotificationOpen(!notificationOpen)}
                className="p-2 text-gray-500 hover:text-charcoal-900 rounded-lg relative"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-3.5 h-3.5 bg-emerald-600 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
            )}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-gray-600 hover:text-charcoal-900 rounded-lg"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu (Dynamically filtered by Role & Permissions) */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-gray-100 bg-white px-4 pt-3 pb-6 space-y-3">
          {user ? (
            <>
              <div className="px-3 py-2 flex items-center justify-between border-b border-gray-100">
                <div>
                  <p className="text-xs font-bold text-charcoal-900">{user.name}</p>
                  <p className="text-[11px] text-gray-400">{user.email}</p>
                </div>
                <RoleSwitcher onSwitchComplete={() => setMobileMenuOpen(false)} />
              </div>

              {authorizedNavItems.map((item) => (
                <Link
                  key={item.route}
                  to={item.route}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-3 py-2 rounded-lg text-sm font-medium ${
                    isNavItemActive(item.route)
                      ? 'bg-emerald-50 text-emerald-700 font-bold'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {item.label}
                </Link>
              ))}

              <button
                onClick={async () => {
                  setMobileMenuOpen(false);
                  await logout();
                  navigate('/');
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/search"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Find Parking
              </Link>
              <div className="pt-3 flex flex-col space-y-2 border-t border-gray-100">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2 text-sm font-semibold text-gray-700 border border-gray-200 rounded-lg"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2 text-sm font-semibold text-white bg-emerald-600 rounded-lg shadow"
                >
                  Get Started
                </Link>
              </div>
            </>
          )}
        </div>
      )}
    </nav>
  );
};
