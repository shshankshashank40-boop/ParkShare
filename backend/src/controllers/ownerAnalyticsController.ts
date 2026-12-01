import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { EarningsLedger } from '../models/EarningsLedger.js';
import { Payout } from '../models/Payout.js';
import { Booking } from '../models/Booking.js';
import { ParkingFacility } from '../models/ParkingFacility.js';
import { sendResponse, sendError } from '../utils/apiResponse.js';

export const getOwnerOverview = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const ownerId = req.user!._id;

    const ledgers = await EarningsLedger.find({ ownerId });
    const grossTotalPaise = ledgers.reduce((acc, l) => acc + l.grossAmountPaise, 0);
    const commissionTotalPaise = ledgers.reduce((acc, l) => acc + l.commissionAmountPaise, 0);
    const netEarningsPaise = ledgers.reduce((acc, l) => acc + l.netEarningsPaise, 0);

    const availableLedgers = ledgers.filter((l) => l.status === 'available');
    const availableBalancePaise = availableLedgers.reduce((acc, l) => acc + l.netEarningsPaise, 0);

    const paidOutLedgers = ledgers.filter((l) => l.status === 'paid_out');
    const paidOutTotalPaise = paidOutLedgers.reduce((acc, l) => acc + l.netEarningsPaise, 0);

    const facilities = await ParkingFacility.find({ ownerId });
    const totalOwnedSlots = facilities.reduce((acc, f) => acc + (f.totalSlots || 0), 0);

    const totalBookingsCount = await Booking.countDocuments({ ownerId });
    const liveParkedCount = await Booking.countDocuments({ ownerId, status: 'checked_in' });
    const upcomingBookingsCount = await Booking.countDocuments({
      ownerId,
      status: 'confirmed',
      endTime: { $gte: new Date() },
    });
    const occupancyRate =
      totalOwnedSlots > 0 ? Math.min(100, Math.round((liveParkedCount / totalOwnedSlots) * 100)) : 0;

    const pendingPayoutsTotalPaise = (await Payout.find({ ownerId, status: 'pending' })).reduce(
      (sum, p) => sum + p.amountPaise,
      0
    );

    // Recent 10 transactions
    const recentLedgers = await EarningsLedger.find({ ownerId })
      .populate('facilityId', 'name')
      .sort({ createdAt: -1 })
      .limit(10);

    // Recent payouts
    const recentPayouts = await Payout.find({ ownerId }).sort({ createdAt: -1 }).limit(10);

    return sendResponse({
      res,
      data: {
        balances: {
          grossTotalRupees: grossTotalPaise / 100,
          commissionTotalRupees: commissionTotalPaise / 100,
          netEarningsRupees: netEarningsPaise / 100,
          availableBalanceRupees: Math.max(0, availableBalancePaise / 100),
          paidOutRupees: paidOutTotalPaise / 100,
          pendingPayoutsRupees: pendingPayoutsTotalPaise / 100,
        },
        stats: {
          totalBookingsCount,
          liveParkedCount,
          upcomingBookingsCount,
          totalFacilitiesCount: facilities.length,
          totalOwnedSlots,
          occupancyRate,
          activeListingsCount: facilities.filter((f) => f.isActive && f.verificationStatus === 'approved').length,
          pendingVerificationCount: facilities.filter((f) => f.verificationStatus === 'pending').length,
        },
        recentTransactions: recentLedgers,
        recentPayouts,
      },
    });
  } catch (error: any) {
    return sendError(res, 'Failed to fetch owner earnings overview', 500);
  }
};

export const requestPayout = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const ownerId = req.user!._id;
    const { amountRupees, payoutMethod = 'simulated_demo', upiId, accountNumber, ifscCode } = req.body;

    const availableLedgers = await EarningsLedger.find({ ownerId, status: 'available' });
    const availablePaise = availableLedgers.reduce((sum, l) => sum + l.netEarningsPaise, 0);

    const requestPaise = Math.round(Number(amountRupees) * 100);

    if (requestPaise <= 0 || requestPaise > availablePaise) {
      return sendError(
        res,
        `Invalid payout amount. Available balance: ₹${(availablePaise / 100).toFixed(2)}`,
        400
      );
    }

    const referenceId = `PAYOUT-DEMO-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const payout = await Payout.create({
      ownerId,
      amountPaise: requestPaise,
      payoutMethod,
      referenceId,
      status: 'completed',
      beneficiaryDetails: {
        upiId: upiId || req.user?.bankDetails?.upiId || 'owner@upi',
        accountNumber: accountNumber || req.user?.bankDetails?.accountNumber || '919876543210',
        ifscCode: ifscCode || req.user?.bankDetails?.ifscCode || 'HDFC0001234',
        accountHolder: req.user?.name,
      },
      notes: 'Simulated payout for developer demonstration. No real bank transfer processed.',
    });

    // Mark ledgers as paid_out up to the amount
    let remaining = requestPaise;
    for (const item of availableLedgers) {
      if (remaining <= 0) break;
      item.status = 'paid_out';
      item.payoutId = payout._id;
      await item.save();
      remaining -= item.netEarningsPaise;
    }

    return sendResponse({
      res,
      message: 'Simulated payout successfully processed to your account!',
      data: { payout },
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Payout request failed', 500);
  }
};
