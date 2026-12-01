import { z } from 'zod';

// Supports standard Indian plates (KA01AB1234, DL1CA123, MH12DE1433) and BH series (22BH1234AA)
const standardIndianPlateRegex = /^[A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{1,4}$/;
const bhSeriesPlateRegex = /^[0-9]{2}BH[0-9]{4}[A-Z]{1,2}$/;

export function isValidIndianPlate(val: string): boolean {
  return standardIndianPlateRegex.test(val) || bhSeriesPlateRegex.test(val);
}

export const createVehicleSchema = z.object({
  body: z.object({
    vehicleType: z.enum(['hatchback', 'sedan', 'suv', 'two_wheeler', 'ev_car', 'ev_two_wheeler']),
    registrationNumber: z
      .string()
      .transform((val) => val.replace(/[\s-]/g, '').toUpperCase())
      .refine((val) => val.length >= 4 && val.length <= 15 && isValidIndianPlate(val), {
        message: 'Invalid registration number format (e.g., KA01AB1234 or 22BH1234AA)',
      }),
    brand: z.string().trim().min(1, 'Brand is required'),
    model: z.string().trim().min(1, 'Model is required'),
    color: z.string().trim().min(2, 'Color must be at least 2 characters'),
    isDefault: z.boolean().optional(),
  }),
});

export const updateVehicleSchema = z.object({
  body: z.object({
    vehicleType: z.enum(['hatchback', 'sedan', 'suv', 'two_wheeler', 'ev_car', 'ev_two_wheeler']).optional(),
    registrationNumber: z
      .string()
      .transform((val) => val.replace(/[\s-]/g, '').toUpperCase())
      .refine((val) => val.length >= 4 && val.length <= 15 && isValidIndianPlate(val), {
        message: 'Invalid registration number format (e.g., KA01AB1234 or 22BH1234AA)',
      })
      .optional(),
    brand: z.string().trim().min(1).optional(),
    model: z.string().trim().min(1).optional(),
    color: z.string().trim().min(2).optional(),
    isDefault: z.boolean().optional(),
  }),
});
