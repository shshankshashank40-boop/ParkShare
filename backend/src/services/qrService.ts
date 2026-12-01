import QRCode from 'qrcode';
import { IBooking, Booking } from '../models/Booking.js';
import { AccessLog } from '../models/AccessLog.js';
import { Notification } from '../models/Notification.js';

export const generateBookingQrCode = async (booking: IBooking): Promise<string> => {
  // Payload contains only non-sensitive opaque pass token and booking code
  const payload = JSON.stringify({
    parkSharePass: true,
    code: booking.bookingCode,
    token: booking.qrAccessPass.token,
    facilityId: booking.facilityId.toString(),
  });

  return QRCode.toDataURL(payload, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 320,
    color: {
      dark: '#064E3B', // deep emerald green
      light: '#FFFFFF',
    },
  });
};

export interface ValidatePassResult {
  valid: boolean;
  status: 'valid' | 'invalid_token' | 'early_checkin' | 'expired' | 'already_checked_in' | 'already_completed' | 'overstay';
  message: string;
  booking?: IBooking;
  overstayMinutes?: number;
}

export const validatePass = async (params: {
  tokenOrCode: string;
  facilityId?: string;
  guardId: string;
}): Promise<ValidatePassResult> => {
  const { tokenOrCode, facilityId, guardId } = params;

  // Search by either pass token or booking code
  const booking = await Booking.findOne({
    $or: [{ 'qrAccessPass.token': tokenOrCode }, { bookingCode: tokenOrCode.toUpperCase() }],
  })
    .populate('driverId', 'name phone')
    .populate('parkingSpaceId', 'spaceNumber zone isCovered')
    .populate('facilityId', 'name address');

  if (!booking) {
    return {
      valid: false,
      status: 'invalid_token',
      message: 'Invalid parking pass. No matching booking found.',
    };
  }

  // Facility check
  if (facilityId && booking.facilityId._id.toString() !== facilityId) {
    return {
      valid: false,
      status: 'invalid_token',
      message: `Pass is for facility: ${(booking.facilityId as any).name}, not this gate.`,
      booking,
    };
  }

  const now = new Date();
  const startTime = new Date(booking.startTime);
  const endTime = new Date(booking.endTime);

  // Early check-in threshold (allow check-in up to 30 minutes before slot starts)
  const earlyCheckInAllowedTime = new Date(startTime.getTime() - 30 * 60 * 1000);

  if (booking.status === 'confirmed') {
    if (now < earlyCheckInAllowedTime) {
      const diffMins = Math.ceil((startTime.getTime() - now.getTime()) / 60000);
      return {
        valid: false,
        status: 'early_checkin',
        message: `Too early for check-in. Booking starts in ${diffMins} minutes at ${startTime.toLocaleTimeString()}.`,
        booking,
      };
    }

    if (now > endTime) {
      return {
        valid: false,
        status: 'expired',
        message: `Booking expired at ${endTime.toLocaleTimeString()}.`,
        booking,
      };
    }

    return {
      valid: true,
      status: 'valid',
      message: 'Valid entry pass! Ready for check-in.',
      booking,
    };
  }

  if (booking.status === 'checked_in') {
    const isOverstay = now > endTime;
    const overstayMinutes = isOverstay ? Math.floor((now.getTime() - endTime.getTime()) / 60000) : 0;

    return {
      valid: true,
      status: isOverstay ? 'overstay' : 'already_checked_in',
      message: isOverstay
        ? `Overstay detected! Vehicle has exceeded booking end time by ${overstayMinutes} minutes.`
        : 'Vehicle currently parked inside. Ready for checkout.',
      booking,
      overstayMinutes,
    };
  }

  if (booking.status === 'completed') {
    return {
      valid: false,
      status: 'already_completed',
      message: 'This parking pass has already been used and checked out.',
      booking,
    };
  }

  return {
    valid: false,
    status: 'invalid_token',
    message: `Pass cannot be used. Booking status is '${booking.status}'.`,
    booking,
  };
};
