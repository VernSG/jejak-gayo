import { z } from 'zod';

export const LoginSchema = z.object({
  cooperative_code: z.string().trim().min(1).max(40),
  username: z.string().trim().min(1).max(40),
  pin: z.string().trim().min(4).max(20),
});

export const LotCreateSchema = z.object({
  lot_code: z.string().trim().min(1).max(40),
  harvest_season: z.string().trim().min(4).max(20),
});

export const FarmerCreateSchema = z.object({
  member_code: z.string().trim().min(1).max(40),
  full_name: z.string().trim().min(1).max(120),
  village: z.string().trim().max(120).optional().nullable(),
  consent_status: z.enum(['PENDING', 'GRANTED', 'REVOKED']).optional(),
  name_consent: z.boolean().optional(),
});

export const FarmerConsentPatchSchema = z.object({
  consent_status: z.enum(['PENDING', 'GRANTED', 'REVOKED']),
  name_consent: z.boolean().optional(),
});

export const GeometrySchema = z.object({
  type: z.enum(['Point', 'Polygon']),
  coordinates: z.array(z.any()),
});

export const PlotCreateSchema = z.object({
  client_uuid: z.string().uuid(),
  lot_id: z.string().trim().min(1),
  farmer_id: z.string().trim().min(1),
  plot_code: z.string().trim().min(1).max(60),
  source: z.enum(['GPS', 'WALK']).default('GPS'),
  geometry: GeometrySchema,
  declared_area_ha: z.number().positive(),
  gps_accuracy_m: z.number().nonnegative().nullable().optional(),
  capture_meta: z.record(z.unknown()).nullable().optional(),
});

export const SyncSchema = z.object({
  items: z
    .array(
      z.object({
        client_uuid: z.string().uuid(),
        type: z.literal('PLOT_CREATE'),
        payload: PlotCreateSchema,
      }),
    )
    .max(20),
});

export const CheckStartSchema = z.object({
  mode: z.enum(['live', 'cache', 'mock']).optional(),
});

export const ExportSchema = z.object({
  run_id: z.string().trim().min(1),
  include: z.array(z.enum(['GREEN', 'YELLOW', 'RED'])).default(['GREEN']),
  include_producer_name: z.boolean().default(false),
});
