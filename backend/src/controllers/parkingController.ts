import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { ParkingFacility, IParkingFacility } from '../models/ParkingFacility.js';
import { ParkingSpace, IParkingSpace } from '../models/ParkingSpace.js';
import { AvailabilitySchedule } from '../models/AvailabilitySchedule.js';
import { ReservationBlock } from '../models/ReservationBlock.js';
import { Review } from '../models/Review.js';
import { calculateDistanceKm, BENGALURU_HUBS } from '../utils/geo.js';
import { scoreAndRankListings } from '../services/recommendationService.js';
import { getSmartPricingAdvice } from '../services/pricingService.js';
import { sendResponse, sendError } from '../utils/apiResponse.js';
import { ROLES } from '../config/rbac.js';

export const createFacility = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const ownerId = req.user!._id;
    const {
      name,
      type,
      address,
      location,
      totalSlots,
      amenities,
      images,
      instructions,
      operatingHours,
      spaces, // optional initial spaces array
    } = req.body;

    // Resolve hub coordinates from area name if coordinates are not explicitly provided
    let resolvedCoordinates: [number, number] | undefined = location?.coordinates;
    if (!resolvedCoordinates && address?.area) {
      const areaKey = String(address.area).toLowerCase().replace(/[\s-]/g, '_');
      const matchedHub =
        BENGALURU_HUBS[areaKey] ||
        Object.entries(BENGALURU_HUBS).find(([k]) => areaKey.includes(k))?.[1];
      if (matchedHub) {
        resolvedCoordinates = [matchedHub.lng, matchedHub.lat];
      }
    }

    const facility = await ParkingFacility.create({
      name,
      type,
      ownerId,
      ...(req.user?.organizationId ? { organizationId: req.user.organizationId } : {}),
      ...(type === 'corporate' || req.user?.activeRole === 'CORPORATE_MANAGER'
        ? { corporateManagerId: ownerId }
        : {}),
      address,
      location: {
        type: 'Point',
        coordinates: resolvedCoordinates || [77.6245, 12.9352],
      },
      totalSlots: Array.isArray(spaces) && spaces.length > 0 ? spaces.length : totalSlots || 1,
      amenities: amenities || ['cctv'],
      images: images || [],
      instructions: instructions || 'Present QR pass at entry.',
      operatingHours: operatingHours || { open: '00:00', close: '23:59', allDay: true },
      verificationStatus: 'approved', // auto-approved for easy demo testing
      isActive: true,
    });

    const createdSpaces: any[] = [];
    if (spaces && Array.isArray(spaces) && spaces.length > 0) {
      for (const sp of spaces) {
        const newSpace = await ParkingSpace.create({
          facilityId: facility._id,
          ownerId,
          spaceNumber: sp.spaceNumber || `Slot ${createdSpaces.length + 1}`,
          zone: sp.zone || 'Ground',
          supportedVehicles: sp.supportedVehicles || ['hatchback', 'sedan', 'suv', 'ev_car'],
          pricing: {
            hourlyRatePaise: sp.hourlyRatePaise || 4000,
            dailyRatePaise: sp.dailyRatePaise || 30000,
            monthlyRatePaise: sp.monthlyRatePaise || 450000,
          },
          bufferMinutes: sp.bufferMinutes ?? 30,
          isCovered: sp.isCovered ?? true,
          hasEVCharging: sp.hasEVCharging ?? false,
          isActive: true,
        });
        createdSpaces.push(newSpace);
      }
    } else {
      // Create at least one default space
      const defaultSpace = await ParkingSpace.create({
        facilityId: facility._id,
        ownerId,
        spaceNumber: 'Slot 1',
        zone: 'General',
        supportedVehicles: ['hatchback', 'sedan', 'suv', 'ev_car'],
        pricing: {
          hourlyRatePaise: 4000,
          dailyRatePaise: 30000,
          monthlyRatePaise: 450000,
        },
        bufferMinutes: 30,
        isCovered: true,
        hasEVCharging: false,
        isActive: true,
      });
      createdSpaces.push(defaultSpace);
    }

    if (createdSpaces.length !== facility.totalSlots) {
      facility.totalSlots = createdSpaces.length;
      await facility.save();
    }

    return sendResponse({
      res,
      statusCode: 201,
      message: 'Parking facility and slots created successfully',
      data: { facility, spaces: createdSpaces },
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to create parking facility', 500);
  }
};

export const getMyFacilities = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const ownerId = req.user!._id;
    const facilities = await ParkingFacility.find({ ownerId }).sort({ createdAt: -1 });

    const facilityIds = facilities.map((f) => f._id);
    const spaces = await ParkingSpace.find({ facilityId: { $in: facilityIds } });

    const facilitiesWithSpaces = facilities.map((f) => {
      const fSpaces = spaces.filter((s) => s.facilityId.toString() === f._id.toString());
      return {
        ...f.toObject(),
        spaces: fSpaces,
      };
    });

    return sendResponse({ res, data: { facilities: facilitiesWithSpaces } });
  } catch (error: any) {
    return sendError(res, 'Failed to fetch facilities', 500);
  }
};

export const getFacilityById = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const facility = await ParkingFacility.findById(id).populate('ownerId', 'name email phone');
    if (!facility) {
      return sendError(res, 'Facility not found', 404);
    }

    const spaces = await ParkingSpace.find({ facilityId: facility._id });
    return sendResponse({
      res,
      data: { facility, spaces },
    });
  } catch (error: any) {
    return sendError(res, 'Failed to fetch facility details', 500);
  }
};

export const updateFacility = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const ownerId = req.user!._id;

    const facility = await ParkingFacility.findOne({ _id: id, ownerId });
    if (!facility && req.user!.activeRole !== ROLES.ADMIN) {
      return sendError(res, 'Facility not found or access denied', 404);
    }

    const target = facility || (await ParkingFacility.findById(id));
    if (!target) return sendError(res, 'Facility not found', 404);

    const updatableFields = [
      'name',
      'address',
      'operatingHours',
      'amenities',
      'images',
      'instructions',
      'isActive',
    ];

    for (const key of updatableFields) {
      if (req.body[key] !== undefined) {
        (target as any)[key] = req.body[key];
      }
    }

    await target.save();
    return sendResponse({
      res,
      message: 'Facility updated successfully',
      data: { facility: target },
    });
  } catch (error: any) {
    return sendError(res, 'Failed to update facility', 500);
  }
};

export const addParkingSpace = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { facilityId } = req.params;
    const ownerId = req.user!._id;

    const facility = await ParkingFacility.findOne({ _id: facilityId, ownerId });
    if (!facility && req.user!.activeRole !== ROLES.ADMIN) {
      return sendError(res, 'Facility not found or unauthorized', 404);
    }

    const {
      spaceNumber,
      zone,
      supportedVehicles,
      pricing,
      bufferMinutes,
      isCovered,
      hasEVCharging,
      corporateAllocation,
    } = req.body;

    const space = await ParkingSpace.create({
      facilityId,
      ownerId,
      spaceNumber: spaceNumber || `Slot-${Date.now().toString().slice(-4)}`,
      zone: zone || 'General',
      supportedVehicles: supportedVehicles || ['hatchback', 'sedan', 'suv', 'ev_car'],
      pricing: {
        hourlyRatePaise: pricing?.hourlyRatePaise || 4000,
        dailyRatePaise: pricing?.dailyRatePaise || 30000,
        monthlyRatePaise: pricing?.monthlyRatePaise || 450000,
      },
      bufferMinutes: bufferMinutes ?? 30,
      isCovered: isCovered ?? true,
      hasEVCharging: hasEVCharging ?? false,
      corporateAllocation: corporateAllocation || {
        employeeOnly: false,
        nighttimePublicRelease: false,
        nighttimeStart: '19:00',
        nighttimeEnd: '08:00',
      },
      isActive: true,
    });

    await ParkingFacility.findByIdAndUpdate(facilityId, { $inc: { totalSlots: 1 } });

    return sendResponse({
      res,
      statusCode: 201,
      message: 'Parking space added successfully',
      data: { space },
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to add parking space', 500);
  }
};

export const updateParkingSpace = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { spaceId } = req.params;
    const ownerId = req.user!._id;

    const space = await ParkingSpace.findById(spaceId);
    if (!space) return sendError(res, 'Parking space not found', 404);

    if (space.ownerId.toString() !== ownerId.toString() && req.user!.activeRole !== ROLES.ADMIN) {
      return sendError(res, 'Unauthorized to modify this parking space', 403);
    }

    const fields = [
      'spaceNumber',
      'zone',
      'supportedVehicles',
      'pricing',
      'bufferMinutes',
      'isCovered',
      'hasEVCharging',
      'isActive',
      'corporateAllocation',
    ];

    for (const f of fields) {
      if (req.body[f] !== undefined) {
        (space as any)[f] = req.body[f];
      }
    }

    await space.save();
    return sendResponse({
      res,
      message: 'Parking space updated successfully',
      data: { space },
    });
  } catch (error: any) {
    return sendError(res, 'Failed to update parking space', 500);
  }
};

export const setAvailabilitySchedule = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { spaceId } = req.params;
    const { schedules } = req.body; // array of { dayOfWeek, startTime, endTime, isBlocked, specificDate, notes }

    const space = await ParkingSpace.findById(spaceId);
    if (!space) return sendError(res, 'Parking space not found', 404);

    if (space.ownerId.toString() !== req.user!._id.toString() && req.user!.activeRole !== ROLES.ADMIN) {
      return sendError(res, 'Unauthorized to update availability for this space', 403);
    }

    // Replace existing recurring schedules or update
    await AvailabilitySchedule.deleteMany({ parkingSpaceId: spaceId });

    const created = await AvailabilitySchedule.insertMany(
      schedules.map((s: any) => ({
        parkingSpaceId: spaceId,
        dayOfWeek: s.dayOfWeek ?? 1,
        startTime: s.startTime || '09:00',
        endTime: s.endTime || '18:00',
        isRecurring: s.isRecurring ?? true,
        specificDate: s.specificDate || null,
        isBlocked: s.isBlocked ?? false,
        notes: s.notes || '',
      }))
    );

    return sendResponse({
      res,
      message: 'Availability schedule updated',
      data: { schedules: created },
    });
  } catch (error: any) {
    return sendError(res, 'Failed to set availability schedule', 500);
  }
};

export const getAvailabilitySchedule = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { spaceId } = req.params;
    const schedules = await AvailabilitySchedule.find({ parkingSpaceId: spaceId });
    return sendResponse({ res, data: { schedules } });
  } catch (error: any) {
    return sendError(res, 'Failed to fetch schedules', 500);
  }
};

/**
 * Main Discovery API: searchParking
 * Filters by area/coordinates, time range, vehicle type, price, amenities
 * Runs explainable recommendation ranking algorithm
 */
export const searchParking = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const {
      city = 'Bengaluru',
      area,
      destination,
      lat,
      lng,
      startTime,
      endTime,
      vehicleType,
      maxDistanceKm = 15,
      minPrice,
      maxPrice,
      isCovered,
      hasEVCharging,
      amenities,
    } = req.query;

    // Resolve target search coordinates
    let targetLat = lat ? parseFloat(lat as string) : null;
    let targetLng = lng ? parseFloat(lng as string) : null;

    if (!targetLat || !targetLng) {
      const areaKey = ((area || destination || 'koramangala') as string)
        .toLowerCase()
        .replace(/[\s-]/g, '_');
      const matchedHub =
        BENGALURU_HUBS[areaKey] ||
        Object.entries(BENGALURU_HUBS).find(([k]) => areaKey.includes(k))?.[1] ||
        BENGALURU_HUBS.koramangala;

      targetLat = matchedHub.lat;
      targetLng = matchedHub.lng;
    }

    // Find all approved and active facilities in the target city
    const facilityQuery: any = {
      verificationStatus: 'approved',
      isActive: true,
    };

    if (city) {
      facilityQuery['address.city'] = new RegExp(city as string, 'i');
    }

    const facilities = await ParkingFacility.find(facilityQuery).lean();
    if (facilities.length === 0) {
      return sendResponse({ res, data: { results: [], total: 0 } });
    }

    const facilityMap = new Map<string, any>();
    facilities.forEach((f) => facilityMap.set(f._id.toString(), f));

    // Find active parking spaces belonging to these facilities
    const spaceQuery: any = {
      facilityId: { $in: Array.from(facilityMap.keys()) },
      isActive: true,
    };

    if (vehicleType) {
      spaceQuery.supportedVehicles = vehicleType;
    }
    if (isCovered === 'true') {
      spaceQuery.isCovered = true;
    }
    if (hasEVCharging === 'true') {
      spaceQuery.hasEVCharging = true;
    }

    const spaces = await ParkingSpace.find(spaceQuery).lean();

    // Calculate booking duration in hours
    const start = startTime ? new Date(startTime as string) : new Date();
    const end = endTime
      ? new Date(endTime as string)
      : new Date(start.getTime() + 2 * 60 * 60 * 1000); // default 2 hours

    const durationMs = Math.max(end.getTime() - start.getTime(), 3600000); // min 1 hr
    const durationHours = Math.ceil(durationMs / 3600000);

    // Compute distance and price for each space
    const candidateItems: Array<{
      space: any;
      facility: any;
      distanceKm: number;
      totalPricePaise: number;
    }> = [];

    for (const space of spaces) {
      const facility = facilityMap.get(space.facilityId.toString());
      if (!facility) continue;

      const [fLng, fLat] = facility.location.coordinates;
      const distance = calculateDistanceKm(targetLat, targetLng, fLat, fLng);

      if (distance > Number(maxDistanceKm)) continue;

      // Calculate price based on duration
      let calculatedPricePaise = space.pricing.hourlyRatePaise * durationHours;
      if (durationHours >= 8 && space.pricing.dailyRatePaise) {
        calculatedPricePaise = space.pricing.dailyRatePaise * Math.ceil(durationHours / 24);
      }

      // Filter by min/max price if specified
      if (minPrice && calculatedPricePaise < Number(minPrice) * 100) continue;
      if (maxPrice && calculatedPricePaise > Number(maxPrice) * 100) continue;

      // Filter amenities if specified
      if (amenities) {
        const requiredAmenities = (amenities as string).split(',');
        const hasAll = requiredAmenities.every((a) => facility.amenities.includes(a.trim()));
        if (!hasAll) continue;
      }

      candidateItems.push({
        space,
        facility,
        distanceKm: distance,
        totalPricePaise: calculatedPricePaise,
      });
    }

    // Rank candidate items using 5-factor normalized recommendation formula
    const rankedResults = scoreAndRankListings(candidateItems, Number(maxDistanceKm));

    return sendResponse({
      res,
      data: {
        searchCoordinates: { lat: targetLat, lng: targetLng },
        durationHours,
        total: rankedResults.length,
        results: rankedResults,
      },
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to search parking spaces', 500);
  }
};

export const getParkingSpaceDetails = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const space = await ParkingSpace.findById(id).lean();
    if (!space) return sendError(res, 'Parking space not found', 404);

    const facility = await ParkingFacility.findById(space.facilityId)
      .populate('ownerId', 'name email phone profileImage verificationStatus')
      .lean();
    if (!facility) return sendError(res, 'Associated facility not found', 404);

    const schedules = await AvailabilitySchedule.find({ parkingSpaceId: space._id }).lean();
    const reviews = await Review.find({ parkingSpaceId: space._id })
      .populate('driverId', 'name profileImage')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    return sendResponse({
      res,
      data: {
        space,
        facility,
        schedules,
        reviews,
      },
    });
  } catch (error: any) {
    return sendError(res, 'Failed to fetch parking details', 500);
  }
};

export const getSmartPricing = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { facilityId } = req.params;
    const { spaceId } = req.query;

    const advice = await getSmartPricingAdvice(facilityId, spaceId as string | undefined);
    return sendResponse({ res, data: { advice } });
  } catch (error: any) {
    return sendError(res, 'Failed to calculate smart pricing advice', 500);
  }
};

export const deleteFacility = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const facility = await ParkingFacility.findById(id);
    if (!facility) return sendError(res, 'Facility not found', 404);

    if (
      facility.ownerId.toString() !== req.user!._id.toString() &&
      req.user!.activeRole !== 'ADMIN'
    ) {
      return sendError(res, 'Forbidden. You do not own this parking facility.', 403);
    }

    await ParkingSpace.deleteMany({ facilityId: facility._id });
    await facility.deleteOne();

    return sendResponse({
      res,
      message: 'Parking facility and associated slots deleted successfully',
    });
  } catch (error: any) {
    return sendError(res, 'Failed to delete parking facility', 500);
  }
};

export const deleteParkingSpace = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { spaceId } = req.params;
    const space = await ParkingSpace.findById(spaceId);
    if (!space) return sendError(res, 'Parking space not found', 404);

    if (
      space.ownerId.toString() !== req.user!._id.toString() &&
      req.user!.activeRole !== 'ADMIN'
    ) {
      return sendError(res, 'Forbidden. You do not own this parking space.', 403);
    }

    await AvailabilitySchedule.deleteMany({ parkingSpaceId: space._id });
    await ParkingFacility.findByIdAndUpdate(space.facilityId, { $inc: { totalSlots: -1 } });
    await space.deleteOne();

    return sendResponse({
      res,
      message: 'Parking space deleted successfully',
    });
  } catch (error: any) {
    return sendError(res, 'Failed to delete parking space', 500);
  }
};
