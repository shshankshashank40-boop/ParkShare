import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { Review } from '../models/Review.js';
import { Booking } from '../models/Booking.js';
import { ParkingSpace } from '../models/ParkingSpace.js';
import { sendResponse, sendError } from '../utils/apiResponse.js';

export const createReview = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const driverId = req.user!._id;
    const { bookingId, rating, comment } = req.body;

    const booking = await Booking.findById(bookingId);
    if (!booking) return sendError(res, 'Booking not found', 404);

    if (booking.driverId.toString() !== driverId.toString()) {
      return sendError(res, 'Only the booking driver can submit a review', 403);
    }

    if (!['checked_in', 'completed'].includes(booking.status)) {
      return sendError(res, 'Can only review checked-in or completed bookings', 400);
    }

    const existing = await Review.findOne({ bookingId });
    if (existing) {
      return sendError(res, 'You have already submitted a review for this booking', 409);
    }

    const review = await Review.create({
      bookingId,
      parkingSpaceId: booking.parkingSpaceId,
      facilityId: booking.facilityId,
      driverId,
      rating: Math.min(5, Math.max(1, Number(rating))),
      comment,
      isDemo: false,
    });

    // Update space average rating and review count
    const allReviews = await Review.find({ parkingSpaceId: booking.parkingSpaceId });
    const avg = allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;

    await ParkingSpace.findByIdAndUpdate(booking.parkingSpaceId, {
      averageRating: Math.round(avg * 10) / 10,
      reviewCount: allReviews.length,
    });

    return sendResponse({
      res,
      statusCode: 201,
      message: 'Review submitted successfully! Thank you for your feedback.',
      data: { review },
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to submit review', 500);
  }
};

export const getReviewsForSpace = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { spaceId } = req.params;
    const reviews = await Review.find({ parkingSpaceId: spaceId })
      .populate('driverId', 'name profileImage')
      .sort({ createdAt: -1 });

    return sendResponse({ res, data: { reviews } });
  } catch (error: any) {
    return sendError(res, 'Failed to fetch reviews', 500);
  }
};
