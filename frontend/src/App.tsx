import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { ThemeProvider } from './context/ThemeContext.tsx';
import { ProtectedRoute } from './components/auth/ProtectedRoute.tsx';
import { RoleRoute } from './components/auth/RoleRoute.tsx';
import { RoleBasedLayout } from './components/layout/RoleBasedLayout.tsx';
import { Navbar } from './components/layout/Navbar.tsx';
import { Footer } from './components/layout/Footer.tsx';
import { SplashScreen } from './components/common/SplashScreen.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { SearchPage } from './pages/SearchPage.tsx';
import { ParkingDetailsPage } from './pages/ParkingDetailsPage.tsx';
import { MyBookingsPage } from './pages/MyBookingsPage.tsx';
import { DriverDashboard } from './pages/DriverDashboard.tsx';
import { OwnerDashboard } from './pages/OwnerDashboard.tsx';
import { CorporateDashboard } from './pages/CorporateDashboard.tsx';
import { GuardScannerPage } from './pages/GuardScannerPage.tsx';
import { AdminDashboard } from './pages/AdminDashboard.tsx';
import { VehiclesPage } from './pages/VehiclesPage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { RegisterPage } from './pages/RegisterPage.tsx';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';
import { UnauthorizedPage } from './pages/UnauthorizedPage.tsx';
import { PERMISSIONS, ROLES, getDashboardRoute } from './config/rbac.ts';

const HomeRoute: React.FC = () => {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LandingPage />;
  // Signed-in non-driver operational roles land directly on their authorized dashboard
  if (user && user.activeRole !== ROLES.DRIVER) {
    return <Navigate to={getDashboardRoute(user.activeRole)} replace />;
  }
  return <LandingPage />;
};

const AnimatedRoutes: React.FC = () => {
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
      >
        <Routes location={location}>
          {/* Public Routes */}
          <Route path="/" element={<HomeRoute />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/spaces/:id" element={<ParkingDetailsPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ForgotPasswordPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          {/* Shared Authenticated Profile */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <RoleBasedLayout>
                  <ProfilePage />
                </RoleBasedLayout>
              </ProtectedRoute>
            }
          />

          {/* Driver Routes */}
          <Route
            path="/driver/dashboard"
            element={
              <ProtectedRoute>
                <RoleRoute
                  allowedRoles={[ROLES.DRIVER]}
                  requiredPermission={PERMISSIONS.BOOKING_READ_OWN}
                >
                  <RoleBasedLayout>
                    <DriverDashboard />
                  </RoleBasedLayout>
                </RoleRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/bookings"
            element={
              <ProtectedRoute>
                <RoleRoute
                  allowedRoles={[ROLES.DRIVER]}
                  requiredPermission={PERMISSIONS.BOOKING_READ_OWN}
                >
                  <RoleBasedLayout>
                    <MyBookingsPage />
                  </RoleBasedLayout>
                </RoleRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/bookings/:id"
            element={
              <ProtectedRoute>
                <RoleRoute
                  allowedRoles={[ROLES.DRIVER]}
                  requiredPermission={PERMISSIONS.BOOKING_READ_OWN}
                >
                  <RoleBasedLayout>
                    <MyBookingsPage />
                  </RoleBasedLayout>
                </RoleRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/vehicles"
            element={
              <ProtectedRoute>
                <RoleRoute
                  allowedRoles={[ROLES.DRIVER]}
                  requiredPermission={PERMISSIONS.VEHICLE_MANAGE_OWN}
                >
                  <RoleBasedLayout>
                    <VehiclesPage />
                  </RoleBasedLayout>
                </RoleRoute>
              </ProtectedRoute>
            }
          />

          {/* Parking Owner Routes */}
          <Route
            path="/owner/dashboard"
            element={
              <ProtectedRoute>
                <RoleRoute
                  allowedRoles={[ROLES.PARKING_OWNER]}
                  requiredPermission={PERMISSIONS.EARNINGS_READ_OWN}
                >
                  <RoleBasedLayout>
                    <OwnerDashboard />
                  </RoleBasedLayout>
                </RoleRoute>
              </ProtectedRoute>
            }
          />
          <Route path="/owner" element={<Navigate to="/owner/dashboard" replace />} />

          {/* Corporate Manager Routes */}
          <Route
            path="/corporate/dashboard"
            element={
              <ProtectedRoute>
                <RoleRoute
                  allowedRoles={[ROLES.CORPORATE_MANAGER]}
                  requiredPermission={PERMISSIONS.FACILITY_MANAGE_ASSIGNED}
                >
                  <RoleBasedLayout>
                    <CorporateDashboard />
                  </RoleBasedLayout>
                </RoleRoute>
              </ProtectedRoute>
            }
          />
          <Route path="/corporate" element={<Navigate to="/corporate/dashboard" replace />} />

          {/* Security Guard Routes */}
          <Route
            path="/security/dashboard"
            element={
              <ProtectedRoute>
                <RoleRoute
                  allowedRoles={[ROLES.SECURITY_GUARD]}
                  requiredPermission={PERMISSIONS.FACILITY_READ_ASSIGNED}
                >
                  <RoleBasedLayout>
                    <GuardScannerPage />
                  </RoleBasedLayout>
                </RoleRoute>
              </ProtectedRoute>
            }
          />
          <Route path="/guard" element={<Navigate to="/security/dashboard" replace />} />

          {/* Administrator Routes */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute>
                <RoleRoute
                  allowedRoles={[ROLES.ADMIN]}
                  requiredPermission={PERMISSIONS.PLATFORM_OVERVIEW}
                >
                  <RoleBasedLayout>
                    <AdminDashboard />
                  </RoleBasedLayout>
                </RoleRoute>
              </ProtectedRoute>
            }
          />
          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
};

export const App: React.FC = () => {
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('splash') === '1') return true;
      return !sessionStorage.getItem('parkshare_splash_seen');
    }
    return false;
  });

  const handleSplashComplete = () => {
    sessionStorage.setItem('parkshare_splash_seen', 'true');
    setShowSplash(false);
  };

  const handleReplaySplash = () => {
    setShowSplash(true);
  };

  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          {showSplash && <SplashScreen onComplete={handleSplashComplete} />}

          <div className="flex flex-col min-h-screen">
            <Navbar />
            <main className="flex-1">
              <AnimatedRoutes />
            </main>
            <Footer onReplaySplash={handleReplaySplash} />
          </div>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
};

export default App;
