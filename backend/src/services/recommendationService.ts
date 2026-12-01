export interface ScoredParkingSpace {
  space: any;
  facility: any;
  distanceKm: number;
  totalPricePaise: number;
  hourlyRatePaise: number;
  score: number;
  scoreBreakdown: {
    distanceScore: number;
    priceScore: number;
    ratingScore: number;
    availabilityScore: number;
    amenitiesScore: number;
  };
  recommendationBadges: string[];
  explanation: string;
}

export const scoreAndRankListings = (
  items: Array<{ space: any; facility: any; distanceKm: number; totalPricePaise: number }>,
  maxRadiusKm = 10
): ScoredParkingSpace[] => {
  if (items.length === 0) return [];

  // Find min and max prices for normalization
  const prices = items.map((i) => i.totalPricePaise);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const priceRange = maxPrice - minPrice || 1;

  const scored = items.map((item) => {
    const { space, facility, distanceKm, totalPricePaise } = item;

    // 1. Distance score (35%): closer gets higher score
    const normDistance = Math.max(0, 1 - distanceKm / maxRadiusKm);
    const distanceScore = normDistance * 35;

    // 2. Price score (25%): lower price gets higher score
    const normPrice = Math.max(0, 1 - (totalPricePaise - minPrice) / priceRange);
    const priceScore = normPrice * 25;

    // 3. Rating score (15%): 0-5 stars normalized
    const rating = space.averageRating || 4.5;
    const normRating = Math.min(1, rating / 5.0);
    const ratingScore = normRating * 15;

    // 4. Availability compatibility score (15%):
    // Dedicated slot or low buffer or all-day facility gets higher score
    let normAvailability = 0.8;
    if (facility.operatingHours?.allDay) normAvailability = 1.0;
    else if (space.bufferMinutes <= 15) normAvailability = 0.95;
    const availabilityScore = normAvailability * 15;

    // 5. Amenities & Security score (10%):
    // CCTV, security guard, EV charging, covered
    const amenities = facility.amenities || [];
    let amenityCount = amenities.length;
    if (space.isCovered) amenityCount += 1;
    if (space.hasEVCharging) amenityCount += 1;
    const normAmenities = Math.min(1.0, amenityCount / 5.0);
    const amenitiesScore = normAmenities * 10;

    const totalScore = Math.round((distanceScore + priceScore + ratingScore + availabilityScore + amenitiesScore) * 10) / 10;

    // Generate explainable badges
    const recommendationBadges: string[] = [];
    if (distanceKm <= 1.0) {
      recommendationBadges.push('Closest available parking');
    }
    if (totalPricePaise <= minPrice + priceRange * 0.3) {
      recommendationBadges.push('Best value for your duration');
    }
    if (space.isCovered && (amenities.includes('cctv') || amenities.includes('security_guard'))) {
      recommendationBadges.push('Covered parking with 24/7 security');
    }
    if (facility.type === 'corporate' || space.pricing.dailyRatePaise <= space.pricing.hourlyRatePaise * 6) {
      recommendationBadges.push('Recommended for daily commuters');
    }
    if (space.hasEVCharging || amenities.includes('ev_charging')) {
      recommendationBadges.push('EV charging available');
    }

    if (recommendationBadges.length === 0) {
      recommendationBadges.push('Verified prime spot');
    }

    const explanation = `Ranked with ${totalScore}/100 match: ${distanceKm} km away (35% weight), ₹${(totalPricePaise / 100).toFixed(0)} total (25% weight), ${rating}★ rating (15% weight).`;

    return {
      space,
      facility,
      distanceKm,
      totalPricePaise,
      hourlyRatePaise: space.pricing.hourlyRatePaise,
      score: totalScore,
      scoreBreakdown: {
        distanceScore: Math.round(distanceScore * 10) / 10,
        priceScore: Math.round(priceScore * 10) / 10,
        ratingScore: Math.round(ratingScore * 10) / 10,
        availabilityScore: Math.round(availabilityScore * 10) / 10,
        amenitiesScore: Math.round(amenitiesScore * 10) / 10,
      },
      recommendationBadges,
      explanation,
    };
  });

  // Sort descending by total score
  return scored.sort((a, b) => b.score - a.score);
};
