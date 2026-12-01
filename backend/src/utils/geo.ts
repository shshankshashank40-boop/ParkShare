export interface Coordinates {
  lat: number;
  lng: number;
}

// Bengaluru Tech Hub coordinates for quick search fallback
export const BENGALURU_HUBS: Record<string, Coordinates> = {
  whitefield: { lat: 12.9698, lng: 77.7499 },
  electronic_city: { lat: 12.8399, lng: 77.677 },
  koramangala: { lat: 12.9352, lng: 77.6245 },
  hsr_layout: { lat: 12.9121, lng: 77.6446 },
  indiranagar: { lat: 12.9784, lng: 77.6408 },
  manyata_tech_park: { lat: 13.0507, lng: 77.6206 },
  mg_road: { lat: 12.9756, lng: 77.6066 },
};

/**
 * Calculates distance in kilometers between two lat/lng coordinates using the Haversine formula
 */
export const calculateDistanceKm = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c;
  return Math.round(d * 100) / 100; // Round to 2 decimal places
};
