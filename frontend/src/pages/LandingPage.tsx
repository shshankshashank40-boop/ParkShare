import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Search,
  MapPin,
  Calendar,
  Clock,
  Car,
  Shield,
  Sparkles,
  Zap,
  ArrowRight,
  CheckCircle,
  Building2,
  DollarSign,
  QrCode,
  Lock,
  ChevronDown,
  Star,
} from 'lucide-react';
import { EarningsCalculator } from '../components/common/EarningsCalculator.tsx';
import { LeafletMap } from '../components/common/LeafletMap.tsx';
import { api } from '../services/api.ts';
import { RankedSearchResult } from '../types/index.ts';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [destination, setDestination] = useState<string>('Koramangala');
  const [vehicleType, setVehicleType] = useState<string>('sedan');
  const [featuredListings, setFeaturedListings] = useState<RankedSearchResult[]>([]);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  useEffect(() => {
    // Fetch initial demo search results for the map preview
    api
      .get<{ results: RankedSearchResult[] }>('/parking/search?area=koramangala&maxDistanceKm=20')
      .then((data) => {
        if (data.results) {
          setFeaturedListings(data.results.slice(0, 6));
        }
      })
      .catch((err) => console.log('Preview data loading...', err));
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/search?area=${encodeURIComponent(destination)}&vehicleType=${vehicleType}`);
  };

  const quickAreas = ['Koramangala', 'Whitefield', 'Indiranagar', 'Electronic City', 'HSR Layout', 'Manyata Tech Park'];

  const faqs = [
    {
      q: 'How does ParkShare guarantee no double bookings?',
      a: 'ParkShare uses an atomic database reservation engine. Every physical slot is quantized into 15-minute UTC reservation blocks with a database-enforced unique compound index. When you reserve, all required blocks are locked atomically on the server before payment, mathematically eliminating double booking race conditions.',
    },
    {
      q: 'Can residential apartment owners list their spaces?',
      a: 'Yes! Residential owners can list during the hours they are away at work (e.g. 9:30 AM to 6:30 PM). Owners can set a mandatory buffer period (e.g. 30 or 45 minutes) so that visiting cars must leave well before the owner returns home. Listings require residential society / NOC verification.',
    },
    {
      q: 'How does corporate nighttime parking work?',
      a: 'Office buildings with 50-200 spaces often sit completely empty between 7 PM and 8 AM. Corporate managers can allocate designated zones for public nighttime booking, providing secure gated parking for nearby residents while monetizing idle commercial real estate.',
    },
    {
      q: 'How do drivers enter gated facilities?',
      a: 'Upon confirmed booking, drivers receive a tamper-proof digital QR entry pass. Gate security guards scan this pass using the ParkShare Guard app to verify vehicle registration and authorized parking time window in seconds.',
    },
    {
      q: 'What are the platform commission fees?',
      a: 'ParkShare charges a simple 15% platform commission on completed bookings to cover digital access technology, security verification, payment gateway integration and 24/7 customer support. Space owners keep 85% of gross earnings.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F9FAFB]">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden pt-8 pb-16 lg:pt-16 lg:pb-24 border-b border-gray-100 bg-gradient-to-b from-white via-emerald-50/20 to-[#F9FAFB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold tracking-wide uppercase">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>Smart Peer-to-Peer Parking Marketplace</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-charcoal-900 tracking-tight leading-[1.15]">
              Empty spaces. <br />
              <span className="text-emerald-600 underline decoration-emerald-300 decoration-wavy decoration-2">
                Endless possibilities.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-gray-600 max-w-2xl mx-auto font-normal leading-relaxed">
              Find guaranteed parking near your destination or earn passive income by sharing your unused residential driveway or corporate parking space.
            </p>
          </div>

          {/* Search Form Card */}
          <div className="mt-10 max-w-4xl mx-auto bg-white rounded-3xl p-4 sm:p-6 shadow-2xl shadow-emerald-950/10 border border-gray-100">
            <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Destination Area */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5 flex items-center space-x-1.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Destination / Area</span>
                </label>
                <select
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-charcoal-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {quickAreas.map((area) => (
                    <option key={area} value={area}>
                      {area}, Bengaluru
                    </option>
                  ))}
                </select>
              </div>

              {/* Vehicle Type */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5 flex items-center space-x-1.5">
                  <Car className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Vehicle Type</span>
                </label>
                <select
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-charcoal-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="sedan">Sedan / Hatchback</option>
                  <option value="suv">SUV / Compact SUV</option>
                  <option value="ev_car">Electric Car (EV)</option>
                  <option value="two_wheeler">Two Wheeler / Bike</option>
                </select>
              </div>

              {/* Typical Duration */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5 flex items-center space-x-1.5">
                  <Clock className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Duration</span>
                </label>
                <select className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-charcoal-900 focus:outline-none focus:ring-2 focus:ring-emerald-500">
                  <option>2 Hours (Standard)</option>
                  <option>4 Hours (Half Day)</option>
                  <option>8 Hours (Full Workday)</option>
                  <option>Monthly Commuter Pass</option>
                </select>
              </div>

              {/* Search Submit */}
              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm transition-all shadow-md shadow-emerald-600/30 flex items-center justify-center space-x-2"
                >
                  <Search className="w-4 h-4" />
                  <span>Find Parking</span>
                </button>
              </div>
            </form>

            {/* Quick Hub Badges */}
            <div className="mt-4 pt-3 border-t border-gray-100 flex flex-wrap items-center gap-2 text-xs text-gray-500">
              <span className="font-semibold text-charcoal-900">Popular Tech Hubs:</span>
              {quickAreas.map((hub) => (
                <button
                  key={hub}
                  type="button"
                  onClick={() => {
                    setDestination(hub);
                    navigate(`/search?area=${encodeURIComponent(hub)}`);
                  }}
                  className="px-2.5 py-1 rounded-full bg-gray-100 hover:bg-emerald-50 hover:text-emerald-700 text-gray-600 font-medium transition-colors"
                >
                  {hub}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. INTERACTIVE MAP PREVIEW SECTION */}
      <section className="py-12 bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">Real-Time Geospatial Discovery</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-charcoal-900 tracking-tight mt-1">
                Active Parking Hubs across Bengaluru
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                Explore verified peer-to-peer residential driveways, society slots, and corporate campuses.
              </p>
            </div>
            <Link
              to="/search"
              className="mt-4 md:mt-0 inline-flex items-center space-x-1.5 text-xs font-bold text-emerald-600 hover:text-emerald-700"
            >
              <span>Explore full interactive map</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="h-[420px] rounded-3xl overflow-hidden border border-gray-200 shadow-md">
            <LeafletMap
              items={featuredListings}
              center={[12.9352, 77.6245]}
              zoom={12}
              height="100%"
              onSelect={(item) => navigate(`/spaces/${item.space._id}`)}
            />
          </div>

          {/* Featured Parking Spaces Card Grid */}
          <div className="mt-12">
            <div className="flex items-center justify-between mb-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                  Live Marketplace
                </span>
                <h3 className="text-xl sm:text-2xl font-extrabold text-charcoal-900 mt-0.5">
                  Featured Verified Parking Spaces
                </h3>
              </div>
              <Link
                to="/search"
                className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center space-x-1"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {featuredListings.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {featuredListings.slice(0, 6).map((item) => {
                  const fac = item.facility;
                  const sp = item.space;
                  const priceRupees = Math.round((item.hourlyRatePaise || sp.pricing?.hourlyRatePaise || 4000) / 100);
                  const amenities = (fac.amenities || []).map((a) => a.toLowerCase());
                  const hasCCTV = amenities.some((a) => a.includes('cctv'));
                  const hasGuard = amenities.some((a) => a.includes('guard') || a.includes('security'));
                  return (
                    <div
                      key={sp._id}
                      onClick={() => navigate(`/spaces/${sp._id}`)}
                      className="group bg-white rounded-2xl border border-gray-100 hover:border-emerald-300 shadow-sm hover:shadow-lg transition-all p-5 cursor-pointer flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 capitalize">
                              {fac.type.replace('_', ' ')}
                            </span>
                            <h4 className="text-sm font-extrabold text-charcoal-900 mt-1.5 group-hover:text-emerald-700 transition-colors">
                              {fac.name}
                            </h4>
                          </div>
                          <div className="flex items-center space-x-1 px-2 py-0.5 rounded-lg bg-amber-50 text-amber-700 text-xs font-bold shrink-0">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            <span>{sp.averageRating ? sp.averageRating.toFixed(1) : '4.8'}</span>
                          </div>
                        </div>

                        <p className="text-xs text-gray-500 flex items-center space-x-1">
                          <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate">
                            {fac.address?.area}, {fac.address?.city || 'Bengaluru'}
                          </span>
                        </p>

                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {sp.isCovered && (
                            <span className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 text-[10px] font-semibold">
                              Covered
                            </span>
                          )}
                          {sp.hasEVCharging && (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-semibold inline-flex items-center space-x-0.5">
                              <Zap className="w-2.5 h-2.5" />
                              <span>EV Ready</span>
                            </span>
                          )}
                          {hasCCTV && (
                            <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[10px] font-semibold">
                              CCTV
                            </span>
                          )}
                          {hasGuard && (
                            <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 text-[10px] font-semibold">
                              24/7 Guard
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                        <div>
                          <span className="text-base font-extrabold text-charcoal-900">₹{priceRupees}</span>
                          <span className="text-[11px] text-gray-500"> / hour</span>
                        </div>
                        <span className="px-3.5 py-1.5 rounded-xl bg-emerald-600 group-hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center space-x-1 transition-colors">
                          <span>Reserve</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-gray-50 border border-dashed border-gray-200 rounded-2xl p-8 text-center space-y-3">
                <p className="text-sm font-bold text-charcoal-900">
                  No parking spaces listed in this database yet
                </p>
                <p className="text-xs text-gray-500 max-w-md mx-auto">
                  Create an account as a Space Owner or Corporate Manager to publish your first real parking facility and start accepting bookings.
                </p>
                <Link
                  to="/register"
                  className="inline-flex items-center space-x-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors"
                >
                  <span>List Your First Space</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. HOW IT WORKS */}
      <section className="py-16 bg-[#F9FAFB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">Frictionless Experience</span>
            <h2 className="text-3xl font-extrabold text-charcoal-900 tracking-tight mt-1">How ParkShare Works</h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-2">
              Designed specifically for urban India to solve the chaos of roadside parking and underutilized private spaces.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
            {/* For Drivers */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-6">
              <div className="flex items-center space-x-3 pb-4 border-b border-gray-100">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Car className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-charcoal-900">For Drivers</h3>
                  <p className="text-xs text-gray-500">Guaranteed parking before you even leave home</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                    1
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-charcoal-900">Search & Compare</h4>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Input your destination in Bengaluru. View prices, distance, security ratings, and EV charging filters.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                    2
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-charcoal-900">Reserve & Pay Cashless</h4>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Lock your spot with atomic concurrency protection. Pay securely via UPI, Cards, or Netbanking.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                    3
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-charcoal-900">Scan QR Pass & Park</h4>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Present your digital parking pass at the security gate for instant check-in. Zero circling for parking.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* For Space Owners */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-6">
              <div className="flex items-center space-x-3 pb-4 border-b border-gray-100">
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                  <DollarSign className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-charcoal-900">For Space Owners</h3>
                  <p className="text-xs text-gray-500">Monetize unused driveway hours with 100% control</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                    1
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-charcoal-900">List Your Idle Hours</h4>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Set when you leave for work (e.g. 9:30 AM to 6:30 PM). Configure automatic buffer time before you return.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                    2
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-charcoal-900">Accept Verified Drivers</h4>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Drivers must verify their vehicle registration numbers. Know exactly who is parked in your driveway.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                    3
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-charcoal-900">Automated UPI Payouts</h4>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Receive 85% net earnings ledger credit per completed booking. Withdraw effortlessly directly to your bank account.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. EARNINGS CALCULATOR */}
      <section className="py-16 bg-white border-y border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">Passive Income Calculator</span>
            <h2 className="text-3xl font-extrabold text-charcoal-900 tracking-tight mt-1">
              How Much Can You Earn with ParkShare?
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-2">
              Adjust the sliders below to estimate your potential monthly income from unused parking capacity.
            </p>
          </div>

          <EarningsCalculator />
        </div>
      </section>

      {/* 5. CORPORATE SOLUTIONS HIGHLIGHT */}
      <section className="py-16 bg-gradient-to-br from-charcoal-900 to-emerald-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold border border-emerald-500/30">
                <Building2 className="w-3.5 h-3.5" />
                <span>Enterprise & Commercial Campuses</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                Turn Nighttime Office Parking into Steady Revenue.
              </h2>
              <p className="text-sm text-gray-300 leading-relaxed">
                Corporate tech parks and commercial complexes have 100+ parking spaces that sit vacant from 7 PM to 8 AM. ParkShare gives facilities the software tools to safely open approved zones for local residents with full guard control.
              </p>

              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                  <h4 className="text-white font-bold text-sm">Zone Segmentation</h4>
                  <p className="text-xs text-gray-400 mt-1">Separate employee slots from public nighttime booking zones.</p>
                </div>
                <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                  <h4 className="text-white font-bold text-sm">Guard Gate App</h4>
                  <p className="text-xs text-gray-400 mt-1">Fast camera QR check-in & automated overstay detection.</p>
                </div>
              </div>

              <div className="pt-2">
                <Link
                  to="/register"
                  className="inline-flex items-center space-x-2 px-5 py-3 bg-emerald-500 hover:bg-emerald-400 text-charcoal-900 font-extrabold rounded-xl text-sm transition-all shadow-lg"
                >
                  <span>Explore Corporate Solutions</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur-md rounded-3xl p-6 sm:p-8 border border-white/10 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">Sample Architecture</span>
                <span className="text-xs bg-emerald-500/20 text-emerald-300 px-2.5 py-0.5 rounded-full font-semibold">
                  Enterprise Ready
                </span>
              </div>
              <h3 className="text-lg font-bold">Prestige Tech Park – Sector 4</h3>
              <p className="text-xs text-gray-300">Marathahalli-Sarjapur Outer Ring Road, Bengaluru</p>

              <div className="grid grid-cols-3 gap-3 pt-3">
                <div className="bg-black/30 rounded-xl p-3 text-center">
                  <span className="text-xl font-extrabold text-white">80</span>
                  <span className="block text-[10px] text-gray-400 mt-0.5 uppercase">Night Slots</span>
                </div>
                <div className="bg-black/30 rounded-xl p-3 text-center">
                  <span className="text-xl font-extrabold text-emerald-400">92%</span>
                  <span className="block text-[10px] text-gray-400 mt-0.5 uppercase">Avg Occupancy</span>
                </div>
                <div className="bg-black/30 rounded-xl p-3 text-center">
                  <span className="text-xl font-extrabold text-white">₹1.8L</span>
                  <span className="block text-[10px] text-gray-400 mt-0.5 uppercase">Monthly Net</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. TRUST & VERIFICATION */}
      <section className="py-16 bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">Enterprise Security</span>
            <h2 className="text-3xl font-extrabold text-charcoal-900 tracking-tight mt-1">
              Safety, Verification & Trust First
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-2">
              Every parking listing and vehicle is verified before reservations occur.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            <div className="p-6 rounded-2xl bg-gray-50 border border-gray-100 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Shield className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-charcoal-900">Property Permission Evidence</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Owners confirm residential society NOC or deed permission. Admin team verifies documents before listings become active.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-gray-50 border border-gray-100 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <QrCode className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-charcoal-900">Cryptographic QR Entry Passes</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Digital entry passes use opaque cryptographic tokens tied to registered vehicle number plates, preventing unauthorized reuse.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-gray-50 border border-gray-100 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Lock className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-charcoal-900">Cashless & Escrow-Safe</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Payments processed securely via Razorpay test-mode integration. Earnings stored in integer paise ledger with complete refund audit logs.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. FREQUENTLY ASKED QUESTIONS */}
      <section className="py-16 bg-[#F9FAFB]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">Got Questions?</span>
            <h2 className="text-3xl font-extrabold text-charcoal-900 tracking-tight mt-1">Frequently Asked Questions</h2>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm transition-all"
              >
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full flex items-center justify-between p-5 text-left text-xs sm:text-sm font-bold text-charcoal-900 hover:text-emerald-700"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-gray-400 transition-transform ${openFaq === idx ? 'rotate-180 text-emerald-600' : ''}`}
                  />
                </button>
                {openFaq === idx && (
                  <div className="px-5 pb-5 pt-1 text-xs text-gray-600 leading-relaxed border-t border-gray-50">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
