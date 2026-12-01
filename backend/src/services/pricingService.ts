import { ParkingSpace } from '../models/ParkingSpace.js';
import { ParkingFacility } from '../models/ParkingFacility.js';

export interface SmartPricingRecommendation {
  currentHourlyPaise: number;
  recommendedHourlyPaise: number;
  currentDailyPaise: number;
  recommendedDailyPaise: number;
  demandFactor: 'low' | 'moderate' | 'high' | 'peak';
  reasons: string[];
}

export const getSmartPricingAdvice = async (
  facilityId: string,
  spaceId?: string
): Promise<SmartPricingRecommendation> => {
  const facility = await ParkingFacility.findById(facilityId);
  let space = spaceId ? await ParkingSpace.findById(spaceId) : null;

  const currentHourlyPaise = space ? space.pricing.hourlyRatePaise : 4000;
  const currentDailyPaise = space ? space.pricing.dailyRatePaise : 30000;

  // Find nearby facilities in the same area or city
  const nearbyFacilities = await ParkingFacility.find({
    _id: { $ne: facilityId },
    'address.area': facility?.address.area || 'Koramangala',
    verificationStatus: 'approved',
  }).limit(10);

  const nearbySpaceIds = (
    await ParkingSpace.find({
      facilityId: { $in: nearbyFacilities.map((f) => f._id) },
    })
  ).map((s) => s.pricing.hourlyRatePaise);

  const medianNearbyHourlyPaise =
    nearbySpaceIds.length > 0
      ? nearbySpaceIds.sort((a, b) => a - b)[Math.floor(nearbySpaceIds.length / 2)]
      : 5000;

  const reasons: string[] = [];
  let multiplier = 1.0;
  let demandFactor: 'low' | 'moderate' | 'high' | 'peak' = 'moderate';

  const area = facility?.address.area?.toLowerCase() || '';
  if (['whitefield', 'koramangala', 'indiranagar', 'manyata tech park', 'electronic city'].some((h) => area.includes(h))) {
    multiplier += 0.2;
    reasons.push(`High commercial & tech corridor demand in ${facility?.address.area}`);
    demandFactor = 'high';
  }

  if (facility?.amenities.includes('cctv') && facility?.amenities.includes('security_guard')) {
    multiplier += 0.1;
    reasons.push('Security guard and CCTV presence justifies a 10% premium');
  }

  if (space?.isCovered) {
    multiplier += 0.1;
    reasons.push('Covered parking protection allows higher rates during monsoon and hot weather');
  }

  if (space?.hasEVCharging) {
    multiplier += 0.25;
    reasons.push('EV charger equipped spot commands strong premium among EV drivers');
  }

  const recommendedHourlyPaise = Math.round((medianNearbyHourlyPaise * multiplier) / 100) * 100;
  const recommendedDailyPaise = Math.round((recommendedHourlyPaise * 7.5) / 100) * 100;

  reasons.push(`Area benchmark median rate is ₹${(medianNearbyHourlyPaise / 100).toFixed(0)}/hour`);

  return {
    currentHourlyPaise,
    recommendedHourlyPaise,
    currentDailyPaise,
    recommendedDailyPaise,
    demandFactor,
    reasons,
  };
};
