import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  User as UserIcon,
  Phone,
  Mail,
  ShieldCheck,
  Building2,
  CreditCard,
  CheckCircle2,
  Car,
  Layers,
  Save,
  Image as ImageIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { usePermissions } from '../hooks/usePermissions.ts';
import { PERMISSIONS, ROLE_LABELS, ROLES } from '../config/rbac.ts';
import { PermissionGuard } from '../components/auth/PermissionGuard.tsx';
import { api } from '../services/api.ts';

export const ProfilePage: React.FC = () => {
  const { user, vehicles, refreshUser } = useAuth();
  const { activeRole, dashboardRoute } = usePermissions();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [profileImage, setProfileImage] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [upiId, setUpiId] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Corporate organization onboarding request
  const [orgRequests, setOrgRequests] = useState<any[]>([]);
  const [orgName, setOrgName] = useState('');
  const [orgReg, setOrgReg] = useState('');
  const [orgAddress, setOrgAddress] = useState('');
  const [orgSubmitting, setOrgSubmitting] = useState(false);
  const [orgMsg, setOrgMsg] = useState('');

  const fetchOrgStatus = async () => {
    try {
      const res: any = await api.get('/corporate/onboarding/me');
      setOrgRequests(res.organizations || []);
    } catch {
      // ignore if user role cannot request onboarding
    }
  };

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
      setProfileImage(user.profileImage || '');
      setAccountHolder(user.bankDetails?.accountHolder || user.name || '');
      setUpiId(user.bankDetails?.upiId || '');
      setAccountNumber(user.bankDetails?.accountNumber || '');
      setIfscCode(user.bankDetails?.ifscCode || '');
      fetchOrgStatus();
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      await api.patch('/auth/profile', {
        name,
        phone,
        profileImage: profileImage.trim(),
        ...(activeRole === ROLES.PARKING_OWNER || activeRole === ROLES.ADMIN
          ? {
              bankDetails: {
                accountHolder,
                upiId,
                accountNumber,
                ifscCode: ifscCode.toUpperCase(),
              },
            }
          : {}),
      });
      await refreshUser();
      setMessage('Profile settings saved successfully.');
    } catch (err: any) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleCorporateOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setOrgSubmitting(true);
    setOrgMsg('');
    try {
      await api.post('/corporate/onboarding', {
        name: orgName,
        registrationNumber: orgReg,
        address: orgAddress,
      });
      setOrgName('');
      setOrgReg('');
      setOrgAddress('');
      setOrgMsg('Corporate onboarding request submitted for administrator review.');
      fetchOrgStatus();
    } catch (err: any) {
      alert(err.message || 'Failed to submit corporate onboarding request');
    } finally {
      setOrgSubmitting(false);
    }
  };

  if (!user) return null;

  const isVerified = user.verificationStatus === 'verified';

  return (
    <div className="py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header Card */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            {profileImage ? (
              <img
                src={profileImage}
                alt={user.name}
                className="w-16 h-16 rounded-2xl object-cover border border-emerald-200 shadow-sm"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-emerald-600 text-white flex items-center justify-center text-2xl font-extrabold shadow-md shadow-emerald-600/20">
                {user.name.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-xl sm:text-2xl font-extrabold text-charcoal-900">{user.name}</h1>
                <span
                  className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                    isVerified
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span className="capitalize">{user.verificationStatus}</span>
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">{user.email}</p>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {user.roles.map((r) => (
                  <span
                    key={r}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border ${
                      user.activeRole === r
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-gray-50 text-gray-600 border-gray-200'
                    }`}
                  >
                    {ROLE_LABELS[r]?.label || r}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <PermissionGuard permission={PERMISSIONS.VEHICLE_MANAGE_OWN}>
              <Link
                to="/vehicles"
                className="px-3.5 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-charcoal-900 text-xs font-bold flex items-center space-x-1.5 transition-colors"
              >
                <Car className="w-4 h-4 text-emerald-600" />
                <span>Vehicles ({vehicles.length})</span>
              </Link>
            </PermissionGuard>
            <Link
              to={dashboardRoute}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm transition-colors"
            >
              <Layers className="w-4 h-4" />
              <span>Dashboard</span>
            </Link>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-4">
            <div className="flex items-center space-x-2 pb-3 border-b border-gray-100">
              <UserIcon className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-extrabold text-charcoal-900 uppercase tracking-wider">
                Account &amp; Contact
              </h2>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  disabled
                  value={user.email}
                  className="w-full pl-9 pr-3.5 py-2.5 bg-gray-100 border border-gray-200 rounded-xl text-xs font-semibold text-gray-500 cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Phone Number</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                <input
                  type="tel"
                  required
                  minLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Profile Avatar URL (Optional)</label>
              <div className="relative">
                <ImageIcon className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                <input
                  type="url"
                  placeholder="https://example.com/avatar.jpg"
                  value={profileImage}
                  onChange={(e) => setProfileImage(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Payout & Banking Details (Only visible to Parking Owners / Admins) */}
          <PermissionGuard
            permission={PERMISSIONS.EARNINGS_READ_OWN}
            fallback={
              <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 flex flex-col justify-center space-y-3">
                <div className="flex items-center space-x-2 text-emerald-700">
                  <ShieldCheck className="w-5 h-5" />
                  <h2 className="text-sm font-extrabold uppercase tracking-wider">Account Security</h2>
                </div>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Your account operates with server-validated role permissions ({ROLE_LABELS[user.activeRole]?.label}).
                  Need to reset your password or inspect active sessions? Visit{' '}
                  <Link to="/forgot-password" className="text-emerald-600 font-bold hover:underline">
                    Password Reset
                  </Link>
                  .
                </p>
              </div>
            }
          >
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-4">
              <div className="flex items-center space-x-2 pb-3 border-b border-gray-100">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                <h2 className="text-sm font-extrabold text-charcoal-900 uppercase tracking-wider">
                  Payout &amp; UPI Details
                </h2>
              </div>

              <p className="text-[11px] text-gray-500 leading-relaxed">
                Used when withdrawing space owner earnings from your ParkShare ledger.
              </p>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">UPI ID (Instant Payouts)</label>
                <input
                  type="text"
                  placeholder="yourname@okhdfcbank"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Account Holder Name</label>
                <input
                  type="text"
                  placeholder="As per bank passbook"
                  value={accountHolder}
                  onChange={(e) => setAccountHolder(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Account Number</label>
                  <input
                    type="text"
                    placeholder="XXXX XXXX 1234"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">IFSC Code</label>
                  <div className="relative">
                    <Building2 className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      placeholder="HDFC0001234"
                      value={ifscCode}
                      onChange={(e) => setIfscCode(e.target.value)}
                      className="w-full pl-8 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          </PermissionGuard>

          {/* Save Footer */}
          <div className="md:col-span-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
            <div className="text-xs">
              {message && (
                <span className="inline-flex items-center space-x-1.5 text-emerald-700 font-bold">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{message}</span>
                </span>
              )}
              {error && <span className="text-red-600 font-bold">{error}</span>}
              {!message && !error && (
                <span className="text-gray-500">
                  Changes apply immediately across your ParkShare account.
                </span>
              )}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-md shadow-emerald-600/20 flex items-center justify-center space-x-2 transition-all disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
            </button>
          </div>
        </form>

        {/* Corporate Manager Onboarding Request (Only for users who don't already have CORPORATE_MANAGER) */}
        {!user.roles.includes(ROLES.CORPORATE_MANAGER) && (
          <PermissionGuard permission={PERMISSIONS.CORPORATE_ONBOARDING_REQUEST}>
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-4">
              <div className="flex items-center space-x-2 pb-3 border-b border-gray-100">
                <Building2 className="w-4 h-4 text-purple-600" />
                <h2 className="text-sm font-extrabold text-charcoal-900 uppercase tracking-wider">
                  Corporate Organization Onboarding
                </h2>
              </div>
              <p className="text-xs text-gray-500">
                Representing a corporate office or tech park? Submit your organization details for administrator verification to unlock Corporate Parking Management.
              </p>

              {orgMsg && (
                <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-semibold">
                  {orgMsg}
                </div>
              )}

              {orgRequests.length > 0 && (
                <div className="space-y-2">
                  {orgRequests.map((req) => (
                    <div
                      key={req._id}
                      className="p-3 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-bold text-charcoal-900">{req.name}</span>
                        <span className="text-gray-500 block text-[11px]">
                          Reg: {req.registrationNumber} • {req.address}
                        </span>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          req.onboardingStatus === 'approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : req.onboardingStatus === 'rejected'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {req.onboardingStatus}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleCorporateOnboarding} className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <input
                  type="text"
                  required
                  placeholder="Organization Name"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  className="px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold focus:outline-none"
                />
                <input
                  type="text"
                  required
                  placeholder="CIN / GST / Reg Number"
                  value={orgReg}
                  onChange={(e) => setOrgReg(e.target.value)}
                  className="px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold focus:outline-none"
                />
                <input
                  type="text"
                  required
                  placeholder="Campus Address"
                  value={orgAddress}
                  onChange={(e) => setOrgAddress(e.target.value)}
                  className="px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold focus:outline-none"
                />
                <div className="sm:col-span-3 flex justify-end">
                  <button
                    type="submit"
                    disabled={orgSubmitting}
                    className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-xs transition-colors"
                  >
                    {orgSubmitting ? 'Submitting...' : 'Submit Organization Request'}
                  </button>
                </div>
              </form>
            </div>
          </PermissionGuard>
        )}
      </div>
    </div>
  );
};
