import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Shield,
  CheckCircle2,
  XCircle,
  Settings,
  Building2,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { api } from '../services/api.ts';
import { ALL_ROLES, ROLE_LABELS } from '../config/rbac.ts';
import { UserRole } from '../types/index.ts';

type AdminTab = 'overview' | 'listings' | 'users' | 'payments' | 'disputes' | 'settings';

export const AdminDashboard: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get('tab') as AdminTab | null) || 'overview';

  const [overview, setOverview] = useState<any | null>(null);
  const [listings, setListings] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [corporateRequests, setCorporateRequests] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [disputes, setDisputes] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>({
    commissionPercent: 15,
    defaultBufferMinutes: 30,
    overstayGraceMinutes: 15,
    maintenanceMode: false,
  });
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [editUserRoles, setEditUserRoles] = useState<UserRole[]>([]);
  const [editUserStatus, setEditUserStatus] = useState<string>('active');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchAdminData = async () => {
    setIsLoading(true);
    try {
      const [ovData, listData, usrData, dispData, corpData, bkData, payData, audData, setData]: any =
        await Promise.all([
          api.get('/admin/overview'),
          api.get('/admin/listings'),
          api.get('/admin/users'),
          api.get('/admin/disputes'),
          api.get('/admin/corporate-requests'),
          api.get('/admin/bookings'),
          api.get('/admin/payments'),
          api.get('/admin/audit-logs'),
          api.get('/admin/settings'),
        ]);
      setOverview(ovData);
      setListings(listData.facilities || []);
      setUsers(usrData.users || []);
      setDisputes(dispData.disputes || []);
      setCorporateRequests(corpData.requests || []);
      setBookings(bkData.bookings || []);
      setPayments(payData.payments || []);
      setAuditLogs(audData.logs || []);
      if (setData?.settings) setSettings(setData.settings);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleUpdateListingStatus = async (id: string, status: string) => {
    try {
      await api.patch(`/admin/listings/${id}/verification`, {
        status,
        adminNotes: `Verified and marked as ${status} by Platform Administrator`,
      });
      fetchAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to update listing');
    }
  };

  const handleReviewCorporateRequest = async (id: string, status: 'approved' | 'rejected') => {
    try {
      await api.patch(`/admin/corporate-requests/${id}`, {
        status,
        adminNotes: `Reviewed by Administrator (${status})`,
      });
      fetchAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to update corporate request');
    }
  };

  const openEditUserAccess = (u: any) => {
    setEditingUser(u);
    setEditUserRoles(u.roles || []);
    setEditUserStatus(u.accountStatus || 'active');
  };

  const handleSaveUserAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      await api.patch(`/admin/users/${editingUser._id}/access`, {
        roles: editUserRoles,
        accountStatus: editUserStatus,
      });
      setEditingUser(null);
      fetchAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to update user access');
    }
  };

  const handleRefundBooking = async (bookingId: string, bookingCode: string) => {
    if (!confirm(`Issue full refund for booking ${bookingCode}?`)) return;
    try {
      await api.post(`/admin/payments/${bookingId}/refund`, {
        reason: 'Full refund issued by Platform Administrator',
      });
      fetchAdminData();
    } catch (err: any) {
      alert(err.message || 'Refund failed');
    }
  };

  const handleResolveDispute = async (id: string) => {
    const resolution = prompt(
      'Enter dispute resolution notes:',
      'Verified with security logs. Resolved satisfactorily.'
    );
    if (!resolution) return;
    try {
      await api.patch(`/admin/disputes/${id}/resolve`, {
        status: 'resolved',
        resolution,
      });
      fetchAdminData();
    } catch {
      alert('Failed to resolve dispute');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.patch('/admin/settings', settings);
      alert('Platform settings updated!');
      fetchAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to save platform settings');
    }
  };

  const switchTab = (tab: AdminTab) => {
    setSearchParams(tab === 'overview' ? {} : { tab });
  };

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-6 border-b border-gray-200 gap-4">
          <div>
            <div className="flex items-center space-x-2 text-rose-600 text-xs font-bold uppercase tracking-wider mb-1">
              <Shield className="w-4 h-4" />
              <span>Platform Administration &amp; Compliance</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-charcoal-900 tracking-tight">
              ParkShare Admin Portal
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              Real-time platform metrics, RBAC user governance, listing approvals, refunds and audit logs.
            </p>
          </div>

          <div className="flex flex-wrap bg-white p-1 rounded-2xl border border-gray-200 shadow-xs text-xs font-bold self-start gap-1">
            {(
              [
                { id: 'overview', label: 'Overview' },
                {
                  id: 'listings',
                  label: `Listings (${listings.filter((l) => l.verificationStatus === 'pending').length})`,
                },
                { id: 'users', label: `Users & Orgs (${users.length})` },
                { id: 'payments', label: `Bookings & Refunds (${bookings.length})` },
                {
                  id: 'disputes',
                  label: `Disputes & Audits (${disputes.filter((d) => d.status === 'open').length})`,
                },
                { id: 'settings', label: 'Settings' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => switchTab(t.id)}
                className={`px-3.5 py-2 rounded-xl transition-all ${
                  activeTab === t.id
                    ? 'bg-charcoal-900 text-white shadow-xs'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                  Gross Booking Value
                </span>
                <div className="text-2xl font-extrabold text-charcoal-900">
                  ₹{overview?.metrics?.grossBookingValueRupees?.toLocaleString('en-IN') || 0}
                </div>
                <p className="text-[11px] text-gray-400">Total customer transactions</p>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                  Platform Commission ({settings.commissionPercent || 15}%)
                </span>
                <div className="text-2xl font-extrabold text-emerald-600">
                  ₹{overview?.metrics?.platformCommissionRupees?.toLocaleString('en-IN') || 0}
                </div>
                <p className="text-[11px] text-gray-400">Net platform revenue</p>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                  Total Bookings
                </span>
                <div className="text-2xl font-extrabold text-charcoal-900">
                  {overview?.metrics?.totalBookings || 0}
                </div>
                <p className="text-[11px] text-gray-400">
                  {overview?.metrics?.completedBookings || 0} completed • {overview?.metrics?.activeReservations || 0} active
                </p>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                  Total Spaces
                </span>
                <div className="text-2xl font-extrabold text-purple-700">
                  {overview?.metrics?.totalSpaces || 0}
                </div>
                <p className="text-[11px] text-gray-400">
                  across {overview?.metrics?.totalFacilities || 0} facilities
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
                <h3 className="font-extrabold text-charcoal-900 text-sm">Monthly Booking &amp; Revenue Trend</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview?.monthlyTrends || []}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} />
                      <YAxis stroke="#94a3b8" fontSize={11} />
                      <Tooltip />
                      <Bar dataKey="revenueRupees" name="Revenue (₹)" fill="#059669" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
                <h3 className="font-extrabold text-charcoal-900 text-sm">Top Parking Hubs by Inventory</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview?.popularAreas || []} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                      <XAxis type="number" stroke="#94a3b8" fontSize={11} />
                      <YAxis dataKey="area" type="category" stroke="#94a3b8" fontSize={11} width={110} />
                      <Tooltip />
                      <Bar dataKey="totalSlots" name="Total Slots" fill="#111827" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* LISTINGS APPROVAL TAB */}
        {activeTab === 'listings' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-4">
            <div className="pb-3 border-b border-gray-100">
              <h2 className="text-lg font-extrabold text-charcoal-900">Listing Verification &amp; Approvals</h2>
              <p className="text-xs text-gray-500">
                Approve, reject, or suspend residential and corporate parking facilities.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-400 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="p-3">Facility Name</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Area</th>
                    <th className="p-3">Owner</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium">
                  {listings.map((fac) => (
                    <tr key={fac._id} className="hover:bg-gray-50">
                      <td className="p-3 font-bold text-charcoal-900">{fac.name}</td>
                      <td className="p-3 capitalize">{fac.type?.replace('_', ' ')}</td>
                      <td className="p-3">{fac.address?.area}</td>
                      <td className="p-3 text-gray-500">
                        {fac.ownerId?.name} ({fac.ownerId?.email})
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            fac.verificationStatus === 'approved'
                              ? 'bg-emerald-50 text-emerald-700'
                              : fac.verificationStatus === 'pending'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {fac.verificationStatus}
                        </span>
                      </td>
                      <td className="p-3 text-right space-x-2">
                        {fac.verificationStatus !== 'approved' && (
                          <button
                            onClick={() => handleUpdateListingStatus(fac._id, 'approved')}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold"
                          >
                            Approve
                          </button>
                        )}
                        {fac.verificationStatus !== 'suspended' && (
                          <button
                            onClick={() => handleUpdateListingStatus(fac._id, 'suspended')}
                            className="px-2.5 py-1 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg text-[11px] font-bold"
                          >
                            Suspend
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* USERS, ROLES & CORPORATE ONBOARDING TAB */}
        {activeTab === 'users' && (
          <div className="space-y-6">
            {/* Corporate Onboarding Requests */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-4">
              <div className="flex items-center space-x-2 pb-3 border-b border-gray-100">
                <Building2 className="w-4 h-4 text-purple-600" />
                <h2 className="text-base font-extrabold text-charcoal-900">
                  Corporate Organization Onboarding Requests
                </h2>
              </div>

              {corporateRequests.length === 0 ? (
                <p className="text-xs text-gray-400 py-4 text-center">No corporate onboarding submissions yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {corporateRequests.map((req) => (
                    <div
                      key={req._id}
                      className="p-4 rounded-2xl bg-gray-50 border border-gray-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <span className="font-bold text-charcoal-900">{req.name}</span>
                        <span className="text-gray-500 block text-[11px]">
                          Reg: {req.registrationNumber} • Requested by {req.requestedBy?.name} ({req.requestedBy?.email})
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-white border">
                          {req.onboardingStatus}
                        </span>
                        {req.onboardingStatus === 'pending' && (
                          <>
                            <button
                              onClick={() => handleReviewCorporateRequest(req._id, 'approved')}
                              className="px-3 py-1 bg-emerald-600 text-white rounded-lg text-[11px] font-bold flex items-center space-x-1"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Approve</span>
                            </button>
                            <button
                              onClick={() => handleReviewCorporateRequest(req._id, 'rejected')}
                              className="px-3 py-1 bg-rose-100 text-rose-700 rounded-lg text-[11px] font-bold flex items-center space-x-1"
                            >
                              <XCircle className="w-3 h-3" />
                              <span>Reject</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* User & Role Management */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-4">
              <div className="pb-3 border-b border-gray-100">
                <h2 className="text-lg font-extrabold text-charcoal-900">User, Role &amp; Status Governance</h2>
                <p className="text-xs text-gray-500">
                  Assign or revoke roles, suspend accounts, and automatically invalidate stale sessions.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-400 uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="p-3">User</th>
                      <th className="p-3">Email</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Authorized Roles</th>
                      <th className="p-3 text-right">Manage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 font-medium">
                    {users.map((u) => (
                      <tr key={u._id} className="hover:bg-gray-50">
                        <td className="p-3 font-bold text-charcoal-900">{u.name}</td>
                        <td className="p-3">{u.email}</td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              (u.accountStatus || 'active') === 'active'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {u.accountStatus || 'active'}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="flex flex-wrap gap-1">
                            {u.roles?.map((r: string) => (
                              <span key={r} className="px-1.5 py-0.5 bg-gray-100 text-gray-700 text-[10px] font-semibold rounded">
                                {r}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="p-3 text-right">
                          <button
                            onClick={() => openEditUserAccess(u)}
                            className="px-3 py-1 bg-charcoal-900 hover:bg-black text-white rounded-lg text-[11px] font-bold"
                          >
                            Edit Access
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* BOOKINGS & REFUNDS TAB */}
        {activeTab === 'payments' && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-4">
              <h2 className="text-lg font-extrabold text-charcoal-900 pb-3 border-b border-gray-100">
                All Platform Bookings &amp; Refund Arbitration
              </h2>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-400 uppercase text-[10px]">
                    <tr>
                      <th className="p-3">Booking Code</th>
                      <th className="p-3">Driver</th>
                      <th className="p-3">Facility</th>
                      <th className="p-3">Amount</th>
                      <th className="p-3">Payment</th>
                      <th className="p-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 font-medium">
                    {bookings.map((b) => (
                      <tr key={b._id}>
                        <td className="p-3 font-mono font-bold text-charcoal-900">{b.bookingCode}</td>
                        <td className="p-3">{b.driverId?.name}</td>
                        <td className="p-3">{b.facilityId?.name}</td>
                        <td className="p-3 font-bold">₹{Math.round((b.pricing?.totalAmountPaise || 0) / 100)}</td>
                        <td className="p-3 capitalize">{b.paymentStatus} ({b.status})</td>
                        <td className="p-3 text-right">
                          {b.paymentStatus === 'paid' && (
                            <button
                              onClick={() => handleRefundBooking(b._id, b.bookingCode)}
                              className="px-3 py-1 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-lg text-[11px] font-bold"
                            >
                              Issue Refund
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-4">
              <h2 className="text-base font-extrabold text-charcoal-900 pb-3 border-b border-gray-100">
                Recent Payment Transactions ({payments.length})
              </h2>
              <div className="space-y-2 text-xs">
                {payments.slice(0, 10).map((p) => (
                  <div key={p._id} className="p-3 rounded-xl bg-gray-50 flex items-center justify-between">
                    <div>
                      <span className="font-mono font-bold">{p.bookingId?.bookingCode || p._id}</span>
                      <span className="block text-[11px] text-gray-500">
                        {p.userId?.name} ({p.userId?.email}) • {p.method}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="font-bold block">₹{Math.round((p.amountPaise || 0) / 100)}</span>
                      <span className="text-[10px] uppercase font-bold text-emerald-700">{p.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* DISPUTES & AUDIT LOGS TAB */}
        {activeTab === 'disputes' && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-4">
              <div className="pb-3 border-b border-gray-100">
                <h2 className="text-lg font-extrabold text-charcoal-900">Disputes &amp; Incident Arbitration</h2>
                <p className="text-xs text-gray-500">Handle space occupied, gate access denied or damage reports.</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-400 uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="p-3">Raised By</th>
                      <th className="p-3">Reason</th>
                      <th className="p-3">Description</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 font-medium">
                    {disputes.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-6 text-center text-gray-400">
                          No open customer disputes.
                        </td>
                      </tr>
                    ) : (
                      disputes.map((d) => (
                        <tr key={d._id} className="hover:bg-gray-50">
                          <td className="p-3 font-bold">{d.raisedBy?.name}</td>
                          <td className="p-3 uppercase font-semibold text-gray-700">{d.reason.replace('_', ' ')}</td>
                          <td className="p-3 max-w-xs truncate text-gray-600">{d.description}</td>
                          <td className="p-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                d.status === 'resolved'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {d.status}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            {d.status !== 'resolved' && (
                              <button
                                onClick={() => handleResolveDispute(d._id)}
                                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold"
                              >
                                Resolve
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-4">
              <h2 className="text-base font-extrabold text-charcoal-900 pb-3 border-b border-gray-100">
                System Security Audit Logs ({auditLogs.length})
              </h2>
              <div className="space-y-2 max-h-80 overflow-y-auto text-xs">
                {auditLogs.map((log) => (
                  <div key={log._id} className="p-3 rounded-xl bg-gray-50 flex items-center justify-between">
                    <div>
                      <span className="font-mono font-bold text-charcoal-900">{log.action}</span>
                      <span className="block text-[11px] text-gray-500">
                        Actor: {log.userId?.email || 'System'} • Resource: {log.resource}
                      </span>
                    </div>
                    <span className="text-[11px] text-gray-400">
                      {new Date(log.timestamp || log.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* PLATFORM SETTINGS & COMMISSION TAB */}
        {activeTab === 'settings' && (
          <form
            onSubmit={handleSaveSettings}
            className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm max-w-2xl space-y-5"
          >
            <div className="flex items-center space-x-2 pb-3 border-b border-gray-100">
              <Settings className="w-4 h-4 text-emerald-600" />
              <h2 className="text-lg font-extrabold text-charcoal-900">
                Platform Commission &amp; Policy Settings
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-semibold">
              <div>
                <label className="block text-gray-700 mb-1">Platform Commission (%)</label>
                <input
                  type="number"
                  min="0"
                  max="50"
                  value={settings.commissionPercent}
                  onChange={(e) => setSettings({ ...settings, commissionPercent: Number(e.target.value) })}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5"
                />
              </div>
              <div>
                <label className="block text-gray-700 mb-1">Default Buffer (Mins)</label>
                <input
                  type="number"
                  min="0"
                  max="180"
                  value={settings.defaultBufferMinutes}
                  onChange={(e) => setSettings({ ...settings, defaultBufferMinutes: Number(e.target.value) })}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5"
                />
              </div>
              <div>
                <label className="block text-gray-700 mb-1">Overstay Grace (Mins)</label>
                <input
                  type="number"
                  min="0"
                  max="60"
                  value={settings.overstayGraceMinutes}
                  onChange={(e) => setSettings({ ...settings, overstayGraceMinutes: Number(e.target.value) })}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5"
                />
              </div>
            </div>

            <label className="flex items-center space-x-2 text-xs font-bold text-gray-700">
              <input
                type="checkbox"
                checked={Boolean(settings.maintenanceMode)}
                onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })}
                className="rounded text-emerald-600"
              />
              <span>Enable Maintenance Mode Notice</span>
            </label>

            <button
              type="submit"
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs"
            >
              Save Platform Configuration
            </button>
          </form>
        )}
      </div>

      {/* EDIT USER ACCESS MODAL */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveUserAccess}
            className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-4"
          >
            <div className="flex justify-between items-center pb-3 border-b border-gray-100">
              <h3 className="font-extrabold text-charcoal-900 text-base">
                Manage Access: {editingUser.name}
              </h3>
              <button type="button" onClick={() => setEditingUser(null)} className="text-gray-400">
                ✕
              </button>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold text-gray-700 block">Authorized Roles</span>
              <div className="grid grid-cols-2 gap-2">
                {ALL_ROLES.map((r) => {
                  const checked = editUserRoles.includes(r);
                  return (
                    <label
                      key={r}
                      className={`p-2.5 rounded-xl border text-xs font-bold flex items-center space-x-2 cursor-pointer ${
                        checked ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'bg-gray-50 border-gray-200'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setEditUserRoles((prev) =>
                            prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r]
                          )
                        }
                      />
                      <span>{ROLE_LABELS[r]?.label || r}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-700 block mb-1">Account Status</label>
              <select
                value={editUserStatus}
                onChange={(e) => setEditUserStatus(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs font-semibold"
              >
                <option value="active">Active</option>
                <option value="suspended">Suspended (Revokes active tokens)</option>
                <option value="deactivated">Deactivated (Revokes active tokens)</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-charcoal-900 hover:bg-black text-white font-bold rounded-xl text-xs"
            >
              Save Access &amp; Update Sessions
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
