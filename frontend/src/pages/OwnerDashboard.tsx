import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Layers,
  Plus,
  DollarSign,
  TrendingUp,
  Clock,
  Car,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowRight,
  Shield,
  X,
  CreditCard,
  Trash2,
  SlidersHorizontal,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { EmptySlotIllustration } from '../components/common/EmptySlotIllustration.tsx';
import { OnboardingChecklist } from '../components/common/OnboardingChecklist.tsx';

export const OwnerDashboard: React.FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') as 'overview' | 'spaces' | 'bookings' | 'earnings' | null;
  const activeTab = tabParam || 'overview';
  const [facilities, setFacilities] = useState<any[]>([]);
  const [overview, setOverview] = useState<any | null>(null);
  const [incomingBookings, setIncomingBookings] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Modals
  const [addModalOpen, setAddModalOpen] = useState<boolean>(false);
  const [payoutModalOpen, setPayoutModalOpen] = useState<boolean>(false);
  const [payoutAmount, setPayoutAmount] = useState<string>('500');
  const [smartPricingModalOpen, setSmartPricingModalOpen] = useState<boolean>(false);
  const [smartPricingData, setSmartPricingData] = useState<any | null>(null);

  // Availability & Pricing Modal
  const [manageSpace, setManageSpace] = useState<any | null>(null);
  const [editHourlyRate, setEditHourlyRate] = useState<number>(40);
  const [editBufferMins, setEditBufferMins] = useState<number>(30);
  const [availStart, setAvailStart] = useState<string>('09:00');
  const [availEnd, setAvailEnd] = useState<string>('18:30');
  const [availDays, setAvailDays] = useState<number[]>([1, 2, 3, 4, 5]);

  // New facility form
  const [newFacName, setNewFacName] = useState<string>('My Home Parking');
  const [newFacType, setNewFacType] = useState<string>('residential');
  const [newFacArea, setNewFacArea] = useState<string>('Koramangala');
  const [newFacStreet, setNewFacStreet] = useState<string>('12th Main Road');
  const [newHourlyRate, setNewHourlyRate] = useState<number>(40);
  const [newDailyRate, setNewDailyRate] = useState<number>(300);
  const [newBufferMinutes, setNewBufferMinutes] = useState<number>(30);
  const [newIsCovered, setNewIsCovered] = useState<boolean>(true);
  const [newHasEV, setNewHasEV] = useState<boolean>(false);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [facData, ovData, bkData]: any = await Promise.all([
        api.get('/parking/my-facilities'),
        api.get('/owner/overview'),
        api.get('/bookings/owner'),
      ]);
      setFacilities(facData.facilities || []);
      setOverview(ovData);
      setIncomingBookings(bkData.bookings || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateFacility = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/parking/facilities', {
        name: newFacName,
        type: newFacType,
        address: {
          street: newFacStreet,
          area: newFacArea,
          city: 'Bengaluru',
          postalCode: '560034',
        },
        location: {
          type: 'Point',
          coordinates: [77.6245, 12.9352],
        },
        spaces: [
          {
            spaceNumber: 'Driveway #1',
            zone: 'Residential',
            hourlyRatePaise: newHourlyRate * 100,
            dailyRatePaise: newDailyRate * 100,
            bufferMinutes: newBufferMinutes,
            isCovered: newIsCovered,
            hasEVCharging: newHasEV,
          },
        ],
      });
      alert('Parking facility and driveway space created successfully!');
      setAddModalOpen(false);
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Failed to create listing');
    }
  };

  const handleRequestPayout = async () => {
    const avail = overview?.balances?.availableBalanceRupees || 0;
    const reqAmount = Number(payoutAmount);
    if (avail <= 0) {
      alert('Available balance is ₹0. No earnings to withdraw yet.');
      return;
    }
    if (reqAmount <= 0 || isNaN(reqAmount)) {
      alert('Please enter a valid payout amount.');
      return;
    }
    if (reqAmount > avail) {
      alert(`Cannot withdraw ₹${reqAmount}. Available balance is ₹${avail}.`);
      return;
    }
    try {
      await api.post('/owner/payout', {
        amountRupees: reqAmount,
        payoutMethod: 'simulated_demo',
      });
      alert(`Simulated payout of ₹${reqAmount} transferred to your bank account!`);
      setPayoutModalOpen(false);
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Payout request failed');
    }
  };

  const handleFetchSmartPricing = async (facilityId: string) => {
    try {
      const data: any = await api.get(`/parking/facilities/${facilityId}/smart-pricing`);
      setSmartPricingData(data.advice);
      setSmartPricingModalOpen(true);
    } catch (err: any) {
      alert('Failed to get pricing advice');
    }
  };

  const toggleListingActive = async (facilityId: string, current: boolean) => {
    try {
      await api.patch(`/parking/facilities/${facilityId}`, { isActive: !current });
      fetchData();
    } catch (err: any) {
      alert('Failed to update listing status');
    }
  };

  const handleDeleteListing = async (facilityId: string, name: string) => {
    if (!confirm(`Delete listing "${name}" and its slots? This cannot be undone.`)) return;
    try {
      await api.delete(`/parking/facilities/${facilityId}`);
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete listing');
    }
  };

  const openManageSpace = async (space: any) => {
    setManageSpace(space);
    setEditHourlyRate(Math.round((space.pricing?.hourlyRatePaise || 4000) / 100));
    setEditBufferMins(space.bufferMinutes ?? 30);
    try {
      const res: any = await api.get(`/parking/spaces/${space._id}/schedules`);
      if (res.schedules?.length > 0) {
        setAvailStart(res.schedules[0].startTime || '09:00');
        setAvailEnd(res.schedules[0].endTime || '18:30');
        setAvailDays(res.schedules.map((s: any) => s.dayOfWeek));
      }
    } catch {
      // default recurring weekdays
    }
  };

  const handleSaveSpaceAndSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manageSpace) return;
    try {
      await Promise.all([
        api.patch(`/parking/spaces/${manageSpace._id}`, {
          pricing: {
            hourlyRatePaise: editHourlyRate * 100,
            dailyRatePaise: editHourlyRate * 8 * 100,
            monthlyRatePaise: editHourlyRate * 150 * 100,
          },
          bufferMinutes: editBufferMins,
        }),
        api.post(`/parking/spaces/${manageSpace._id}/schedules`, {
          schedules: availDays.map((dayOfWeek) => ({
            dayOfWeek,
            startTime: availStart,
            endTime: availEnd,
            isRecurring: true,
            isBlocked: false,
          })),
        }),
      ]);
      alert('Pricing and recurring availability updated!');
      setManageSpace(null);
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Failed to update space settings');
    }
  };

  const toggleDay = (day: number) => {
    setAvailDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()
    );
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <OnboardingChecklist roleContext="owner" hasListings={facilities.length > 0} />
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-gray-200 gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-charcoal-900 tracking-tight">
              Parking Space Owner Dashboard
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              Monetize empty driveways, manage availability schedules, review incoming reservations and withdraw earnings.
            </p>
          </div>
          <div className="flex items-center space-x-3 self-start">
            <button
              onClick={() => {
                const avail = overview?.balances?.availableBalanceRupees || 0;
                setPayoutAmount(avail > 0 ? String(avail) : '0');
                setPayoutModalOpen(true);
              }}
              className="px-4 py-2 bg-charcoal-900 hover:bg-black text-white font-bold rounded-xl text-xs transition-colors flex items-center space-x-1.5"
            >
              <DollarSign className="w-4 h-4 text-emerald-400" />
              <span>Withdraw Payout</span>
            </button>
            <button
              onClick={() => setAddModalOpen(true)}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors flex items-center space-x-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Parking Space</span>
            </button>
          </div>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Available Balance</span>
            <div className="text-2xl font-extrabold text-emerald-600">
              ₹{overview?.balances?.availableBalanceRupees?.toLocaleString('en-IN') || 0}
            </div>
            <p className="text-[11px] text-gray-400">
              Pending payouts: ₹{overview?.balances?.pendingPayoutsRupees?.toLocaleString('en-IN') || 0}
            </p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Net Earnings</span>
            <div className="text-2xl font-extrabold text-charcoal-900">
              ₹{overview?.balances?.netEarningsRupees?.toLocaleString('en-IN') || 0}
            </div>
            <p className="text-[11px] text-gray-400">
              Commission deducted: ₹{overview?.balances?.commissionTotalRupees?.toLocaleString('en-IN') || 0}
            </p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Occupancy Rate</span>
            <div className="text-2xl font-extrabold text-blue-600">
              {overview?.stats?.occupancyRate || 0}%
            </div>
            <p className="text-[11px] text-gray-400">
              {overview?.stats?.liveParkedCount || 0} of {overview?.stats?.totalOwnedSlots || 0} slots live
            </p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Upcoming Bookings</span>
            <div className="text-2xl font-extrabold text-charcoal-900">
              {overview?.stats?.upcomingBookingsCount || 0}
            </div>
            <p className="text-[11px] text-gray-400">Total bookings: {overview?.stats?.totalBookingsCount || 0}</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Active Listings</span>
            <div className="text-2xl font-extrabold text-emerald-700">
              {overview?.stats?.activeListingsCount ?? facilities.length}
            </div>
            <p className="text-[11px] text-gray-400">
              Pending review: {overview?.stats?.pendingVerificationCount || 0}
            </p>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="flex flex-wrap bg-white p-1 rounded-2xl border border-gray-200 shadow-xs text-xs font-bold w-fit">
          {(['overview', 'spaces', 'bookings', 'earnings'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setSearchParams(t === 'overview' ? {} : { tab: t })}
              className={`px-4 py-2 rounded-xl capitalize transition-all ${
                activeTab === t ? 'bg-charcoal-900 text-white' : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              {t === 'overview' ? 'All Sections' : t}
            </button>
          ))}
        </div>

        {/* Listings Section */}
        {(activeTab === 'overview' || activeTab === 'spaces') && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div>
              <h2 className="text-lg font-extrabold text-charcoal-900">Your Parking Listings</h2>
              <p className="text-xs text-gray-500">Configure buffers, view smart pricing suggestions, or pause listing.</p>
            </div>
          </div>

          {isLoading ? (
            <div className="p-8 text-center text-xs text-gray-400">Loading your spaces...</div>
          ) : facilities.length === 0 ? (
            <EmptySlotIllustration
              title="No Parking Spaces Listed Yet"
              description="Rent out your empty home driveway or apartment parking bay to nearby drivers."
              actionText="+ List Your First Space"
              onAction={() => setAddModalOpen(true)}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {facilities.map((fac) => (
                <div
                  key={fac._id}
                  className="bg-gray-50 rounded-2xl p-5 border border-gray-200/70 space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">
                        {fac.type.replace('_', ' ')}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          fac.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-200 text-gray-600'
                        }`}
                      >
                        {fac.isActive ? 'Active' : 'Paused'}
                      </span>
                    </div>

                    <h3 className="font-extrabold text-charcoal-900 text-base">{fac.name}</h3>
                    <p className="text-xs text-gray-500">{fac.address?.street}, {fac.address?.area}</p>

                    <div className="text-xs text-gray-600 pt-2 space-y-1">
                      <div className="flex justify-between">
                        <span>Verification:</span>
                        <span className="font-bold capitalize text-emerald-700">{fac.verificationStatus}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Hourly Rate:</span>
                        <span className="font-bold">₹{Math.round((fac.spaces?.[0]?.pricing?.hourlyRatePaise || 4000) / 100)}/hr</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Buffer Period:</span>
                        <span className="font-bold">{fac.spaces?.[0]?.bufferMinutes || 30} mins</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-gray-200/60 flex flex-wrap items-center justify-between gap-2">
                    <button
                      onClick={() => handleFetchSmartPricing(fac._id)}
                      className="px-2.5 py-1.5 bg-white border border-gray-200 hover:border-emerald-500 text-emerald-800 rounded-xl text-[11px] font-bold flex items-center space-x-1"
                    >
                      <Sparkles className="w-3 h-3 text-emerald-600" />
                      <span>Smart Pricing</span>
                    </button>

                    {fac.spaces?.[0] && (
                      <button
                        onClick={() => openManageSpace(fac.spaces[0])}
                        className="px-2.5 py-1.5 bg-white border border-gray-200 hover:border-blue-500 text-blue-700 rounded-xl text-[11px] font-bold flex items-center space-x-1"
                      >
                        <SlidersHorizontal className="w-3 h-3" />
                        <span>Schedule &amp; Rate</span>
                      </button>
                    )}

                    <button
                      onClick={() => toggleListingActive(fac._id, fac.isActive)}
                      className="px-2.5 py-1.5 bg-gray-200 hover:bg-gray-300 text-charcoal-900 rounded-xl text-[11px] font-bold"
                    >
                      {fac.isActive ? 'Pause' : 'Activate'}
                    </button>

                    <button
                      onClick={() => handleDeleteListing(fac._id, fac.name)}
                      aria-label={`Delete ${fac.name}`}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-xl"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        )}

        {/* Incoming Bookings Table */}
        {(activeTab === 'overview' || activeTab === 'bookings') && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-4">
          <div className="pb-3 border-b border-gray-100">
            <h2 className="text-lg font-extrabold text-charcoal-900">Incoming Reservations & Parked Vehicles</h2>
            <p className="text-xs text-gray-500">Live view of drivers visiting your parking space.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-400 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="p-3">Booking Code</th>
                  <th className="p-3">Driver Name</th>
                  <th className="p-3">Vehicle Number</th>
                  <th className="p-3">Window</th>
                  <th className="p-3">Net Earnings</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {incomingBookings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-gray-400">
                      No incoming bookings yet. Your listings are live in search!
                    </td>
                  </tr>
                ) : (
                  incomingBookings.map((b) => (
                    <tr key={b._id} className="hover:bg-gray-50">
                      <td className="p-3 font-mono font-bold text-charcoal-900">{b.bookingCode}</td>
                      <td className="p-3">{(b.driverId as any)?.name || 'N/A'}</td>
                      <td className="p-3 font-mono font-bold">{b.vehicleSnapshot?.registrationNumber}</td>
                      <td className="p-3">
                        {new Date(b.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} -{' '}
                        {new Date(b.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="p-3 font-bold text-emerald-700">
                        ₹{(b.pricing.ownerEarningsPaise / 100).toFixed(0)}
                      </td>
                      <td className="p-3 capitalize font-bold text-gray-700">{b.status.replace('_', ' ')}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
        )}

        {/* Earnings Ledger & Payout History */}
        {(activeTab === 'overview' || activeTab === 'earnings') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
            <h2 className="text-base font-extrabold text-charcoal-900 pb-3 border-b border-gray-100">
              Earnings Ledger &amp; Commission Deductions
            </h2>
            {(overview?.recentTransactions || []).length === 0 ? (
              <p className="text-xs text-gray-400 py-6 text-center">No ledger entries yet.</p>
            ) : (
              <div className="space-y-2.5">
                {overview.recentTransactions.map((tx: any) => (
                  <div key={tx._id} className="p-3 rounded-xl bg-gray-50 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-charcoal-900">{tx.facilityId?.name || 'Facility'}</span>
                      <p className="text-[11px] text-gray-500">
                        Gross: ₹{Math.round(tx.grossAmountPaise / 100)} • Fee: ₹{Math.round(tx.commissionAmountPaise / 100)}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="font-extrabold text-emerald-700 block">
                        +₹{Math.round(tx.netEarningsPaise / 100)}
                      </span>
                      <span className="text-[10px] uppercase font-bold text-gray-400">{tx.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
            <h2 className="text-base font-extrabold text-charcoal-900 pb-3 border-b border-gray-100">
              Payout History
            </h2>
            {(overview?.recentPayouts || []).length === 0 ? (
              <p className="text-xs text-gray-400 py-6 text-center">No payouts requested yet.</p>
            ) : (
              <div className="space-y-2.5">
                {overview.recentPayouts.map((po: any) => (
                  <div key={po._id} className="p-3 rounded-xl bg-gray-50 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-mono font-bold text-charcoal-900">{po.referenceId}</span>
                      <p className="text-[11px] text-gray-500">
                        UPI: {po.beneficiaryDetails?.upiId || 'N/A'} • {new Date(po.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="font-extrabold text-charcoal-900 block">
                        ₹{Math.round(po.amountPaise / 100)}
                      </span>
                      <span className="text-[10px] uppercase font-bold text-emerald-700">{po.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        )}
      </div>

      {/* ADD PARKING SPACE MODAL */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100">
              <h3 className="font-extrabold text-charcoal-900 text-lg">List New Parking Space</h3>
              <button onClick={() => setAddModalOpen(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>

            <form onSubmit={handleCreateFacility} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-gray-700 mb-1">Facility / Driveway Name</label>
                <input
                  type="text"
                  required
                  value={newFacName}
                  onChange={(e) => setNewFacName(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 mb-1">Space Type</label>
                  <select
                    value={newFacType}
                    onChange={(e) => setNewFacType(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none"
                  >
                    <option value="residential">Residential Driveway</option>
                    <option value="apartment">Apartment Basement</option>
                    <option value="independent_house">Independent House</option>
                    <option value="commercial">Commercial Lot</option>
                  </select>
                </div>
                <div>
                  <label className="block text-gray-700 mb-1">Area / Locality</label>
                  <input
                    type="text"
                    required
                    value={newFacArea}
                    onChange={(e) => setNewFacArea(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-700 mb-1">Street Address</label>
                <input
                  type="text"
                  required
                  value={newFacStreet}
                  onChange={(e) => setNewFacStreet(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-gray-700 mb-1">Hourly Rate (₹)</label>
                  <input
                    type="number"
                    min="20"
                    max="200"
                    value={newHourlyRate}
                    onChange={(e) => setNewHourlyRate(Number(e.target.value))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 mb-1">Daily Rate (₹)</label>
                  <input
                    type="number"
                    min="150"
                    value={newDailyRate}
                    onChange={(e) => setNewDailyRate(Number(e.target.value))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 mb-1">Return Buffer (mins)</label>
                  <input
                    type="number"
                    min="15"
                    max="120"
                    value={newBufferMinutes}
                    onChange={(e) => setNewBufferMinutes(Number(e.target.value))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-gray-100">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newIsCovered}
                    onChange={(e) => setNewIsCovered(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-600 accent-emerald-600"
                  />
                  <span>Covered parking (roof / shed)</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newHasEV}
                    onChange={(e) => setNewHasEV(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-600 accent-emerald-600"
                  />
                  <span>EV 15A Socket / Fast Charger available</span>
                </label>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors"
                >
                  Confirm & List Parking Space
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* WITHDRAW PAYOUT MODAL */}
      {payoutModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100">
              <h3 className="font-extrabold text-charcoal-900 text-base">Withdraw Earnings to Bank/UPI</h3>
              <button onClick={() => setPayoutModalOpen(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>

            <div className="p-3 bg-gray-50 rounded-xl text-xs flex justify-between">
              <span className="text-gray-500">Available to Withdraw:</span>
              <span className="font-bold text-emerald-700">₹{overview?.balances?.availableBalanceRupees || 0}</span>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                Withdrawal Amount (₹)
              </label>
              <input
                type="number"
                min="100"
                max={overview?.balances?.availableBalanceRupees || 5000}
                value={payoutAmount}
                onChange={(e) => setPayoutAmount(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs font-bold focus:outline-none"
              />
            </div>

            <p className="text-[11px] text-gray-400">
              Payouts are queued against your ledger balance to your registered UPI handle ({user?.bankDetails?.upiId || 'Configure in Profile'}).
            </p>

            <button
              onClick={handleRequestPayout}
              className="w-full py-3 bg-charcoal-900 hover:bg-black text-white font-bold rounded-xl text-xs transition-colors"
            >
              Transfer ₹{payoutAmount} via UPI
            </button>
          </div>
        </div>
      )}

      {/* SMART PRICING ADVICE MODAL */}
      {smartPricingModalOpen && smartPricingData && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <h3 className="font-extrabold text-charcoal-900 text-base">Smart Pricing Intelligence</h3>
              </div>
              <button onClick={() => setSmartPricingModalOpen(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="p-3 bg-gray-50 rounded-2xl">
                <span className="text-[10px] text-gray-400 font-bold uppercase block">Current Rate</span>
                <span className="text-base font-extrabold text-gray-700">₹{(smartPricingData.currentHourlyPaise / 100).toFixed(0)}/hr</span>
              </div>
              <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-200">
                <span className="text-[10px] text-emerald-700 font-bold uppercase block">Recommended Rate</span>
                <span className="text-base font-extrabold text-emerald-700">₹{(smartPricingData.recommendedHourlyPaise / 100).toFixed(0)}/hr</span>
              </div>
            </div>

            <div className="space-y-1.5 pt-2">
              <span className="text-xs font-bold text-gray-700">Market Factors:</span>
              <ul className="text-xs text-gray-600 space-y-1 list-disc list-inside">
                {smartPricingData.reasons.map((r: string, idx: number) => (
                  <li key={idx}>{r}</li>
                ))}
              </ul>
            </div>

            <button
              onClick={() => {
                alert('Recommended rate previewed. Use Schedule & Rate to apply changes.');
                setSmartPricingModalOpen(false);
              }}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* SCHEDULE & PRICING MODAL */}
      {manageSpace && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100">
              <h3 className="font-extrabold text-charcoal-900 text-base">
                Availability &amp; Pricing ({manageSpace.spaceNumber})
              </h3>
              <button onClick={() => setManageSpace(null)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>

            <form onSubmit={handleSaveSpaceAndSchedule} className="space-y-4 text-xs font-semibold">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 mb-1">Hourly Rate (₹)</label>
                  <input
                    type="number"
                    min="10"
                    required
                    value={editHourlyRate}
                    onChange={(e) => setEditHourlyRate(Number(e.target.value))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 mb-1">Buffer (Mins)</label>
                  <input
                    type="number"
                    min="0"
                    max="120"
                    required
                    value={editBufferMins}
                    onChange={(e) => setEditBufferMins(Number(e.target.value))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-700 mb-1.5">Recurring Days</label>
                <div className="flex flex-wrap gap-1.5">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, idx) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleDay(idx)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
                        availDays.includes(idx)
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-gray-50 text-gray-600 border-gray-200'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 mb-1">Available From</label>
                  <input
                    type="time"
                    value={availStart}
                    onChange={(e) => setAvailStart(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 mb-1">Available Until</label>
                  <input
                    type="time"
                    value={availEnd}
                    onChange={(e) => setAvailEnd(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors"
              >
                Save Pricing &amp; Schedule
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
