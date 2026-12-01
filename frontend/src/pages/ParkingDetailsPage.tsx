import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  MapPin,
  Star,
  Shield,
  Zap,
  Calendar,
  Clock,
  Car,
  CheckCircle2,
  Lock,
  ArrowLeft,
  Share2,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { ParkingSpace, ParkingFacility } from '../types/index.ts';

export const ParkingDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, vehicles } = useAuth();

  const [space, setSpace] = useState<ParkingSpace | null>(null);
  const [facility, setFacility] = useState<ParkingFacility | null>(null);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [durationHours, setDurationHours] = useState<number>(2);
  const [vehicleId, setVehicleId] = useState<string>('');
  const [customRegNumber, setCustomRegNumber] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isBooking, setIsBooking] = useState<boolean>(false);
  const [bookingError, setBookingError] = useState<string>('');

  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    api
      .get<any>(`/parking/spaces/${id}`)
      .then((data) => {
        setSpace(data.space);
        setFacility(data.facility);
        setSchedules(data.schedules || []);
        setReviews(data.reviews || []);
      })
      .catch((err) => console.error(err))
      .finally(() => setIsLoading(false));
  }, [id]);

  useEffect(() => {
    if (vehicles.length > 0 && !vehicleId) {
      const def = vehicles.find((v) => v.isDefault) || vehicles[0];
      setVehicleId(def._id);
    }
  }, [vehicles]);

  const handleBookNow = async () => {
    if (!user) {
      navigate(`/login?redirect=/spaces/${id}`);
      return;
    }
    if (!space) return;

    setBookingError('');
    setIsBooking(true);

    try {
      const start = new Date();
      const end = new Date(start.getTime() + durationHours * 60 * 60 * 1000);

      const payload: any = {
        parkingSpaceId: space._id,
        startTime: start.toISOString(),
        endTime: end.toISOString(),
      };

      if (vehicleId) {
        payload.vehicleId = vehicleId;
      } else {
        if (!customRegNumber) {
          setBookingError('Please select or enter vehicle registration number (e.g. KA01AB1234)');
          setIsBooking(false);
          return;
        }
        payload.customVehicle = {
          registrationNumber: customRegNumber.toUpperCase().replace(/\s/g, ''),
          brand: 'Standard',
          model: 'Passenger Car',
          vehicleType: 'sedan',
        };
      }

      // Create hold atomically
      const res: any = await api.post('/bookings/hold', payload);

      // Trigger instant test payment & pass generation
      const orderRes: any = await api.post(`/bookings/${res.booking._id}/pay`);
      await api.post(`/bookings/${res.booking._id}/verify-payment`, {
        orderId: orderRes.orderId,
        paymentId: `PAY_DEMO_${Date.now()}`,
        signature: 'DEMO_SIGNATURE_OK',
        method: 'demo_payment',
      });

      navigate(`/bookings/${res.booking._id}`);
    } catch (err: any) {
      setBookingError(err.message || 'Failed to complete reservation. Slot may be locked.');
    } finally {
      setIsBooking(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F9FAFB] flex items-center justify-center p-8 text-xs text-gray-400">
        Loading parking spot details...
      </div>
    );
  }

  if (!space || !facility) {
    return (
      <div className="min-h-screen bg-[#F9FAFB] flex flex-col items-center justify-center p-8 space-y-4">
        <h2 className="text-base font-extrabold text-charcoal-900">Parking space not found</h2>
        <Link to="/search" className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold">
          Back to Search
        </Link>
      </div>
    );
  }

  const hourlyRupees = (space.pricing.hourlyRatePaise / 100).toFixed(0);
  const dailyRupees = (space.pricing.dailyRatePaise / 100).toFixed(0);
  const totalRupees = ((space.pricing.hourlyRatePaise * durationHours) / 100).toFixed(0);

  return (
    <div className="min-h-screen bg-[#F9FAFB] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <Link
          to="/search"
          className="inline-flex items-center space-x-1.5 text-xs font-bold text-gray-500 hover:text-charcoal-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Parking Search</span>
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Details Left Col */}
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 px-2.5 py-0.5 rounded-full">
                  {facility.type.replace('_', ' ')}
                </span>
                {space.isCovered && (
                  <span className="text-[10px] font-semibold bg-gray-100 text-gray-700 px-2.5 py-0.5 rounded-full">
                    Covered Parking
                  </span>
                )}
                {space.hasEVCharging && (
                  <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full flex items-center space-x-1">
                    <Zap className="w-3 h-3" />
                    <span>EV Fast Charger</span>
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-charcoal-900 tracking-tight">
                {facility.name} – {space.spaceNumber}
              </h1>

              <p className="text-xs text-gray-500 flex items-center space-x-1.5">
                <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  {facility.address.street}, {facility.address.area}, {facility.address.city} - {facility.address.postalCode}
                </span>
              </p>

              <div className="flex items-center space-x-6 pt-3 border-t border-gray-100 text-xs">
                <div className="flex items-center space-x-1 font-bold text-charcoal-900">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                  <span>{space.averageRating || 4.8}</span>
                  <span className="text-gray-400 font-normal">({reviews.length} reviews)</span>
                </div>
                <div className="text-gray-500">
                  Zone: <span className="font-bold text-charcoal-900">{space.zone}</span>
                </div>
                <div className="text-gray-500">
                  Return Buffer: <span className="font-bold text-charcoal-900">{space.bufferMinutes} mins</span>
                </div>
              </div>
            </div>

            {/* Access & Verification Info */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-4">
              <h3 className="font-extrabold text-charcoal-900 text-base">Facility Access & Security Instructions</h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                {facility.instructions || 'Show your ParkShare digital QR pass at the security gate for entry.'}
              </p>

              <div className="pt-2 grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-3 bg-gray-50 rounded-2xl flex items-center space-x-2.5">
                  <Shield className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-xs font-bold text-charcoal-900">Society NOC Verified</span>
                </div>
                <div className="p-3 bg-gray-50 rounded-2xl flex items-center space-x-2.5">
                  <Clock className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-xs font-bold text-charcoal-900">24/7 Gated Access</span>
                </div>
                <div className="p-3 bg-gray-50 rounded-2xl flex items-center space-x-2.5">
                  <Lock className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-xs font-bold text-charcoal-900">CCTV Monitored</span>
                </div>
              </div>
            </div>

            {/* Reviews Section */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-4">
              <h3 className="font-extrabold text-charcoal-900 text-base">Driver Reviews & Ratings</h3>
              {reviews.length === 0 ? (
                <p className="text-xs text-gray-400 py-3">No reviews yet for this spot. Be the first to book!</p>
              ) : (
                <div className="space-y-3 divide-y divide-gray-50">
                  {reviews.map((r) => (
                    <div key={r._id} className="pt-3 first:pt-0 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-charcoal-900">{r.driverId?.name || 'Verified Driver'}</span>
                        <div className="flex items-center text-amber-500 text-xs">
                          <Star className="w-3.5 h-3.5 fill-amber-500 mr-1" />
                          <span>{r.rating}.0</span>
                        </div>
                      </div>
                      <p className="text-xs text-gray-600">{r.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Booking Card Right Col */}
          <div className="lg:col-span-4 sticky top-24">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-xl space-y-6">
              <div className="flex justify-between items-baseline pb-4 border-b border-gray-100">
                <div>
                  <span className="text-2xl font-extrabold text-charcoal-900">₹{hourlyRupees}</span>
                  <span className="text-xs text-gray-400 ml-1">/ hour</span>
                </div>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                  Daily: ₹{dailyRupees}
                </span>
              </div>

              {bookingError && (
                <div className="p-3 bg-red-50 text-red-700 rounded-xl text-xs font-medium">
                  {bookingError}
                </div>
              )}

              <div className="space-y-4 text-xs font-semibold">
                <div>
                  <label className="block text-gray-700 uppercase tracking-wider text-[10px] mb-1.5">
                    Select Hours
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {[1, 2, 4, 8].map((hrs) => (
                      <button
                        key={hrs}
                        type="button"
                        onClick={() => setDurationHours(hrs)}
                        className={`py-2 rounded-xl border text-xs font-bold transition-all ${
                          durationHours === hrs
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-gray-700 border-gray-200'
                        }`}
                      >
                        {hrs} {hrs === 1 ? 'Hr' : 'Hrs'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-gray-700 uppercase tracking-wider text-[10px] mb-1.5">
                    Vehicle Number
                  </label>
                  {vehicles.length > 0 ? (
                    <select
                      value={vehicleId}
                      onChange={(e) => setVehicleId(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-bold"
                    >
                      {vehicles.map((v) => (
                        <option key={v._id} value={v._id}>
                          {v.registrationNumber} ({v.brand})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      placeholder="e.g. KA01AB1234"
                      value={customRegNumber}
                      onChange={(e) => setCustomRegNumber(e.target.value.toUpperCase())}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-mono uppercase"
                    />
                  )}
                </div>

                <div className="pt-3 border-t border-gray-100 space-y-1.5 text-gray-600 text-xs">
                  <div className="flex justify-between">
                    <span>Base Parking Fare:</span>
                    <span>₹{totalRupees}</span>
                  </div>
                  <div className="flex justify-between text-gray-400">
                    <span>Platform Service Fee:</span>
                    <span>Included</span>
                  </div>
                  <div className="flex justify-between font-extrabold text-charcoal-900 text-sm pt-2 border-t border-gray-100">
                    <span>Total Amount:</span>
                    <span className="text-emerald-700">₹{totalRupees}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleBookNow}
                disabled={isBooking}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs sm:text-sm transition-all shadow-md shadow-emerald-600/30 flex items-center justify-center space-x-2"
              >
                <span>{isBooking ? 'Securing slot hold...' : 'Reserve & Pay ₹' + totalRupees}</span>
              </button>

              <p className="text-[10px] text-gray-400 text-center">
                Free cancellation before booking window starts.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
