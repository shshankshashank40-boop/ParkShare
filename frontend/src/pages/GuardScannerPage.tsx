import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield,
  QrCode,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Car,
  Clock,
  Search,
  MapPin,
  FileWarning,
  LogIn,
  LogOut as LogOutIcon,
} from 'lucide-react';
import { api } from '../services/api.ts';

export const GuardScannerPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeView = (searchParams.get('view') as 'all' | 'scanner' | 'occupancy' | null) || 'all';

  const [tokenOrCode, setTokenOrCode] = useState<string>('');
  const [validationResult, setValidationResult] = useState<any | null>(null);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [actionMessage, setActionMessage] = useState<string>('');
  const [actionError, setActionError] = useState<string>('');

  // Assigned facilities strictly scoped to this guard
  const [facilities, setFacilities] = useState<any[]>([]);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string>('');
  const [occupancyData, setOccupancyData] = useState<any | null>(null);
  const [recentLogs, setRecentLogs] = useState<any[]>([]);
  const [loadingFacilities, setLoadingFacilities] = useState<boolean>(true);

  // Incident reporting state
  const [incidentVehicle, setIncidentVehicle] = useState<string>('');
  const [incidentDesc, setIncidentDesc] = useState<string>('');
  const [incidentSubmitting, setIncidentSubmitting] = useState<boolean>(false);
  const [incidentSuccess, setIncidentSuccess] = useState<string>('');

  const fetchFacilityTelemetry = async (facId: string) => {
    if (!facId) return;
    try {
      const [occRes, logsRes]: any = await Promise.all([
        api.get(`/guards/facilities/${facId}/occupancy`),
        api.get(`/guards/facilities/${facId}/logs`),
      ]);
      setOccupancyData(occRes);
      setRecentLogs(logsRes.logs || []);
    } catch (err) {
      console.error('Failed to load facility telemetry', err);
    }
  };

  useEffect(() => {
    const initAssignedFacilities = async () => {
      setLoadingFacilities(true);
      try {
        const res: any = await api.get('/guards/my-facilities');
        const assigned = res.facilities || [];
        setFacilities(assigned);
        if (assigned.length > 0) {
          const initialId = assigned[0]._id;
          setSelectedFacilityId(initialId);
          await fetchFacilityTelemetry(initialId);
        }
      } catch (err) {
        console.error('Failed to fetch assigned facilities', err);
      } finally {
        setLoadingFacilities(false);
      }
    };
    initAssignedFacilities();
  }, []);

  useEffect(() => {
    if (!selectedFacilityId) return;
    fetchFacilityTelemetry(selectedFacilityId);
    const timer = setInterval(() => fetchFacilityTelemetry(selectedFacilityId), 20000);
    return () => clearInterval(timer);
  }, [selectedFacilityId]);

  const handleVerify = async (codeToVerify?: string) => {
    const code = (codeToVerify || tokenOrCode).trim();
    if (!code) return;

    setIsVerifying(true);
    setActionMessage('');
    setActionError('');
    setValidationResult(null);

    try {
      const res: any = await api.post('/guards/verify-pass', {
        tokenOrCode: code,
        facilityId: selectedFacilityId || undefined,
      });
      setValidationResult(res.validation);
      const scannedFacId =
        res.validation?.booking?.facilityId?._id || res.validation?.booking?.facilityId;
      if (scannedFacId && facilities.some((f) => f._id === scannedFacId)) {
        setSelectedFacilityId(scannedFacId);
      }
    } catch (err: any) {
      setActionError(err.message || 'Verification failed');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleCheckIn = async (bookingId: string) => {
    setActionError('');
    try {
      await api.post('/guards/check-in', { bookingId, notes: 'Security Gate Pass Verified' });
      setActionMessage('Vehicle successfully checked-in and granted entry!');
      if (tokenOrCode.trim()) handleVerify(tokenOrCode);
      if (selectedFacilityId) fetchFacilityTelemetry(selectedFacilityId);
    } catch (err: any) {
      setActionError(err.message || 'Check-in failed');
    }
  };

  const handleCheckOut = async (bookingId: string) => {
    setActionError('');
    try {
      const res: any = await api.post('/guards/check-out', { bookingId, notes: 'Gate Exit' });
      if (res.isOverstay) {
        setActionMessage(`Vehicle checked out with OVERSTAY of ${res.overstayMinutes} minutes.`);
      } else {
        setActionMessage('Vehicle checked out successfully. Gate exit recorded.');
      }
      if (tokenOrCode.trim()) handleVerify(tokenOrCode);
      if (selectedFacilityId) fetchFacilityTelemetry(selectedFacilityId);
    } catch (err: any) {
      setActionError(err.message || 'Check-out failed');
    }
  };

  const handleReportIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFacilityId) return;
    setIncidentSubmitting(true);
    setIncidentSuccess('');
    try {
      await api.post('/guards/incidents', {
        facilityId: selectedFacilityId,
        vehicleNumber: incidentVehicle.trim() || 'N/A',
        description: incidentDesc.trim(),
      });
      setIncidentSuccess('Incident logged and security managers notified.');
      setIncidentVehicle('');
      setIncidentDesc('');
      fetchFacilityTelemetry(selectedFacilityId);
    } catch (err: any) {
      alert(err.message || 'Failed to log incident');
    } finally {
      setIncidentSubmitting(false);
    }
  };

  const activeFacility = facilities.find((f) => f._id === selectedFacilityId) || null;

  return (
    <div className="py-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header & Assigned Facility Selector */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold shrink-0">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-lg sm:text-2xl font-extrabold text-charcoal-900 tracking-tight">
                  Security Gate Operations
                </h1>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                  Assigned Gate Mode
                </span>
              </div>
              {activeFacility ? (
                <p className="text-xs text-gray-500 mt-0.5 flex items-center space-x-1">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>
                    {activeFacility.name} • {activeFacility.address?.area}, {activeFacility.address?.city}
                  </span>
                </p>
              ) : (
                <p className="text-xs text-gray-500 mt-0.5">
                  Verify QR passes and manage gate check-in / check-out.
                </p>
              )}
            </div>
          </div>

          {facilities.length > 0 && (
            <select
              value={selectedFacilityId}
              onChange={(e) => setSelectedFacilityId(e.target.value)}
              className="bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-charcoal-900 focus:outline-none"
            >
              {facilities.map((f) => (
                <option key={f._id} value={f._id}>
                  {f.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Empty unassigned state */}
        {!loadingFacilities && facilities.length === 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-3xl p-6 text-center space-y-2">
            <AlertTriangle className="w-8 h-8 text-amber-600 mx-auto" />
            <h2 className="text-sm font-extrabold text-charcoal-900">
              No Parking Facilities Assigned Yet
            </h2>
            <p className="text-xs text-gray-600 max-w-md mx-auto">
              Your Security Guard account has not been assigned to a facility gate yet. Ask your Corporate Manager or Administrator to authorize you on a facility.
            </p>
          </div>
        )}

        {/* Quick mobile-friendly view switch */}
        <div className="flex bg-white p-1 rounded-2xl border border-gray-200 shadow-xs text-xs font-bold w-fit">
          {(['all', 'scanner', 'occupancy'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setSearchParams(v === 'all' ? {} : { view: v })}
              className={`px-4 py-2 rounded-xl capitalize transition-all ${
                activeView === v ? 'bg-charcoal-900 text-white' : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              {v === 'all' ? 'All Gate Tools' : v === 'scanner' ? 'QR Scanner' : 'Occupancy & Alerts'}
            </button>
          ))}
        </div>

        {/* Scanner Input Card */}
        {(activeView === 'all' || activeView === 'scanner') && (
          <div className="bg-white rounded-3xl p-5 sm:p-8 border border-gray-100 shadow-xl space-y-5">
            <div className="space-y-2">
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                Scan QR Pass or Enter Booking Code
              </label>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="relative flex-1">
                  <QrCode className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    placeholder="e.g. PK-20261201-8472 or paste QR pass token"
                    value={tokenOrCode}
                    onChange={(e) => setTokenOrCode(e.target.value.toUpperCase())}
                    onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
                    className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm font-mono font-bold text-charcoal-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleVerify()}
                  disabled={isVerifying || !tokenOrCode}
                  className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-md flex items-center justify-center space-x-1.5 disabled:opacity-50"
                >
                  <Search className="w-4 h-4" />
                  <span>{isVerifying ? 'Verifying...' : 'Verify Pass'}</span>
                </button>
              </div>
            </div>

            {actionMessage && (
              <div className="p-4 bg-emerald-50 text-emerald-900 rounded-2xl border border-emerald-200 text-xs font-semibold flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{actionMessage}</span>
              </div>
            )}

            {actionError && (
              <div className="p-4 bg-red-50 text-red-900 rounded-2xl border border-red-200 text-xs font-semibold flex items-center space-x-2">
                <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{actionError}</span>
              </div>
            )}

            {validationResult && (
              <div
                className={`p-5 sm:p-6 rounded-3xl border space-y-4 ${
                  validationResult.valid
                    ? 'bg-emerald-50/40 border-emerald-200'
                    : 'bg-red-50/40 border-red-200'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-4">
                    {validationResult.valid ? (
                      <div className="relative flex items-center justify-center w-12 h-12 shrink-0">
                        <motion.div
                          initial={{ scale: 0.7, opacity: 0.9 }}
                          animate={{ scale: [1, 1.5, 1.8], opacity: [0.8, 0.2, 0] }}
                          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut' }}
                          className="absolute inset-0 rounded-full border-2 border-emerald-500 pointer-events-none"
                        />
                        <motion.div
                          initial={{ scale: 0.8, opacity: 0.7 }}
                          animate={{ scale: [1, 1.3], opacity: [0.6, 0] }}
                          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut', delay: 0.35 }}
                          className="absolute inset-0 rounded-full bg-emerald-400/20 pointer-events-none"
                        />
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: 'spring', stiffness: 260, damping: 16 }}
                          className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-600/30 z-10"
                        >
                          <CheckCircle2 className="w-6 h-6" />
                        </motion.div>
                      </div>
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-red-600 text-white flex items-center justify-center">
                        <AlertTriangle className="w-6 h-6" />
                      </div>
                    )}
                    <div>
                      <h3 className="font-extrabold text-charcoal-900 text-base">
                        {validationResult.valid ? 'Authorized Parking Pass' : 'Pass Invalid / Alert'}
                      </h3>
                      <p className="text-xs text-gray-600 mt-0.5">{validationResult.reason}</p>
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                      validationResult.valid ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
                    }`}
                  >
                    {validationResult.status.replace('_', ' ')}
                  </span>
                </div>

                {validationResult.booking && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-gray-200/60 text-xs">
                    <div className="p-2.5 bg-white rounded-xl shadow-xs">
                      <span className="text-[10px] font-bold text-gray-400 uppercase block">Vehicle Reg</span>
                      <span className="font-mono font-extrabold text-charcoal-900 text-sm">
                        {validationResult.booking.vehicleSnapshot?.registrationNumber}
                      </span>
                    </div>
                    <div className="p-2.5 bg-white rounded-xl shadow-xs">
                      <span className="text-[10px] font-bold text-gray-400 uppercase block">Assigned Slot</span>
                      <span className="font-extrabold text-charcoal-900 text-sm">
                        {validationResult.booking.parkingSpaceId?.spaceNumber || 'Slot 1'}
                      </span>
                    </div>
                    <div className="p-2.5 bg-white rounded-xl shadow-xs">
                      <span className="text-[10px] font-bold text-gray-400 uppercase block">Driver</span>
                      <span className="font-bold text-charcoal-900">
                        {validationResult.booking.driverId?.name || 'Driver'}
                      </span>
                    </div>
                    <div className="p-2.5 bg-white rounded-xl shadow-xs">
                      <span className="text-[10px] font-bold text-gray-400 uppercase block">Window</span>
                      <span className="font-bold text-charcoal-900">
                        {new Date(validationResult.booking.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} -{' '}
                        {new Date(validationResult.booking.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                )}

                <div className="pt-2 flex space-x-3">
                  {validationResult.booking?.status === 'confirmed' && (
                    <button
                      onClick={() => handleCheckIn(validationResult.booking._id)}
                      className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors shadow-sm flex items-center justify-center space-x-1.5"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>Confirm Vehicle Check-In</span>
                    </button>
                  )}

                  {validationResult.booking?.status === 'checked_in' && (
                    <button
                      onClick={() => handleCheckOut(validationResult.booking._id)}
                      className="flex-1 py-3 bg-charcoal-900 hover:bg-black text-white font-bold rounded-xl text-xs transition-colors shadow-sm flex items-center justify-center space-x-1.5"
                    >
                      <LogOutIcon className="w-4 h-4 text-emerald-400" />
                      <span>Confirm Vehicle Check-Out &amp; Exit</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Assigned Facility Operational Telemetry */}
        {activeFacility && (activeView === 'all' || activeView === 'occupancy') && (
          <div className="space-y-6">
            {occupancyData && (
              <div className="bg-white rounded-3xl p-5 sm:p-8 border border-gray-100 shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-gray-100">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                      Assigned Facility Telemetry
                    </span>
                    <h2 className="text-lg font-extrabold text-charcoal-900">
                      {occupancyData.facility?.name}
                    </h2>
                    <p className="text-[11px] text-gray-500">
                      {occupancyData.facility?.instructions}
                    </p>
                  </div>
                </div>

                {/* Operational KPI Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-100">
                    <span className="text-[10px] font-bold uppercase text-gray-400 block">Parked Now</span>
                    <span className="text-xl font-extrabold text-charcoal-900">
                      {occupancyData.occupancy?.parkedCount || 0} / {occupancyData.occupancy?.totalSlots || 0}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-100">
                    <span className="text-[10px] font-bold uppercase text-emerald-700 block">Available</span>
                    <span className="text-xl font-extrabold text-emerald-700">
                      {occupancyData.occupancy?.availableCount || 0}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-100">
                    <span className="text-[10px] font-bold uppercase text-blue-700 block">Expected Arrivals</span>
                    <span className="text-xl font-extrabold text-blue-700">
                      {(occupancyData.upcomingBookings || []).length}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-100">
                    <span className="text-[10px] font-bold uppercase text-amber-700 block">Departures (&le;60m)</span>
                    <span className="text-xl font-extrabold text-amber-700">
                      {occupancyData.occupancy?.upcomingDeparturesCount || 0}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-100">
                    <span className="text-[10px] font-bold uppercase text-rose-700 block">Overstay Alerts</span>
                    <span className="text-xl font-extrabold text-rose-700">
                      {occupancyData.occupancy?.overstayCount || 0}
                    </span>
                  </div>
                </div>

                {/* Expected Arrivals & Currently Parked Vehicles */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Expected Vehicle Arrivals */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                      Expected Vehicle Arrivals
                    </h3>
                    {(occupancyData.upcomingBookings || []).length === 0 ? (
                      <p className="text-xs text-gray-400 py-5 text-center bg-gray-50 rounded-2xl">
                        No pending arrivals scheduled.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {occupancyData.upcomingBookings.map((b: any) => (
                          <div key={b._id} className="p-3 rounded-2xl bg-gray-50 border border-gray-100 flex items-center justify-between gap-2">
                            <div>
                              <span className="font-mono font-extrabold text-xs text-charcoal-900">
                                {b.vehicleSnapshot?.registrationNumber}
                              </span>
                              <span className="text-[10px] text-gray-500 ml-2">
                                {b.parkingSpaceId?.spaceNumber} • {b.bookingCode}
                              </span>
                              <p className="text-[11px] text-gray-500">
                                {b.driverId?.name} • ETA {new Date(b.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                            <button
                              onClick={() => handleCheckIn(b._id)}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-bold shrink-0"
                            >
                              Check In
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Currently Parked Vehicles & Overstay Alerts */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                      Currently Parked &amp; Overstay Monitor
                    </h3>
                    {(occupancyData.checkedInBookings || []).length === 0 ? (
                      <p className="text-xs text-gray-400 py-5 text-center bg-gray-50 rounded-2xl">
                        No vehicles currently inside facility.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {occupancyData.checkedInBookings.map((b: any) => {
                          const ov = b.overstayStatus || {};
                          return (
                            <div
                              key={b._id}
                              className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                                ov.isOverstay
                                  ? 'bg-rose-50/70 border-rose-200'
                                  : ov.isGracePeriod
                                  ? 'bg-amber-50/70 border-amber-200'
                                  : 'bg-gray-50 border-gray-100'
                              }`}
                            >
                              <div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-mono font-extrabold text-xs text-charcoal-900">
                                    {b.vehicleSnapshot?.registrationNumber}
                                  </span>
                                  <span className="text-[10px] text-gray-500">
                                    ({b.parkingSpaceId?.spaceNumber || 'Slot'})
                                  </span>
                                  {ov.isOverstay && (
                                    <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold">
                                      OVERSTAY +{ov.overstayMinutes}m
                                    </span>
                                  )}
                                  {ov.isGracePeriod && (
                                    <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-extrabold">
                                      GRACE ({15 - (ov.overstayMinutes || 0)}m left)
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-gray-500 mt-0.5">
                                  {b.driverId?.name || 'Driver'} • Departs{' '}
                                  {new Date(b.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </p>
                              </div>
                              <button
                                onClick={() => handleCheckOut(b._id)}
                                className="px-3 py-1.5 bg-charcoal-900 hover:bg-black text-white rounded-xl text-[11px] font-bold shrink-0"
                              >
                                Check Out
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Recent Access Logs & Incident Reporting */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4 border-t border-gray-100">
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                      Vehicle Access Logs
                    </h3>
                    {recentLogs.length === 0 ? (
                      <p className="text-xs text-gray-400 py-4 bg-gray-50 rounded-2xl text-center">
                        No gate logs recorded yet.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {recentLogs.slice(0, 10).map((log: any) => (
                          <div key={log._id} className="p-2.5 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-between text-[11px]">
                            <div>
                              <span className="font-mono font-bold text-charcoal-900">{log.vehicleNumber}</span>
                              <span className="block text-[10px] text-gray-500 capitalize">
                                {log.action.replace('_', ' ')} • {log.result.replace('_', ' ')}
                              </span>
                              {log.notes && <span className="text-[10px] text-gray-400 block">{log.notes}</span>}
                            </div>
                            <span className="text-[10px] text-gray-400 shrink-0">
                              {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Gate Incident Reporting */}
                  <form onSubmit={handleReportIncident} className="space-y-3 bg-gray-50 rounded-2xl p-4 border border-gray-200/70">
                    <div className="flex items-center space-x-2">
                      <FileWarning className="w-4 h-4 text-rose-600" />
                      <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal-900">
                        Report Gate Incident
                      </h3>
                    </div>

                    {incidentSuccess && (
                      <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl text-[11px] font-bold">
                        {incidentSuccess}
                      </div>
                    )}

                    <input
                      type="text"
                      placeholder="Vehicle Plate (optional, e.g. KA01AB1234)"
                      value={incidentVehicle}
                      onChange={(e) => setIncidentVehicle(e.target.value.toUpperCase())}
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-mono uppercase focus:outline-none"
                    />
                    <textarea
                      rows={3}
                      required
                      minLength={5}
                      placeholder="Describe unauthorized parking, barrier issue, or overstay incident..."
                      value={incidentDesc}
                      onChange={(e) => setIncidentDesc(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={incidentSubmitting}
                      className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-colors disabled:opacity-50"
                    >
                      {incidentSubmitting ? 'Logging Incident...' : 'Log Security Incident'}
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
