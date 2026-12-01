import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  Filter,
  SlidersHorizontal,
  Navigation,
  Star,
  Shield,
  Zap,
  Car,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowUpDown,
  X,
  CreditCard,
  QrCode,
} from 'lucide-react';
import { LeafletMap } from '../components/common/LeafletMap.tsx';
import { CarParkingSuccessModal } from '../components/common/CarParkingSuccessModal.tsx';
import { OnboardingChecklist } from '../components/common/OnboardingChecklist.tsx';
import { api } from '../services/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { RankedSearchResult, ParkingSpace, ParkingFacility } from '../types/index.ts';
import { motion } from 'framer-motion';

export const SearchPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, vehicles } = useAuth();

  // Search state
  const [area, setArea] = useState<string>(searchParams.get('area') || 'Koramangala');
  const [vehicleType, setVehicleType] = useState<string>(searchParams.get('vehicleType') || 'sedan');
  const [maxDistanceKm, setMaxDistanceKm] = useState<number>(10);
  const [maxPrice, setMaxPrice] = useState<number>(100);
  const [isCovered, setIsCovered] = useState<boolean>(false);
  const [hasEVCharging, setHasEVCharging] = useState<boolean>(false);
  const [hasCCTV, setHasCCTV] = useState<boolean>(false);

  // Results state
  const [results, setResults] = useState<RankedSearchResult[]>([]);
  const [selectedResult, setSelectedResult] = useState<RankedSearchResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'split' | 'list' | 'map'>('split');
  const [filterModalOpen, setFilterModalOpen] = useState<boolean>(false);

  // Booking hold modal state
  const [bookingModalItem, setBookingModalItem] = useState<RankedSearchResult | null>(null);
  const [bookingVehicleId, setBookingVehicleId] = useState<string>('');
  const [customRegNumber, setCustomRegNumber] = useState<string>('');
  const [bookingHours, setBookingHours] = useState<number>(2);
  const [isHolding, setIsHolding] = useState<boolean>(false);
  const [createdBooking, setCreatedBooking] = useState<any | null>(null);
  const [paymentProcessing, setPaymentProcessing] = useState<boolean>(false);
  const [bookingError, setBookingError] = useState<string>('');
  const [showSuccessModal, setShowSuccessModal] = useState<boolean>(false);

  const fetchResults = async () => {
    setIsLoading(true);
    try {
      const queryParams = new URLSearchParams({
        area,
        vehicleType,
        maxDistanceKm: maxDistanceKm.toString(),
        maxPrice: maxPrice.toString(),
      });
      if (isCovered) queryParams.set('isCovered', 'true');
      if (hasEVCharging) queryParams.set('hasEVCharging', 'true');
      if (hasCCTV) queryParams.set('amenities', 'cctv');

      const data: any = await api.get(`/parking/search?${queryParams.toString()}`);
      setResults(data.results || []);
      if (data.results?.length > 0 && !selectedResult) {
        setSelectedResult(data.results[0]);
      }
    } catch (err) {
      console.error(err);
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchResults();
  }, [area, vehicleType, maxDistanceKm, maxPrice, isCovered, hasEVCharging, hasCCTV]);

  useEffect(() => {
    if (vehicles.length > 0 && !bookingVehicleId) {
      const def = vehicles.find((v) => v.isDefault) || vehicles[0];
      setBookingVehicleId(def._id);
    }
  }, [vehicles]);

  const handleUseCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setArea('Bengaluru Central');
          fetchResults();
        },
        () => alert('Could not get current location. Defaulting to Koramangala, Bengaluru.')
      );
    }
  };

  const handleCreateHold = async () => {
    if (!user) {
      navigate('/login?redirect=/search');
      return;
    }
    if (!bookingModalItem) return;

    setBookingError('');
    setIsHolding(true);

    try {
      const start = new Date();
      const end = new Date(start.getTime() + bookingHours * 60 * 60 * 1000);

      const payload: any = {
        parkingSpaceId: bookingModalItem.space._id,
        startTime: start.toISOString(),
        endTime: end.toISOString(),
      };

      if (bookingVehicleId) {
        payload.vehicleId = bookingVehicleId;
      } else {
        if (!customRegNumber) {
          setBookingError('Please select or enter vehicle registration number (e.g. KA01AB1234)');
          setIsHolding(false);
          return;
        }
        payload.customVehicle = {
          registrationNumber: customRegNumber.toUpperCase().replace(/\s/g, ''),
          brand: 'Standard',
          model: 'Passenger Car',
          vehicleType,
        };
      }

      const res: any = await api.post('/bookings/hold', payload);
      setCreatedBooking(res.booking);
    } catch (err: any) {
      setBookingError(err.message || 'Failed to create reservation hold. Slot may be contested.');
    } finally {
      setIsHolding(false);
    }
  };

  const handlePayAndConfirm = async () => {
    if (!createdBooking) return;
    setPaymentProcessing(true);
    setBookingError('');

    try {
      // 1. Get payment order (Razorpay or Demo Mode)
      const orderRes: any = await api.post(`/bookings/${createdBooking._id}/pay`);

      // 2. Complete payment verification
      await api.post(`/bookings/${createdBooking._id}/verify-payment`, {
        orderId: orderRes.orderId,
        paymentId: `PAY_DEMO_${Date.now()}`,
        signature: 'DEMO_SIGNATURE_OK',
        method: 'demo_payment',
      });

      // Show animated parking confirmation modal!
      setShowSuccessModal(true);
    } catch (err: any) {
      setBookingError(err.message || 'Payment processing failed');
    } finally {
      setPaymentProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col">
      {/* Top Filter Bar */}
      <div className="bg-white border-b border-gray-100 sticky top-16 z-30 px-4 py-3 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-2 flex-1 min-w-[280px]">
            <div className="relative flex-1">
              <MapPin className="w-4 h-4 text-emerald-600 absolute left-3 top-3" />
              <input
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="Search area (e.g. Koramangala, Whitefield, Indiranagar)..."
                className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-charcoal-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <button
              onClick={handleUseCurrentLocation}
              title="Use Current Location"
              className="p-2.5 bg-gray-50 hover:bg-emerald-50 text-gray-600 hover:text-emerald-700 border border-gray-200 rounded-xl transition-colors"
            >
              <Navigation className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center space-x-2">
            <select
              value={vehicleType}
              onChange={(e) => setVehicleType(e.target.value)}
              className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-charcoal-900 focus:outline-none"
            >
              <option value="sedan">Sedan / Hatchback</option>
              <option value="suv">SUV / MUV</option>
              <option value="ev_car">Electric Car (EV)</option>
              <option value="two_wheeler">Two Wheeler</option>
            </select>

            <button
              onClick={() => setFilterModalOpen(true)}
              className="flex items-center space-x-1.5 px-3 py-2 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters</span>
              {(isCovered || hasEVCharging || hasCCTV || maxPrice < 100) && (
                <span className="w-2 h-2 rounded-full bg-emerald-600" />
              )}
            </button>

            {/* Toggle view mode on desktop */}
            <div className="hidden lg:flex items-center bg-gray-100 p-0.5 rounded-xl border border-gray-200 text-xs font-medium">
              <button
                onClick={() => setViewMode('split')}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  viewMode === 'split' ? 'bg-white font-bold text-charcoal-900 shadow-xs' : 'text-gray-500'
                }`}
              >
                Split
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  viewMode === 'list' ? 'bg-white font-bold text-charcoal-900 shadow-xs' : 'text-gray-500'
                }`}
              >
                List
              </button>
              <button
                onClick={() => setViewMode('map')}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  viewMode === 'map' ? 'bg-white font-bold text-charcoal-900 shadow-xs' : 'text-gray-500'
                }`}
              >
                Map
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        <OnboardingChecklist roleContext="driver" />
        <div className="flex items-center justify-between mb-4">
          <p className="text-xs text-gray-500">
            Found <span className="font-bold text-charcoal-900">{results.length} verified parking spots</span> in {area}
          </p>
          <div className="flex items-center space-x-1 text-xs text-emerald-700 font-semibold bg-emerald-50 px-2 py-1 rounded-md">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Ranked by Proximity & Value</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start h-[calc(100vh-210px)]">
          {/* LIST VIEW */}
          {(viewMode === 'split' || viewMode === 'list') && (
            <div
              className={`${
                viewMode === 'split' ? 'lg:col-span-7' : 'lg:col-span-12'
              } h-full overflow-y-auto pr-1 space-y-4`}
            >
              {isLoading ? (
                <div className="p-16 flex flex-col items-center justify-center space-y-4 bg-white rounded-3xl border border-gray-100">
                  <div className="relative w-20 h-20 flex items-center justify-center">
                    <motion.div
                      animate={{ scale: [1, 2, 2.6], opacity: [0.7, 0.25, 0] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
                      className="absolute inset-0 rounded-full border-2 border-emerald-400 bg-emerald-500/10"
                    />
                    <motion.div
                      animate={{ scale: [1, 1.5, 2], opacity: [0.9, 0.35, 0] }}
                      transition={{ duration: 1.8, delay: 0.45, repeat: Infinity, ease: 'easeOut' }}
                      className="absolute inset-0 rounded-full border border-emerald-500"
                    />
                    <div className="w-11 h-11 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-600/30">
                      <MapPin className="w-5 h-5 text-white animate-bounce" />
                    </div>
                  </div>
                  <div className="text-center">
                    <h4 className="text-xs font-extrabold text-charcoal-900">Scanning Proximity Corridors...</h4>
                    <p className="text-[11px] text-gray-400 mt-0.5">Discovering verified slots in {area} with live availability</p>
                  </div>
                </div>
              ) : results.length === 0 ? (
                <div className="p-12 bg-white rounded-3xl border border-gray-100 text-center space-y-3">
                  <Car className="w-10 h-10 text-gray-300 mx-auto" />
                  <h3 className="text-sm font-bold text-charcoal-900">No parking spaces matched filters</h3>
                  <p className="text-xs text-gray-500 max-w-xs mx-auto">
                    Try expanding search radius or choosing another tech corridor like Koramangala or Whitefield.
                  </p>
                </div>
              ) : (
                results.map((item) => {
                  const isSelected = selectedResult?.space._id === item.space._id;
                  const hourlyRupees = (item.space.pricing.hourlyRatePaise / 100).toFixed(0);

                  return (
                    <div
                      key={item.space._id}
                      onClick={() => setSelectedResult(item)}
                      className={`bg-white rounded-2xl p-4 sm:p-5 border transition-all cursor-pointer hover:shadow-md ${
                        isSelected
                          ? 'border-emerald-600 shadow-emerald-600/10 ring-1 ring-emerald-600'
                          : 'border-gray-100 shadow-xs'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded">
                              {item.facility.type.replace('_', ' ')}
                            </span>
                            {item.recommendationBadges.map((badge, bIdx) => (
                              <span
                                key={bIdx}
                                className="text-[10px] font-semibold bg-gray-100 text-gray-700 px-2 py-0.5 rounded"
                              >
                                {badge}
                              </span>
                            ))}
                          </div>

                          <h3 className="text-sm sm:text-base font-extrabold text-charcoal-900 leading-tight">
                            {item.facility.name}
                          </h3>
                          <p className="text-xs text-gray-500 mt-0.5 flex items-center space-x-1">
                            <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                            <span>
                              {item.facility.address.street}, {item.facility.address.area}
                            </span>
                          </p>

                          <div className="flex items-center space-x-4 mt-3 text-xs text-gray-600">
                            <span className="font-semibold text-charcoal-900 flex items-center space-x-1">
                              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                              <span>{item.space.averageRating || 4.8}</span>
                            </span>
                            <span>•</span>
                            <span>{item.distanceKm} km from destination</span>
                            <span>•</span>
                            <span>Slot: {item.space.spaceNumber}</span>
                          </div>

                          <p className="text-[11px] text-emerald-700 bg-emerald-50/60 p-2 rounded-lg mt-2 font-medium">
                            {item.explanation}
                          </p>
                        </div>

                        {/* Pricing & CTA */}
                        <div className="sm:text-right shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100 flex sm:flex-col justify-between sm:justify-start items-center sm:items-end">
                          <div>
                            <span className="text-lg font-extrabold text-charcoal-900">₹{hourlyRupees}</span>
                            <span className="text-xs text-gray-400">/hr</span>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setBookingModalItem(item);
                            }}
                            className="mt-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
                          >
                            Reserve Slot
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* MAP VIEW */}
          {(viewMode === 'split' || viewMode === 'map') && (
            <div
              className={`${
                viewMode === 'split' ? 'hidden lg:block lg:col-span-5' : 'lg:col-span-12'
              } h-full border border-gray-200 rounded-3xl overflow-hidden shadow-sm`}
            >
              <LeafletMap
                items={results}
                selectedItem={selectedResult}
                onSelect={(item) => setSelectedResult(item)}
                height="100%"
              />
            </div>
          )}
        </div>
      </div>

      {/* FILTER DRAWER / MODAL */}
      {filterModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="font-extrabold text-charcoal-900 text-base">Filter Parking Options</h3>
              <button onClick={() => setFilterModalOpen(false)} className="p-1 text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-gray-700 mb-1">Max Hourly Rate: ₹{maxPrice}/hr</label>
                <input
                  type="range"
                  min="20"
                  max="150"
                  step="5"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                />
              </div>

              <div>
                <label className="block text-gray-700 mb-1">Max Distance: {maxDistanceKm} km</label>
                <input
                  type="range"
                  min="1"
                  max="25"
                  value={maxDistanceKm}
                  onChange={(e) => setMaxDistanceKm(Number(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-gray-100">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isCovered}
                    onChange={(e) => setIsCovered(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-600 accent-emerald-600"
                  />
                  <span>Covered Parking Only</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasEVCharging}
                    onChange={(e) => setHasEVCharging(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-600 accent-emerald-600"
                  />
                  <span>EV Fast Charger Equipped</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasCCTV}
                    onChange={(e) => setHasCCTV(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-600 accent-emerald-600"
                  />
                  <span>24/7 CCTV & Security Guard</span>
                </label>
              </div>
            </div>

            <div className="pt-2 flex space-x-3">
              <button
                onClick={() => {
                  setMaxPrice(100);
                  setMaxDistanceKm(10);
                  setIsCovered(false);
                  setHasEVCharging(false);
                  setHasCCTV(false);
                }}
                className="w-1/2 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs"
              >
                Reset
              </button>
              <button
                onClick={() => setFilterModalOpen(false)}
                className="w-1/2 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BOOKING CHECKOUT MODAL */}
      {bookingModalItem && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">Reserve Guaranteed Spot</span>
                <h3 className="font-extrabold text-charcoal-900 text-lg">{bookingModalItem.facility.name}</h3>
              </div>
              <button
                onClick={() => {
                  setBookingModalItem(null);
                  setCreatedBooking(null);
                  setBookingError('');
                }}
                className="p-1 text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {bookingError && (
              <div className="p-3 bg-red-50 text-red-700 rounded-xl text-xs font-medium border border-red-100">
                {bookingError}
              </div>
            )}

            {!createdBooking ? (
              // Step 1: Hold form
              <div className="space-y-4">
                {/* Slot Details */}
                <div className="p-3 bg-gray-50 rounded-2xl flex justify-between items-center text-xs">
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase font-bold">Slot Allocation</span>
                    <span className="font-extrabold text-charcoal-900">
                      {bookingModalItem.space.spaceNumber} ({bookingModalItem.space.zone})
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-gray-400 block text-[10px] uppercase font-bold">Hourly Rate</span>
                    <span className="font-extrabold text-emerald-700">
                      ₹{(bookingModalItem.space.pricing.hourlyRatePaise / 100).toFixed(0)}/hr
                    </span>
                  </div>
                </div>

                {/* Duration */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Select Duration
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {[1, 2, 4, 8].map((hrs) => (
                      <button
                        key={hrs}
                        type="button"
                        onClick={() => setBookingHours(hrs)}
                        className={`py-2 text-xs font-bold rounded-xl border transition-all ${
                          bookingHours === hrs
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        {hrs} {hrs === 1 ? 'Hour' : 'Hours'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Vehicle Selection */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Vehicle Registration
                  </label>
                  {vehicles.length > 0 ? (
                    <select
                      value={bookingVehicleId}
                      onChange={(e) => setBookingVehicleId(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-charcoal-900 focus:outline-none"
                    >
                      {vehicles.map((v) => (
                        <option key={v._id} value={v._id}>
                          {v.registrationNumber} ({v.brand} {v.model})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      placeholder="e.g. KA01AB1234"
                      value={customRegNumber}
                      onChange={(e) => setCustomRegNumber(e.target.value.toUpperCase())}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-charcoal-900 focus:outline-none"
                    />
                  )}
                </div>

                {/* Pricing Summary */}
                <div className="pt-2 border-t border-gray-100 text-xs space-y-1.5 text-gray-600">
                  <div className="flex justify-between">
                    <span>Base Fare ({bookingHours} hrs):</span>
                    <span>₹{((bookingModalItem.space.pricing.hourlyRatePaise * bookingHours) / 100).toFixed(0)}</span>
                  </div>
                  <div className="flex justify-between text-gray-400">
                    <span>Platform Service Fee (15% included):</span>
                    <span>₹{((bookingModalItem.space.pricing.hourlyRatePaise * bookingHours * 0.15) / 100).toFixed(0)}</span>
                  </div>
                  <div className="flex justify-between font-extrabold text-charcoal-900 text-sm pt-2 border-t border-gray-100">
                    <span>Total Amount Payable:</span>
                    <span className="text-emerald-700">
                      ₹{((bookingModalItem.space.pricing.hourlyRatePaise * bookingHours) / 100).toFixed(0)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCreateHold}
                  disabled={isHolding}
                  className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-sm transition-all shadow-md flex items-center justify-center space-x-2"
                >
                  {isHolding ? (
                    <span>Reserving atomic slot lock...</span>
                  ) : (
                    <span>Lock Slot & Proceed to Pay</span>
                  )}
                </button>
              </div>
            ) : (
              // Step 2: Payment checkout confirmation
              <div className="space-y-5">
                <div className="p-4 bg-emerald-50 text-emerald-900 rounded-2xl border border-emerald-200 text-xs space-y-1">
                  <div className="flex items-center space-x-1.5 font-extrabold text-sm text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Slot Held Atomically!</span>
                  </div>
                  <p>Hold expires in 10 minutes. Complete payment to generate your digital gate entry pass.</p>
                  <p className="font-mono text-[11px] pt-1">Booking Ref: {createdBooking.bookingCode}</p>
                </div>

                <div className="p-4 bg-gray-50 rounded-2xl text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Facility:</span>
                    <span className="font-bold">{bookingModalItem.facility.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Vehicle:</span>
                    <span className="font-bold">{createdBooking.vehicleSnapshot.registrationNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Amount Due:</span>
                    <span className="font-extrabold text-emerald-700 text-sm">
                      ₹{(createdBooking.pricing.totalAmountPaise / 100).toFixed(0)}
                    </span>
                  </div>
                </div>

                <div className="text-[11px] text-gray-400 flex items-center space-x-1.5">
                  <Shield className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Protected by Razorpay Checkout & 15-minute atomic slot reservation locks.</span>
                </div>

                <button
                  type="button"
                  onClick={handlePayAndConfirm}
                  disabled={paymentProcessing}
                  className="w-full py-3.5 bg-charcoal-900 hover:bg-black text-white font-extrabold rounded-xl text-sm transition-all shadow-lg flex items-center justify-center space-x-2"
                >
                  <CreditCard className="w-4 h-4 text-emerald-400" />
                  <span>{paymentProcessing ? 'Verifying payment...' : 'Pay ₹' + (createdBooking.pricing.totalAmountPaise / 100).toFixed(0) + ' & Generate Pass'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      {/* SUCCESS CONFIRMATION MODAL WITH CAR DOCKING ANIMATION */}
      {createdBooking && (
        <CarParkingSuccessModal
          isOpen={showSuccessModal}
          onClose={() => setShowSuccessModal(false)}
          bookingCode={createdBooking.bookingCode}
          facilityName={bookingModalItem?.facility?.name || 'Parking Facility'}
          vehicleNumber={createdBooking.vehicleSnapshot?.registrationNumber}
          amountRupees={createdBooking.pricing?.totalAmountPaise / 100}
          onViewPass={() => {
            setShowSuccessModal(false);
            navigate(`/bookings/${createdBooking._id}`);
          }}
        />
      )}
    </div>
  );
};
