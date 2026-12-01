import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  QrCode,
  Calendar,
  Clock,
  MapPin,
  Car,
  Download,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Star,
  Receipt,
  ArrowRight,
  Flag,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { Booking } from '../types/index.ts';
import { EmptySlotIllustration } from '../components/common/EmptySlotIllustration.tsx';

export const MyBookingsPage: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [activeBooking, setActiveBooking] = useState<Booking | null>(null);
  const [receiptData, setReceiptData] = useState<any | null>(null);
  const [reviewModalBooking, setReviewModalBooking] = useState<Booking | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState<string>('Very clean and secure parking space. Smooth QR check-in!');
  const [disputes, setDisputes] = useState<any[]>([]);
  const [disputeModalBooking, setDisputeModalBooking] = useState<Booking | null>(null);
  const [disputeReason, setDisputeReason] = useState<string>('space_occupied');
  const [disputeDesc, setDisputeDesc] = useState<string>('');
  const [disputeSubmitting, setDisputeSubmitting] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [msg, setMsg] = useState<string>('');

  const fetchBookings = async () => {
    setIsLoading(true);
    try {
      const [bookingsRes, disputesRes]: any[] = await Promise.all([
        api.get('/bookings/my'),
        api.get('/bookings/disputes/my').catch(() => ({ disputes: [] })),
      ]);
      const data = bookingsRes;
      setDisputes(disputesRes?.disputes || []);
      setBookings(data.bookings || []);
      if (id) {
        const found = data.bookings.find((b: Booking) => b._id === id);
        if (found) setActiveBooking(found);
      } else if (data.bookings?.length > 0 && !activeBooking) {
        setActiveBooking(data.bookings[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [id]);

  const handleCancel = async (bookingId: string) => {
    if (!confirm('Are you sure you want to cancel this booking? Full refund will be processed.')) return;
    try {
      await api.post(`/bookings/${bookingId}/cancel`, { reason: 'Cancelled by driver' });
      setMsg('Booking cancelled successfully.');
      fetchBookings();
    } catch (err: any) {
      alert(err.message || 'Failed to cancel');
    }
  };

  const handleFetchReceipt = async (bookingId: string) => {
    try {
      const data: any = await api.get(`/bookings/${bookingId}/receipt`);
      setReceiptData(data.receipt);
    } catch (err: any) {
      alert('Failed to load receipt');
    }
  };

  const handleSubmitReview = async () => {
    if (!reviewModalBooking) return;
    try {
      await api.post('/reviews', {
        bookingId: reviewModalBooking._id,
        rating: reviewRating,
        comment: reviewComment,
      });
      alert('Thank you! Review submitted successfully.');
      setReviewModalBooking(null);
      fetchBookings();
    } catch (err: any) {
      alert(err.message || 'Failed to submit review');
    }
  };

  const handleSubmitDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disputeModalBooking) return;
    setDisputeSubmitting(true);
    try {
      await api.post(`/bookings/${disputeModalBooking._id}/dispute`, {
        reason: disputeReason,
        description: disputeDesc,
      });
      setMsg(`Dispute filed for booking ${disputeModalBooking.bookingCode}. Our arbitration team has been notified.`);
      setDisputeModalBooking(null);
      setDisputeDesc('');
      fetchBookings();
    } catch (err: any) {
      alert(err.message || 'Failed to submit dispute');
    } finally {
      setDisputeSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-gray-200 gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-charcoal-900 tracking-tight">
              My Parking Passes & Bookings
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              Access digital QR entry passes, view parking time windows, receipts, and history.
            </p>
          </div>
          <Link
            to="/search"
            className="inline-flex items-center space-x-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors self-start"
          >
            <span>Book Another Space</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {msg && (
          <div className="mt-4 p-3 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-semibold border border-emerald-200">
            {msg}
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* List of Bookings */}
          <div className="lg:col-span-5 space-y-3">
            {isLoading ? (
              <div className="p-12 text-center text-xs text-gray-400">Loading your passes...</div>
            ) : bookings.length === 0 ? (
              <EmptySlotIllustration
                title="No Active Parking Passes"
                description="You haven't reserved any parking spots yet. Book verified driveways across Bengaluru."
                actionText="Find & Book Parking"
                onAction={() => (window.location.href = '/search')}
              />
            ) : (
              bookings.map((b) => {
                const isSelected = activeBooking?._id === b._id;
                const statusColors: Record<string, string> = {
                  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                  checked_in: 'bg-blue-50 text-blue-700 border-blue-200',
                  completed: 'bg-gray-100 text-gray-600 border-gray-200',
                  cancelled: 'bg-red-50 text-red-600 border-red-200',
                  expired: 'bg-amber-50 text-amber-700 border-amber-200',
                };

                return (
                  <div
                    key={b._id}
                    onClick={() => setActiveBooking(b)}
                    className={`bg-white rounded-2xl p-4 border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-emerald-600 shadow-md ring-1 ring-emerald-600'
                        : 'border-gray-100 shadow-xs hover:border-gray-200'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${statusColors[b.status] || 'bg-gray-100'}`}>
                        {b.status.replace('_', ' ')}
                      </span>
                      <span className="text-xs font-mono font-semibold text-gray-400">
                        {b.bookingCode}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-charcoal-900">
                      {(b.facilityId as any)?.name || 'Parking Facility'}
                    </h4>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Vehicle: <span className="font-semibold text-charcoal-900">{b.vehicleSnapshot?.registrationNumber}</span>
                    </p>

                    <div className="mt-3 pt-2 border-t border-gray-50 flex items-center justify-between text-xs text-gray-500">
                      <span>{new Date(b.startTime).toLocaleDateString([], { month: 'short', day: 'numeric' })}, {new Date(b.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      <span className="font-extrabold text-charcoal-900">₹{(b.pricing.totalAmountPaise / 100).toFixed(0)}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Pass Card Preview */}
          <div className="lg:col-span-7">
            {activeBooking ? (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-xl space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-gray-100 gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">Digital Access Pass</span>
                    <h3 className="text-xl font-extrabold text-charcoal-900">
                      {(activeBooking.facilityId as any)?.name || 'Parking Facility'}
                    </h3>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-mono font-bold text-gray-500 block">
                      {activeBooking.bookingCode}
                    </span>
                    <span className="text-[10px] text-gray-400">P2P Validated</span>
                  </div>
                </div>

                {/* QR Code Pass Display */}
                <div className="flex flex-col items-center justify-center p-6 bg-emerald-50/40 rounded-3xl border border-emerald-100 text-center">
                  <div className="w-48 h-48 bg-white p-3 rounded-2xl shadow-md border border-gray-200 flex items-center justify-center">
                    {/* Simulated / generated QR Display */}
                    <div className="w-full h-full bg-emerald-950 flex flex-col items-center justify-center text-white rounded-xl p-2 relative overflow-hidden">
                      <QrCode className="w-24 h-24 text-emerald-400" />
                      <span className="font-mono text-[9px] text-emerald-200 mt-2 tracking-widest uppercase">
                        {activeBooking.bookingCode}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs font-bold text-charcoal-900 mt-4">
                    Present this pass at facility gate for entry check-in
                  </p>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    Authorized vehicle: <span className="font-mono font-bold text-charcoal-900">{activeBooking.vehicleSnapshot.registrationNumber}</span>
                  </p>
                </div>

                {/* Details Breakdown */}
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div className="p-3 bg-gray-50 rounded-xl">
                    <span className="text-gray-400 block text-[10px] uppercase font-bold">Assigned Slot</span>
                    <span className="font-extrabold text-charcoal-900 text-sm">
                      {(activeBooking.parkingSpaceId as any)?.spaceNumber || 'Slot 1'} ({(activeBooking.parkingSpaceId as any)?.zone || 'Ground'})
                    </span>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-xl">
                    <span className="text-gray-400 block text-[10px] uppercase font-bold">Status</span>
                    <span className="font-extrabold text-emerald-700 capitalize text-sm">
                      {activeBooking.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-xl">
                    <span className="text-gray-400 block text-[10px] uppercase font-bold">Valid From</span>
                    <span className="font-bold text-charcoal-900">
                      {new Date(activeBooking.startTime).toLocaleString()}
                    </span>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-xl">
                    <span className="text-gray-400 block text-[10px] uppercase font-bold">Valid Until</span>
                    <span className="font-bold text-charcoal-900">
                      {new Date(activeBooking.endTime).toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleFetchReceipt(activeBooking._id)}
                      className="px-3.5 py-2 bg-gray-100 hover:bg-gray-200 text-charcoal-900 rounded-xl text-xs font-bold flex items-center space-x-1.5"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      <span>Receipt</span>
                    </button>
                    {['checked_in', 'completed'].includes(activeBooking.status) && (
                      <button
                        onClick={() => setReviewModalBooking(activeBooking)}
                        className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-bold flex items-center space-x-1.5"
                      >
                        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        <span>Leave Review</span>
                      </button>
                    )}
                    {['confirmed', 'checked_in', 'completed', 'cancelled'].includes(activeBooking.status) && (
                      <button
                        onClick={() => setDisputeModalBooking(activeBooking)}
                        className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold flex items-center space-x-1.5"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        <span>Report Issue</span>
                      </button>
                    )}
                  </div>

                  {activeBooking.status === 'confirmed' && (
                    <button
                      onClick={() => handleCancel(activeBooking._id)}
                      className="px-3.5 py-2 bg-red-50 hover:bg-red-100 text-red-700 rounded-xl text-xs font-bold transition-colors"
                    >
                      Cancel Booking
                    </button>
                  )}
                </div>

                {/* Active / Past Disputes for this booking */}
                {disputes.filter((d) => (d.bookingId?._id || d.bookingId) === activeBooking._id).length > 0 && (
                  <div className="pt-4 border-t border-gray-100 space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 block">
                      Booking Disputes
                    </span>
                    {disputes
                      .filter((d) => (d.bookingId?._id || d.bookingId) === activeBooking._id)
                      .map((d) => (
                        <div key={d._id} className="p-3 bg-rose-50/60 border border-rose-100 rounded-xl text-xs space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-charcoal-900 capitalize">
                              {d.reason.replace('_', ' ')}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-white border border-rose-200 text-rose-700">
                              {d.status}
                            </span>
                          </div>
                          <p className="text-gray-600">{d.description}</p>
                          {d.resolution && (
                            <p className="text-emerald-700 font-semibold pt-1">
                              Resolution: {d.resolution}
                            </p>
                          )}
                        </div>
                      ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-12 text-center text-xs text-gray-400 bg-white rounded-3xl border border-gray-100">
                Select a booking to view its digital pass.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* RECEIPT MODAL */}
      {receiptData && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100">
              <span className="font-mono text-xs font-bold text-gray-400">{receiptData.receiptNumber}</span>
              <button onClick={() => setReceiptData(null)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            <div className="text-center">
              <h3 className="font-extrabold text-charcoal-900 text-lg">ParkShare Tax Invoice</h3>
              <p className="text-xs text-gray-500">Peer-to-Peer Parking Mobility Pass</p>
            </div>
            <div className="text-xs space-y-2 pt-2 border-t border-gray-100">
              <div className="flex justify-between">
                <span className="text-gray-500">Driver:</span>
                <span className="font-bold">{receiptData.driver?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Vehicle:</span>
                <span className="font-mono font-bold">{receiptData.vehicle?.registrationNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Facility:</span>
                <span className="font-bold">{receiptData.facility?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Duration:</span>
                <span>{receiptData.timing?.totalHours} Hours</span>
              </div>
              <div className="flex justify-between text-sm font-extrabold pt-2 border-t border-gray-100">
                <span>Amount Paid:</span>
                <span className="text-emerald-700">₹{receiptData.billing?.totalRupees}</span>
              </div>
            </div>
            <button
              onClick={() => window.print()}
              className="w-full py-2.5 bg-charcoal-900 text-white rounded-xl text-xs font-bold mt-4"
            >
              Print Receipt
            </button>
          </div>
        </div>
      )}

      {/* REVIEW MODAL */}
      {reviewModalBooking && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100">
              <h3 className="font-extrabold text-charcoal-900 text-base">Rate Your Experience</h3>
              <button onClick={() => setReviewModalBooking(null)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                Star Rating
              </label>
              <div className="flex space-x-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className="p-1 hover:scale-110 transition-transform"
                  >
                    <Star
                      className={`w-7 h-7 ${
                        star <= reviewRating
                          ? 'text-amber-500 fill-amber-500'
                          : 'text-gray-200'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                Feedback Comment
              </label>
              <textarea
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-xs focus:outline-none"
              />
            </div>

            <button
              onClick={handleSubmitReview}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors"
            >
              Submit Review
            </button>
          </div>
        </div>
      )}

      {/* DISPUTE MODAL */}
      {disputeModalBooking && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitDispute}
            className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-4"
          >
            <div className="flex justify-between items-center pb-3 border-b border-gray-100">
              <div className="flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-rose-600" />
                <h3 className="font-extrabold text-charcoal-900 text-base">
                  Report Issue ({disputeModalBooking.bookingCode})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDisputeModalBooking(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                Issue Category
              </label>
              <select
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-rose-500"
              >
                <option value="space_occupied">Slot was already occupied</option>
                <option value="access_denied">Gate access / guard denied entry</option>
                <option value="incorrect_amenities">Missing advertised amenities (EV / CCTV)</option>
                <option value="overcharge">Billing or pricing discrepancy</option>
                <option value="damage">Vehicle / property concern</option>
                <option value="other">Other issue</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                Describe What Happened
              </label>
              <textarea
                rows={4}
                required
                minLength={10}
                placeholder="Provide details for our arbitration team (min 10 characters)..."
                value={disputeDesc}
                onChange={(e) => setDisputeDesc(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <button
              type="submit"
              disabled={disputeSubmitting}
              className="w-full py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition-colors disabled:opacity-50"
            >
              {disputeSubmitting ? 'Submitting Dispute...' : 'Submit Dispute to Admin Team'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
