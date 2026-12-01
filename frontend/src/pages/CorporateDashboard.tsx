import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Building2,
  Users,
  Shield,
  Moon,
  Download,
  Plus,
  BarChart3,
  CheckCircle2,
  Car,
  Clock,
  ArrowRight,
  Trash2,
} from 'lucide-react';
import { api } from '../services/api.ts';

export const CorporateDashboard: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get('tab') as 'overview' | 'slots' | 'guards' | 'analytics' | null) || 'overview';
  const [facilities, setFacilities] = useState<any[]>([]);
  const [activeFacility, setActiveFacility] = useState<any | null>(null);
  const [analytics, setAnalytics] = useState<any | null>(null);
  const [accessLogs, setAccessLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Bulk slot generator modal
  const [bulkModalOpen, setBulkModalOpen] = useState<boolean>(false);
  const [bulkZone, setBulkZone] = useState<string>('Basement 2 (North Wing)');
  const [bulkCount, setBulkCount] = useState<number>(20);
  const [bulkPrefix, setBulkPrefix] = useState<string>('CP');

  // Assign / invite guard modal
  const [guardModalOpen, setGuardModalOpen] = useState<boolean>(false);
  const [guardEmail, setGuardEmail] = useState<string>('');
  const [guardMode, setGuardMode] = useState<'existing' | 'new'>('new');
  const [guardName, setGuardName] = useState<string>('');
  const [guardPhone, setGuardPhone] = useState<string>('');
  const [guardPassword, setGuardPassword] = useState<string>('');

  // Create corporate facility modal
  const [createModalOpen, setCreateModalOpen] = useState<boolean>(false);
  const [campusName, setCampusName] = useState<string>('');
  const [campusArea, setCampusArea] = useState<string>('Whitefield');
  const [campusStreet, setCampusStreet] = useState<string>('');
  const [campusHourlyRate, setCampusHourlyRate] = useState<number>(50);
  const [campusInitialSlots, setCampusInitialSlots] = useState<number>(10);

  // Slot zone filter & add single slot modal
  const [zoneFilter, setZoneFilter] = useState<string>('all');
  const [singleSlotModalOpen, setSingleSlotModalOpen] = useState<boolean>(false);
  const [singleSlotNumber, setSingleSlotNumber] = useState<string>('');
  const [singleSlotZone, setSingleSlotZone] = useState<string>('Basement 1');
  const [singleSlotRate, setSingleSlotRate] = useState<number>(50);
  const [singleSlotEV, setSingleSlotEV] = useState<boolean>(false);

  const fetchFacilityDetails = async (facId: string) => {
    const [anData, logData]: any = await Promise.all([
      api.get(`/corporate/facilities/${facId}/analytics`),
      api.get(`/guards/facilities/${facId}/logs`).catch(() => ({ logs: [] })),
    ]);
    setAnalytics(anData);
    setAccessLogs(logData.logs || []);
  };

  const fetchCorporateData = async () => {
    setIsLoading(true);
    try {
      const data: any = await api.get('/corporate/facilities');
      setFacilities(data.facilities || []);
      if (data.facilities?.length > 0) {
        const fac = data.facilities[0];
        setActiveFacility(fac);
        await fetchFacilityDetails(fac._id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCorporateData();
  }, []);

  const handleSelectFacility = async (fac: any) => {
    setActiveFacility(fac);
    try {
      await fetchFacilityDetails(fac._id);
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleSlotAllocation = async (space: any, field: 'employeeOnly' | 'nighttimePublicRelease') => {
    if (!activeFacility) return;
    try {
      await api.patch(`/corporate/facilities/${activeFacility._id}/spaces/${space._id}/allocation`, {
        [field]: !space.corporateAllocation?.[field],
      });
      fetchCorporateData();
    } catch (err: any) {
      alert(err.message || 'Failed to update slot allocation');
    }
  };

  const handleRemoveGuard = async (guardId: string) => {
    if (!activeFacility || !confirm('Unassign this security guard from the facility?')) return;
    try {
      await api.delete(`/corporate/facilities/${activeFacility._id}/guards/${guardId}`);
      fetchCorporateData();
    } catch (err: any) {
      alert(err.message || 'Failed to unassign guard');
    }
  };

  const handleGenerateBulkSlots = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFacility) return;
    try {
      await api.post(`/corporate/facilities/${activeFacility._id}/bulk-slots`, {
        zone: bulkZone,
        count: bulkCount,
        prefix: bulkPrefix,
        pricing: {
          hourlyRatePaise: 4000,
          dailyRatePaise: 25000,
        },
      });
      alert(`Created ${bulkCount} slots in ${bulkZone}!`);
      setBulkModalOpen(false);
      fetchCorporateData();
    } catch (err: any) {
      alert(err.message || 'Failed to create slots');
    }
  };

  const handleToggleNighttime = async (enabled: boolean) => {
    if (!activeFacility) return;
    try {
      await api.post(`/corporate/facilities/${activeFacility._id}/nighttime-release`, {
        enableNighttime: enabled,
        nighttimeStart: '19:00',
        nighttimeEnd: '08:00',
      });
      alert(`Nighttime public booking ${enabled ? 'enabled (7 PM to 8 AM)' : 'disabled'}!`);
      fetchCorporateData();
    } catch (err: any) {
      alert('Failed to configure nighttime release');
    }
  };

  const handleAssignGuard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFacility) return;
    try {
      const payload =
        guardMode === 'new'
          ? { guardEmail, guardName, guardPhone, guardPassword }
          : { guardEmail };
      const res: any = await api.post(`/corporate/facilities/${activeFacility._id}/assign-guard`, payload);
      alert(res.message || `Guard assigned to ${activeFacility.name}!`);
      setGuardModalOpen(false);
      setGuardEmail('');
      setGuardName('');
      setGuardPhone('');
      setGuardPassword('');
      fetchCorporateData();
    } catch (err: any) {
      alert(err.message || 'Failed to assign guard');
    }
  };

  const handleAddSingleSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFacility) return;
    try {
      await api.post(`/parking/facilities/${activeFacility._id}/spaces`, {
        spaceNumber: singleSlotNumber.trim() || `CP-${(activeFacility.spaces?.length || 0) + 1}`,
        zone: singleSlotZone,
        pricing: {
          hourlyRatePaise: singleSlotRate * 100,
          dailyRatePaise: singleSlotRate * 8 * 100,
        },
        isCovered: true,
        hasEVCharging: singleSlotEV,
        corporateAllocation: {
          employeeOnly: false,
          nighttimePublicRelease: true,
          nighttimeStart: '19:00',
          nighttimeEnd: '08:00',
        },
      });
      setSingleSlotModalOpen(false);
      setSingleSlotNumber('');
      fetchCorporateData();
    } catch (err: any) {
      alert(err.message || 'Failed to add corporate slot');
    }
  };

  const handleDeleteSlot = async (spaceId: string, spaceNumber: string) => {
    if (!confirm(`Delete corporate slot ${spaceNumber}?`)) return;
    try {
      await api.delete(`/parking/spaces/${spaceId}`);
      fetchCorporateData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete slot');
    }
  };

  const handleExportCsv = () => {
    if (!activeFacility) return;
    window.open(`/api/corporate/facilities/${activeFacility._id}/export-csv`, '_blank');
  };

  const handleCreateCampus = async (e: React.FormEvent) => {
    e.preventDefault();
    const count = Math.max(1, Math.min(100, campusInitialSlots || 10));
    try {
      await api.post('/parking/facilities', {
        name: campusName,
        type: 'corporate',
        address: {
          street: campusStreet,
          area: campusArea,
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560066',
        },
        totalSlots: count,
        amenities: ['cctv', 'security_guard', 'ev_charging'],
        spaces: Array.from({ length: count }, (_, idx) => ({
          spaceNumber: `CP-${idx + 1}`,
          zone: 'Basement 1',
          hourlyRatePaise: campusHourlyRate * 100,
          dailyRatePaise: campusHourlyRate * 8 * 100,
          isCovered: true,
          hasEVCharging: idx < 2,
          corporateAllocation: {
            employeeOnly: false,
            nighttimePublicRelease: true,
            nighttimeStart: '19:00',
            nighttimeEnd: '08:00',
          },
        })),
      });
      setCreateModalOpen(false);
      setCampusName('');
      setCampusStreet('');
      fetchCorporateData();
    } catch (err: any) {
      alert(err.message || 'Failed to create corporate facility');
    }
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-gray-200 gap-4">
          <div>
            <div className="flex items-center space-x-2 text-purple-700 text-xs font-bold uppercase tracking-wider mb-1">
              <Building2 className="w-4 h-4" />
              <span>Commercial & Tech Campus Management</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-charcoal-900 tracking-tight">
              Corporate Parking Operations
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              Monetize nighttime office slots, manage zones, assign security guards and audit occupancy.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start">
            <button
              onClick={() => setCreateModalOpen(true)}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-xs transition-colors flex items-center space-x-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Campus</span>
            </button>
            {activeFacility && (
              <>
                <button
                  onClick={handleExportCsv}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-charcoal-900 font-bold rounded-xl text-xs transition-colors flex items-center space-x-1.5"
                >
                  <Download className="w-4 h-4" />
                  <span>Export CSV</span>
                </button>
                <button
                  onClick={() => setBulkModalOpen(true)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors flex items-center space-x-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Bulk Create Slots</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Facility Selector */}
        {facilities.length > 1 && (
          <div className="flex items-center space-x-2 overflow-x-auto pb-2">
            {facilities.map((fac) => (
              <button
                key={fac._id}
                onClick={() => handleSelectFacility(fac)}
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  activeFacility?._id === fac._id
                    ? 'bg-charcoal-900 text-white shadow-sm'
                    : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                {fac.name}
              </button>
            ))}
          </div>
        )}

        {/* Live Occupancy & Revenue Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Total Facility Slots</span>
            <div className="text-2xl font-extrabold text-charcoal-900">
              {activeFacility?.stats?.totalSpaces || activeFacility?.totalSlots || 0}
            </div>
            <p className="text-[11px] text-gray-400">Database-backed physical slots</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Live Parked Vehicles</span>
            <div className="text-2xl font-extrabold text-emerald-600">
              {activeFacility?.stats?.liveParked || analytics?.liveCheckedIn || 0}
            </div>
            <p className="text-[11px] text-gray-400">Vehicles currently checked in</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Nighttime Monetized Slots</span>
            <div className="text-2xl font-extrabold text-purple-700">
              {activeFacility?.stats?.nighttimeSpaces || 0}
            </div>
            <p className="text-[11px] text-gray-400">Open for public evening parking</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Corporate Revenue</span>
            <div className="text-2xl font-extrabold text-emerald-700">
              ₹{(analytics?.revenueRupees?.corporateEarnings || 0).toLocaleString('en-IN')}
            </div>
            <p className="text-[11px] text-gray-400">Net after 15% platform fee</p>
          </div>
        </div>

        {/* Corporate Section Tabs */}
        <div className="flex flex-wrap bg-white p-1 rounded-2xl border border-gray-200 shadow-xs text-xs font-bold w-fit">
          {(['overview', 'slots', 'guards', 'analytics'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setSearchParams(t === 'overview' ? {} : { tab: t })}
              className={`px-4 py-2 rounded-xl capitalize transition-all ${
                activeTab === t ? 'bg-charcoal-900 text-white' : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              {t === 'overview' ? 'All Operations' : t}
            </button>
          ))}
        </div>

        {/* Nighttime Parking Scheduler & Security Guard Assignment */}
        {(activeTab === 'overview' || activeTab === 'guards') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Nighttime Scheduler */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-4">
            <div className="flex items-center space-x-3 pb-3 border-b border-gray-100">
              <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                <Moon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-charcoal-900 text-base">Nighttime Public Parking</h3>
                <p className="text-xs text-gray-500">Release office spaces for residential neighbors (7 PM to 8 AM)</p>
              </div>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">
              When enabled, designated parking slots automatically appear in search results for nearby residents after standard office operating hours.
            </p>

            <div className="pt-2 flex items-center space-x-3">
              <button
                onClick={() => handleToggleNighttime(true)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors"
              >
                Enable Nighttime Release
              </button>
              <button
                onClick={() => handleToggleNighttime(false)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-colors"
              >
                Disable (Staff Only)
              </button>
            </div>
          </div>

          {/* Gate Guards */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-charcoal-900 text-base">Assigned Security Guards</h3>
                  <p className="text-xs text-gray-500">Personnel authorized to scan passes at the gate</p>
                </div>
              </div>
              <button
                onClick={() => setGuardModalOpen(true)}
                className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-bold"
              >
                + Assign Guard
              </button>
            </div>

            <div className="space-y-2 text-xs">
              {activeFacility?.assignedGuards?.length === 0 ? (
                <p className="text-gray-400 py-4 text-center">No security guards assigned to this facility gate yet.</p>
              ) : (
                activeFacility?.assignedGuards?.map((g: any) => (
                  <div key={g._id} className="p-3 bg-gray-50 rounded-xl flex justify-between items-center">
                    <div>
                      <span className="font-bold text-charcoal-900">{g.name}</span>
                      <span className="text-gray-400 block text-[11px]">{g.email} • {g.phone}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                        Authorized Scanner
                      </span>
                      <button
                        onClick={() => handleRemoveGuard(g._id)}
                        aria-label={`Unassign ${g.name}`}
                        className="p-1 text-rose-600 hover:bg-rose-50 rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
        )}

        {/* Zone & Slot Allocation Management */}
        {(activeTab === 'overview' || activeTab === 'slots') && !activeFacility && !isLoading && (
          <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm text-center space-y-3">
            <Building2 className="w-8 h-8 text-purple-600 mx-auto" />
            <h3 className="text-base font-extrabold text-charcoal-900">No Corporate Facility Registered Yet</h3>
            <p className="text-xs text-gray-500 max-w-md mx-auto">
              Register your corporate office campus first to manage zones, individual slots, and nighttime public allocation.
            </p>
            <button
              onClick={() => setCreateModalOpen(true)}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold"
            >
              + Add Corporate Campus
            </button>
          </div>
        )}

        {(activeTab === 'overview' || activeTab === 'slots') && activeFacility && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
              <div>
                <h3 className="font-extrabold text-charcoal-900 text-base">
                  Zones, Slots &amp; Employee vs Public Allocation ({(activeFacility.spaces || []).length} Slots)
                </h3>
                <p className="text-xs text-gray-500">
                  Manage individual slots in {activeFacility.name}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={zoneFilter}
                  onChange={(e) => setZoneFilter(e.target.value)}
                  className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-charcoal-900"
                >
                  <option value="all">All Zones</option>
                  {Array.from(new Set((activeFacility.spaces || []).map((s: any) => s.zone || 'Basement 1'))).map(
                    (z: any) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    )
                  )}
                </select>
                <button
                  onClick={() => {
                    setSingleSlotNumber(`CP-${(activeFacility.spaces?.length || 0) + 1}`);
                    setSingleSlotModalOpen(true);
                  }}
                  className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold"
                >
                  + Add Slot
                </button>
                <button
                  onClick={() => setBulkModalOpen(true)}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold"
                >
                  + Bulk Create
                </button>
              </div>
            </div>

            <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-400 uppercase text-[10px] sticky top-0">
                  <tr>
                    <th className="p-3">Slot</th>
                    <th className="p-3">Zone</th>
                    <th className="p-3">Hourly Rate</th>
                    <th className="p-3">Employee Only</th>
                    <th className="p-3">Nighttime Public</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {(activeFacility.spaces || []).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-gray-400">
                        No slots created in this facility yet. Use &ldquo;+ Add Slot&rdquo; or &ldquo;+ Bulk Create&rdquo;.
                      </td>
                    </tr>
                  ) : (
                    (activeFacility.spaces || [])
                      .filter((sp: any) => zoneFilter === 'all' || (sp.zone || 'Basement 1') === zoneFilter)
                      .map((sp: any) => (
                        <tr key={sp._id} className="hover:bg-gray-50/70">
                          <td className="p-3 font-mono font-bold text-charcoal-900">{sp.spaceNumber}</td>
                          <td className="p-3 text-gray-600">{sp.zone}</td>
                          <td className="p-3 font-bold">₹{Math.round((sp.pricing?.hourlyRatePaise || 4000) / 100)}</td>
                          <td className="p-3">
                            <button
                              onClick={() => handleToggleSlotAllocation(sp, 'employeeOnly')}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                                sp.corporateAllocation?.employeeOnly
                                  ? 'bg-purple-600 text-white'
                                  : 'bg-gray-100 text-gray-600'
                              }`}
                            >
                              {sp.corporateAllocation?.employeeOnly ? 'Staff Only' : 'Shared'}
                            </button>
                          </td>
                          <td className="p-3">
                            <button
                              onClick={() => handleToggleSlotAllocation(sp, 'nighttimePublicRelease')}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                                sp.corporateAllocation?.nighttimePublicRelease
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-gray-100 text-gray-600'
                              }`}
                            >
                              {sp.corporateAllocation?.nighttimePublicRelease ? 'Night Public ON' : 'OFF'}
                            </button>
                          </td>
                          <td className="p-3 text-right">
                            <button
                              onClick={() => handleDeleteSlot(sp._id, sp.spaceNumber)}
                              aria-label={`Delete slot ${sp.spaceNumber}`}
                              className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Facility Reservations & Gate Entry/Exit Logs */}
        {(activeTab === 'overview' || activeTab === 'analytics') && activeFacility && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
              <h3 className="font-extrabold text-charcoal-900 text-base pb-3 border-b border-gray-100">
                Facility Reservations
              </h3>
              {(analytics?.facilityReservations || []).length === 0 ? (
                <p className="text-xs text-gray-400 py-6 text-center">No reservations yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {analytics.facilityReservations.slice(0, 8).map((b: any) => (
                    <div key={b._id} className="p-3 rounded-xl bg-gray-50 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-mono font-bold text-charcoal-900">{b.bookingCode}</span>
                        <span className="block text-[11px] text-gray-500">
                          {b.driverId?.name} • {b.vehicleSnapshot?.registrationNumber} ({b.parkingSpaceId?.spaceNumber})
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-white border border-gray-200">
                        {b.status.replace('_', ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
              <h3 className="font-extrabold text-charcoal-900 text-base pb-3 border-b border-gray-100">
                Vehicle Entry &amp; Exit Logs
              </h3>
              {accessLogs.length === 0 ? (
                <p className="text-xs text-gray-400 py-6 text-center">No gate activity logged yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {accessLogs.slice(0, 8).map((log: any) => (
                    <div key={log._id} className="p-3 rounded-xl bg-gray-50 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-mono font-bold text-charcoal-900">{log.vehicleNumber}</span>
                        <span className="block text-[11px] text-gray-500 capitalize">
                          {log.action.replace('_', ' ')} • {log.result.replace('_', ' ')}
                        </span>
                      </div>
                      <span className="text-[11px] text-gray-400">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* BULK CREATE SLOTS MODAL */}
      {bulkModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100">
              <h3 className="font-extrabold text-charcoal-900 text-base">Bulk Slot Generator</h3>
              <button onClick={() => setBulkModalOpen(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>

            <form onSubmit={handleGenerateBulkSlots} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-gray-700 mb-1">Zone / Wing Name</label>
                <input
                  type="text"
                  required
                  value={bulkZone}
                  onChange={(e) => setBulkZone(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 mb-1">Slot Prefix</label>
                  <input
                    type="text"
                    required
                    value={bulkPrefix}
                    onChange={(e) => setBulkPrefix(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 mb-1">Number of Slots</label>
                  <input
                    type="number"
                    min="5"
                    max="100"
                    value={bulkCount}
                    onChange={(e) => setBulkCount(Number(e.target.value))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none"
                  />
                </div>
              </div>

              <p className="text-[11px] text-gray-400">
                Will create slots {bulkPrefix}-1 to {bulkPrefix}-{bulkCount} in {bulkZone} with 15-minute concurrency block protection.
              </p>

              <button
                type="submit"
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors"
              >
                Generate {bulkCount} Slots
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ASSIGN / INVITE GUARD MODAL */}
      {guardModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100">
              <h3 className="font-extrabold text-charcoal-900 text-base">Authorize Security Guard</h3>
              <button onClick={() => setGuardModalOpen(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setGuardMode('new')}
                className={`py-2 rounded-lg transition-all ${
                  guardMode === 'new' ? 'bg-white text-charcoal-900 shadow-xs' : 'text-gray-500'
                }`}
              >
                Create New Guard
              </button>
              <button
                type="button"
                onClick={() => setGuardMode('existing')}
                className={`py-2 rounded-lg transition-all ${
                  guardMode === 'existing' ? 'bg-white text-charcoal-900 shadow-xs' : 'text-gray-500'
                }`}
              >
                Assign Existing User
              </button>
            </div>

            <form onSubmit={handleAssignGuard} className="space-y-3 text-xs font-semibold">
              {guardMode === 'new' && (
                <>
                  <div>
                    <label className="block text-gray-700 mb-1">Guard Full Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ramesh Security"
                      value={guardName}
                      onChange={(e) => setGuardName(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 mb-1">Phone Number</label>
                    <input
                      type="tel"
                      required
                      placeholder="9876543210"
                      value={guardPhone}
                      onChange={(e) => setGuardPhone(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-gray-700 mb-1">Guard Account Email</label>
                <input
                  type="email"
                  required
                  placeholder="guard@company.com"
                  value={guardEmail}
                  onChange={(e) => setGuardEmail(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none"
                />
              </div>

              {guardMode === 'new' && (
                <div>
                  <label className="block text-gray-700 mb-1">Temporary Password (min 6 chars)</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="At least 6 characters"
                    value={guardPassword}
                    onChange={(e) => setGuardPassword(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none"
                  />
                </div>
              )}

              <p className="text-[11px] text-gray-400">
                Grants Security Guard role and gate scanner permissions exclusively for {activeFacility?.name}.
              </p>

              <button
                type="submit"
                className="w-full py-3 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs transition-colors"
              >
                {guardMode === 'new' ? 'Create & Assign Guard' : 'Authorize Existing User'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ADD SINGLE SLOT MODAL */}
      {singleSlotModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100">
              <h3 className="font-extrabold text-charcoal-900 text-base">Add Individual Corporate Slot</h3>
              <button onClick={() => setSingleSlotModalOpen(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            <form onSubmit={handleAddSingleSlot} className="space-y-3 text-xs font-semibold">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 mb-1">Slot Number</label>
                  <input
                    type="text"
                    required
                    value={singleSlotNumber}
                    onChange={(e) => setSingleSlotNumber(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 mb-1">Zone</label>
                  <input
                    type="text"
                    required
                    value={singleSlotZone}
                    onChange={(e) => setSingleSlotZone(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5"
                  />
                </div>
              </div>
              <div>
                <label className="block text-gray-700 mb-1">Hourly Rate (₹)</label>
                <input
                  type="number"
                  min="10"
                  required
                  value={singleSlotRate}
                  onChange={(e) => setSingleSlotRate(Number(e.target.value))}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5"
                />
              </div>
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={singleSlotEV}
                  onChange={(e) => setSingleSlotEV(e.target.checked)}
                />
                <span>EV Fast Charging Enabled</span>
              </label>
              <button
                type="submit"
                className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-xs"
              >
                Create Slot
              </button>
            </form>
          </div>
        </div>
      )}

      {/* CREATE CORPORATE CAMPUS MODAL */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100">
              <h3 className="font-extrabold text-charcoal-900 text-base">Register Corporate Campus</h3>
              <button onClick={() => setCreateModalOpen(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>

            <form onSubmit={handleCreateCampus} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-gray-700 mb-1">Campus / Office Tower Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Acme Tech Tower B"
                  value={campusName}
                  onChange={(e) => setCampusName(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-gray-700 mb-1">Area / Hub</label>
                  <input
                    type="text"
                    required
                    value={campusArea}
                    onChange={(e) => setCampusArea(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 mb-1">Rate (₹/hr)</label>
                  <input
                    type="number"
                    min="10"
                    required
                    value={campusHourlyRate}
                    onChange={(e) => setCampusHourlyRate(Number(e.target.value))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 mb-1">Initial Slots</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    required
                    value={campusInitialSlots}
                    onChange={(e) => setCampusInitialSlots(Number(e.target.value))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-gray-700 mb-1">Street Address</label>
                <input
                  type="text"
                  required
                  placeholder="ITPL Main Road"
                  value={campusStreet}
                  onChange={(e) => setCampusStreet(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-xs transition-colors"
              >
                Create Corporate Facility
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
