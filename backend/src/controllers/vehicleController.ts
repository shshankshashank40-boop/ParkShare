import { Response } from 'express';
import { Vehicle } from '../models/Vehicle.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { sendResponse, sendError } from '../utils/apiResponse.js';

export const getMyVehicles = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const vehicles = await Vehicle.find({ userId: req.user!._id }).sort({ isDefault: -1, createdAt: -1 });
    return sendResponse({ res, data: { vehicles } });
  } catch (error: any) {
    return sendError(res, 'Failed to fetch vehicles', 500);
  }
};

export const addVehicle = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { vehicleType, registrationNumber, brand, model, color, isDefault } = req.body;
    const userId = req.user!._id;

    const existing = await Vehicle.findOne({ userId, registrationNumber });
    if (existing) {
      return sendError(res, 'Vehicle with this registration number already added to your account', 409);
    }

    const count = await Vehicle.countDocuments({ userId });
    const shouldBeDefault = isDefault || count === 0;

    if (shouldBeDefault) {
      await Vehicle.updateMany({ userId }, { isDefault: false });
    }

    const vehicle = await Vehicle.create({
      userId,
      vehicleType,
      registrationNumber,
      brand,
      model,
      color,
      isDefault: shouldBeDefault,
    });

    return sendResponse({
      res,
      statusCode: 201,
      message: 'Vehicle added successfully',
      data: { vehicle },
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to add vehicle', 500);
  }
};

export const updateVehicle = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!._id;

    const vehicle = await Vehicle.findOne({ _id: id, userId });
    if (!vehicle) {
      return sendError(res, 'Vehicle not found', 404);
    }

    const { vehicleType, registrationNumber, brand, model, color, isDefault } = req.body;

    if (isDefault) {
      await Vehicle.updateMany({ userId }, { isDefault: false });
      vehicle.isDefault = true;
    }

    if (vehicleType) vehicle.vehicleType = vehicleType;
    if (registrationNumber) vehicle.registrationNumber = registrationNumber;
    if (brand) vehicle.brand = brand;
    if (model) vehicle.model = model;
    if (color) vehicle.color = color;

    await vehicle.save();

    return sendResponse({
      res,
      message: 'Vehicle updated successfully',
      data: { vehicle },
    });
  } catch (error: any) {
    return sendError(res, 'Failed to update vehicle', 500);
  }
};

export const deleteVehicle = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!._id;

    const vehicle = await Vehicle.findOneAndDelete({ _id: id, userId });
    if (!vehicle) {
      return sendError(res, 'Vehicle not found', 404);
    }

    // If deleted vehicle was default, make another one default if exists
    if (vehicle.isDefault) {
      const another = await Vehicle.findOne({ userId });
      if (another) {
        another.isDefault = true;
        await another.save();
      }
    }

    return sendResponse({ res, message: 'Vehicle deleted successfully' });
  } catch (error: any) {
    return sendError(res, 'Failed to delete vehicle', 500);
  }
};

export const setDefaultVehicle = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!._id;

    const vehicle = await Vehicle.findOne({ _id: id, userId });
    if (!vehicle) {
      return sendError(res, 'Vehicle not found', 404);
    }

    await Vehicle.updateMany({ userId }, { isDefault: false });
    vehicle.isDefault = true;
    await vehicle.save();

    return sendResponse({
      res,
      message: 'Default vehicle updated',
      data: { vehicle },
    });
  } catch (error: any) {
    return sendError(res, 'Failed to set default vehicle', 500);
  }
};
