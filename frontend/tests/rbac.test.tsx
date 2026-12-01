import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { ROLES, PERMISSIONS, getDashboardRoute } from '../src/config/rbac.ts';
import { ROLE_NAVIGATION } from '../src/config/navigation.ts';

let mockAuthState: any = {
  user: null,
  effectivePermissions: [],
  dashboardRoute: '/login',
  isLoading: false,
  switchRole: vi.fn(),
};

vi.mock('../src/context/AuthContext.tsx', () => ({
  useAuth: () => mockAuthState,
}));

import { RoleRoute } from '../src/components/auth/RoleRoute.tsx';
import { PermissionGuard } from '../src/components/auth/PermissionGuard.tsx';
import { RoleSwitcher } from '../src/components/auth/RoleSwitcher.tsx';
import { ProtectedRoute } from '../src/components/auth/ProtectedRoute.tsx';

describe('Frontend RBAC Route Protection & Dynamic UI Suite', () => {
  beforeEach(() => {
    mockAuthState = {
      user: {
        _id: 'u1',
        name: 'Aarav Driver',
        email: 'aarav@test.in',
        phone: '9876543210',
        roles: [ROLES.DRIVER, ROLES.PARKING_OWNER],
        activeRole: ROLES.DRIVER,
        verificationStatus: 'verified',
      },
      effectivePermissions: [
        PERMISSIONS.PARKING_SEARCH,
        PERMISSIONS.BOOKING_CREATE,
        PERMISSIONS.BOOKING_READ_OWN,
        PERMISSIONS.VEHICLE_MANAGE_OWN,
      ],
      dashboardRoute: '/driver/dashboard',
      isLoading: false,
      switchRole: vi.fn(),
    };
  });

  it('maps every canonical role to its exact dedicated dashboard route', () => {
    expect(getDashboardRoute(ROLES.DRIVER)).toBe('/driver/dashboard');
    expect(getDashboardRoute(ROLES.PARKING_OWNER)).toBe('/owner/dashboard');
    expect(getDashboardRoute(ROLES.CORPORATE_MANAGER)).toBe('/corporate/dashboard');
    expect(getDashboardRoute(ROLES.SECURITY_GUARD)).toBe('/security/dashboard');
    expect(getDashboardRoute(ROLES.ADMIN)).toBe('/admin/dashboard');
  });

  it('strictly isolates centralized role navigation items', () => {
    const driverRoutes = ROLE_NAVIGATION[ROLES.DRIVER].map((i) => i.route);
    expect(driverRoutes).toContain('/driver/dashboard');
    expect(driverRoutes).not.toContain('/owner/dashboard');
    expect(driverRoutes).not.toContain('/corporate/dashboard');
    expect(driverRoutes).not.toContain('/security/dashboard');
    expect(driverRoutes).not.toContain('/admin/dashboard');

    const guardRoutes = ROLE_NAVIGATION[ROLES.SECURITY_GUARD].map((i) => i.route);
    expect(guardRoutes).toContain('/security/dashboard');
    expect(guardRoutes.some((r) => r.includes('earnings'))).toBe(false);
    expect(guardRoutes).not.toContain('/admin/dashboard');
  });

  it('denies direct URL access to /admin/dashboard for a Driver and renders 403 UnauthorizedPage', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <RoleRoute allowedRoles={[ROLES.ADMIN]} requiredPermission={PERMISSIONS.PLATFORM_OVERVIEW}>
          <div>SECRET ADMIN ANALYTICS</div>
        </RoleRoute>
      </MemoryRouter>
    );

    expect(html).not.toContain('SECRET ADMIN ANALYTICS');
    expect(html).toContain('403 Access Denied');
    expect(html).toContain('Return to My Authorized Dashboard');
  });

  it('renders protected role content when activeRole and permission match', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/driver/dashboard']}>
        <RoleRoute allowedRoles={[ROLES.DRIVER]} requiredPermission={PERMISSIONS.BOOKING_READ_OWN}>
          <div>DRIVER DASHBOARD CONTENT</div>
        </RoleRoute>
      </MemoryRouter>
    );

    expect(html).toContain('DRIVER DASHBOARD CONTENT');
    expect(html).not.toContain('403 Access Denied');
  });

  it('blocks unauthorized UI actions via PermissionGuard', () => {
    const html = renderToStaticMarkup(
      <div>
        <PermissionGuard permission={PERMISSIONS.BOOKING_CREATE}>
          <button>Book Space</button>
        </PermissionGuard>
        <PermissionGuard permission={PERMISSIONS.USERS_MANAGE}>
          <button>Suspend User</button>
        </PermissionGuard>
      </div>
    );

    expect(html).toContain('Book Space');
    expect(html).not.toContain('Suspend User');
  });

  it('displays loading verification screen while auth session is restoring', () => {
    mockAuthState.isLoading = true;
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <ProtectedRoute>
          <div>SENSITIVE PAGE</div>
        </ProtectedRoute>
      </MemoryRouter>
    );

    expect(html).not.toContain('SENSITIVE PAGE');
    expect(html).toContain('Verifying session');
  });

  it('RoleSwitcher renders without exposing unauthorized roles or Parking Owner switcher to Drivers', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <RoleSwitcher />
      </MemoryRouter>
    );

    expect(html).toContain('Driver');
    expect(html).not.toContain('<button');
    expect(html).not.toContain('Parking Owner');
    expect(html).not.toContain('Authorized Roles');
    expect(html).not.toContain('Administrator');
    expect(html).not.toContain('Corporate Manager');
  });
});
