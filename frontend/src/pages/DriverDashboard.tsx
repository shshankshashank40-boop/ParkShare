import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Car,
  Calendar,
  MapPin,
  CreditCard,
  Heart,
  QrCode,
  ArrowRight,
  Clock,
  Search,
  Star,
  Zap,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { EmptySlotIllustration } from '../components/common/EmptySlotIllustration.tsx';
import { OnboardingChecklist } from '../components/common/OnboardingChecklist.tsx';

export const DriverDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'payments' | 'favorites'>('overview');
  const [loading, setLoading] = useState(true);

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const res = await api.get<any>('/driver/dashboard');
      setData(res);
    } catch (err) {
      console.error('Failed to load driver dashboard', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const favoriteIds = new Set<string>(
    (data?.favoriteSpaces || []).map((s: any) => s._id || s)
  );

  const toggleFavorite = async (spaceId: string) => {
    try {
      if (favoriteIds.has(spaceId)) {
        await api.delete(`/driver/favorites/${spaceId}`);
      } else {
        await api.post(`/driver/favorites/${spaceId}`);
      }
      fetchDashboard();
    } catch (err: any) {
      alert(err.message || 'Could not update favorite');
    }
  };

  if (loading && !data) {
    return (
      <div className="p-12 text-center text-xs text-gray-500">
        Loading driver dashboard...
      </div>
    );
  }

  const metrics = data?.metrics || {};
  const upcomingBookings = data?.upcomingBookings || [];
  const activeSessions = data?.activeSessions || [];
  const payments = data?.payments || [];
  const favoriteSpaces = data?.favoriteSpaces || [];
  const nearbyParking = data?.nearbyParking || [];

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <OnboardingChecklist roleContext="driver" />

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-gray-200 gap-4">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-600">
              Driver Mobility Hub
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-charcoal-900 tracking-tight mt-0.5">
              Welcome back, {user?.name?.split(' ')[0]}
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              Manage upcoming reservations, active parking sessions, digital QR passes, and expenditure.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/vehicles"
              className="px-4 py-2.5 bg-white border border-gray-200 hover:bg-gray-50 text-charcoal-900 font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-colors"
            >
              <Car className="w-4 h-4 text-emerald-600" />
              <span>My Vehicles ({metrics.vehiclesCount || 0})</span>
            </Link>
            <Link
              to="/search"
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-md shadow-emerald-600/20 flex items-center space-x-1.5 transition-colors"
            >
              <Search className="w-4 h-4" />
              <span>Find Nearby Parking</span>
            </Link>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
              Active Sessions
            </span>
            <div className="text-2xl font-extrabold text-emerald-600">
              {metrics.activeSessionsCount || 0}
            </div>
            <p className="text-[11px] text-gray-400">Currently checked-in at gate</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
              Upcoming Bookings
            </span>
            <div className="text-2xl font-extrabold text-charcoal-900">
              {metrics.upcomingCount || 0}
            </div>
            <p className="text-[11px] text-gray-400">Confirmed QR passes ready</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
              Total Parking Expenditure
            </span>
            <div className="text-2xl font-extrabold text-charcoal-900">
              ₹{(metrics.totalExpenditureRupees || 0).toLocaleString('en-IN')}
            </div>
            <p className="text-[11px] text-gray-400">
              Across {metrics.paidBookingsCount || 0} bookings ({metrics.totalParkedHours || 0} hrs)
            </p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
              Saved Favorites
            </span>
            <div className="text-2xl font-extrabold text-rose-600">
              {metrics.favoritesCount || 0}
            </div>
            <p className="text-[11px] text-gray-400">Quick-book verified bays</p>
          </div>
        </div>

        {/* Sub-navigation tabs */}
        <div className="flex bg-white p-1 rounded-2xl border border-gray-200 shadow-xs text-xs font-bold w-fit">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 rounded-xl transition-all ${
              activeTab === 'overview' ? 'bg-charcoal-900 text-white' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            Sessions &amp; Nearby
          </button>
          <button
            onClick={() => setActiveTab('payments')}
            className={`px-4 py-2 rounded-xl transition-all ${
              activeTab === 'payments' ? 'bg-charcoal-900 text-white' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            Payment History ({payments.length})
          </button>
          <button
            onClick={() => setActiveTab('favorites')}
            className={`px-4 py-2 rounded-xl transition-all ${
              activeTab === 'favorites' ? 'bg-charcoal-900 text-white' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            Favorite Spaces ({favoriteSpaces.length})
          </button>
        </div>

        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* Active & Upcoming Reservations */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Active Sessions */}
              <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                  <div className="flex items-center space-x-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <h2 className="text-base font-extrabold text-charcoal-900">Active Parking Sessions</h2>
                  </div>
                  <Link to="/bookings" className="text-xs font-bold text-emerald-600 hover:underline">
                    All passes
                  </Link>
                </div>

                {activeSessions.length === 0 ? (
                  <p className="text-xs text-gray-400 py-6 text-center">
                    No vehicle currently checked in at a facility.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {activeSessions.map((b: any) => (
                      <div
                        key={b._id}
                        className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200 flex items-center justify-between gap-3"
                      >
                        <div>
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                            Checked In
                          </span>
                          <h4 className="text-sm font-bold text-charcoal-900 mt-1">
                            {b.facilityId?.name}
                          </h4>
                          <p className="text-xs text-gray-500">
                            Slot {b.parkingSpaceId?.spaceNumber} • Ends{' '}
                            {new Date(b.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                        <Link
                          to={`/bookings/${b._id}`}
                          className="px-3.5 py-2 bg-charcoal-900 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shrink-0"
                        >
                          <QrCode className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Pass</span>
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Upcoming Bookings */}
              <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                  <div className="flex items-center space-x-2">
                    <Calendar className="w-4 h-4 text-emerald-600" />
                    <h2 className="text-base font-extrabold text-charcoal-900">Upcoming Reservations</h2>
                  </div>
                  <Link to="/bookings" className="text-xs font-bold text-emerald-600 hover:underline">
                    Booking history
                  </Link>
                </div>

                {upcomingBookings.length === 0 ? (
                  <EmptySlotIllustration
                    title="No Upcoming Reservations"
                    description="Book a verified space in advance and walk straight past parking queues."
                    actionText="Search Parking"
                    onAction={() => navigate('/search')}
                  />
                ) : (
                  <div className="space-y-3">
                    {upcomingBookings.slice(0, 4).map((b: any) => (
                      <div
                        key={b._id}
                        className="p-4 rounded-2xl bg-gray-50 border border-gray-100 flex items-center justify-between gap-3"
                      >
                        <div>
                          <span className="font-mono text-[10px] font-bold text-emerald-700">
                            {b.bookingCode}
                          </span>
                          <h4 className="text-sm font-bold text-charcoal-900">{b.facilityId?.name}</h4>
                          <p className="text-xs text-gray-500 flex items-center space-x-1 mt-0.5">
                            <Clock className="w-3 h-3" />
                            <span>
                              {new Date(b.startTime).toLocaleDateString([], { month: 'short', day: 'numeric' })}{' '}
                              {new Date(b.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </p>
                        </div>
                        <Link
                          to={`/bookings/${b._id}`}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shrink-0"
                        >
                          QR Pass
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Nearby Available Parking Spaces */}
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <div>
                  <h2 className="text-base font-extrabold text-charcoal-900">
                    Nearby Verified Parking Spaces
                  </h2>
                  <p className="text-xs text-gray-500">Ready for instant reservation</p>
                </div>
                <Link
                  to="/search"
                  className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center space-x-1"
                >
                  <span>Open Interactive Map</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {nearbyParking.length === 0 ? (
                <p className="text-xs text-gray-400 py-6 text-center">
                  No approved parking facilities listed nearby yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {nearbyParking.map(({ facility, primarySpace }: any) => {
                    const isFav = favoriteIds.has(primarySpace._id);
                    return (
                      <div
                        key={facility._id}
                        className="p-4 rounded-2xl border border-gray-100 hover:border-emerald-300 bg-gray-50/50 flex flex-col justify-between space-y-3 transition-all"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-sm font-extrabold text-charcoal-900">
                              {facility.name}
                            </h4>
                            <button
                              type="button"
                              onClick={() => toggleFavorite(primarySpace._id)}
                              aria-label="Toggle favorite"
                              className="p-1.5 rounded-full bg-white border border-gray-200 hover:border-rose-300 transition-colors"
                            >
                              <Heart
                                className={`w-3.5 h-3.5 ${
                                  isFav ? 'fill-rose-500 text-rose-500' : 'text-gray-400'
                                }`}
                              />
                            </button>
                          </div>
                          <p className="text-xs text-gray-500 flex items-center space-x-1">
                            <MapPin className="w-3 h-3 text-emerald-600 shrink-0" />
                            <span>
                              {facility.address?.area}, {facility.address?.city}
                            </span>
                          </p>
                          <div className="flex items-center space-x-2 pt-1">
                            {primarySpace.hasEVCharging && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 inline-flex items-center space-x-0.5">
                                <Zap className="w-2.5 h-2.5" />
                                <span>EV</span>
                              </span>
                            )}
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-700 inline-flex items-center space-x-0.5">
                              <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                              <span>{primarySpace.averageRating ? primarySpace.averageRating.toFixed(1) : '4.8'}</span>
                            </span>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-gray-200/70 flex items-center justify-between">
                          <span className="text-sm font-extrabold text-charcoal-900">
                            ₹{Math.round((primarySpace.pricing?.hourlyRatePaise || 4000) / 100)}
                            <span className="text-[11px] font-normal text-gray-500">/hr</span>
                          </span>
                          <Link
                            to={`/spaces/${primarySpace._id}`}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors"
                          >
                            Book Now
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'payments' && (
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                <h2 className="text-base font-extrabold text-charcoal-900">Payment History</h2>
              </div>
              <span className="text-xs font-bold text-gray-500">
                Total Spent: ₹{(metrics.totalExpenditureRupees || 0).toLocaleString('en-IN')}
              </span>
            </div>

            {payments.length === 0 ? (
              <div className="p-12 text-center text-xs text-gray-400">
                No payment transactions recorded yet.
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {payments.map((p: any) => (
                  <div key={p._id} className="p-4 px-6 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-mono font-bold text-charcoal-900">
                        {p.bookingId?.bookingCode || p.razorpayOrderId || p._id}
                      </span>
                      <p className="text-[11px] text-gray-500 mt-0.5 capitalize">
                        Method: {p.method?.replace('_', ' ') || 'Online'} •{' '}
                        {new Date(p.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="font-extrabold text-charcoal-900 text-sm block">
                        ₹{Math.round((p.amountPaise || 0) / 100)}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          p.status === 'captured'
                            ? 'bg-emerald-50 text-emerald-700'
                            : p.status === 'refunded'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {p.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'favorites' && (
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-4">
            <h2 className="text-base font-extrabold text-charcoal-900">Favorite Parking Spaces</h2>
            {favoriteSpaces.length === 0 ? (
              <p className="text-xs text-gray-400 py-8 text-center">
                Tap the heart icon on any parking spot to save it here for fast repeat bookings.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {favoriteSpaces.map((sp: any) => (
                  <div
                    key={sp._id}
                    className="p-4 rounded-2xl border border-gray-100 bg-gray-50 flex flex-col justify-between space-y-3"
                  >
                    <div>
                      <div className="flex items-start justify-between">
                        <h4 className="text-sm font-bold text-charcoal-900">
                          {sp.facilityId?.name || 'Parking Space'}
                        </h4>
                        <button
                          onClick={() => toggleFavorite(sp._id)}
                          className="text-rose-500 hover:text-rose-700"
                          aria-label="Remove favorite"
                        >
                          <Heart className="w-4 h-4 fill-rose-500" />
                        </button>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Slot {sp.spaceNumber} • {sp.facilityId?.address?.area}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                      <span className="font-extrabold text-sm text-charcoal-900">
                        ₹{Math.round((sp.pricing?.hourlyRatePaise || 4000) / 100)}/hr
                      </span>
                      <Link
                        to={`/spaces/${sp._id}`}
                        className="px-3 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-bold"
                      >
                        Reserve
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
