import { z } from 'zod';

// ─── Geocoding ───────────────────────────────────────────
export const geocodeQuerySchema = z.object({
  q: z.string().min(1).max(100).trim(),
});

export const geocodeResultSchema = z.object({
  id: z.number(),
  name: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  country: z.string().optional(),
  admin1: z.string().optional(),
});
export type GeocodeResult = z.infer<typeof geocodeResultSchema>;

// ─── Air Quality Request ─────────────────────────────────
export const airQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
});

// ─── Air Quality Response (from Open-Meteo, validated on server) ───
export const airQualityDataSchema = z.object({
  current: z.object({
    us_aqi: z.number().nullable(),
    pm2_5: z.number().nullable(),
    pm10: z.number().nullable(),
    us_aqi_pm2_5: z.number().nullable().optional(),
    us_aqi_pm10: z.number().nullable().optional(),
    us_aqi_o3: z.number().nullable().optional(),
    us_aqi_no2: z.number().nullable().optional(),
    us_aqi_so2: z.number().nullable().optional(),
    us_aqi_co: z.number().nullable().optional(),
    time: z.string(),
  }),
  hourly: z.object({
    time: z.array(z.string()),
    us_aqi: z.array(z.number().nullable()),
    pm2_5: z.array(z.number().nullable()),
    pm10: z.array(z.number().nullable()),
  }),
  timezone: z.string().optional(),
});
export type AirQualityData = z.infer<typeof airQualityDataSchema>;

// ─── Lifestyle Profile ───────────────────────────────────
export const profileSchema = z.object({
  mode: z.enum(['family', 'community']).default('family'),
  childrenUnder12: z.coerce.number().int().min(0).max(20).default(0),
  seniors60Plus: z.coerce.number().int().min(0).max(20).default(0),
  hasSensitiveMember: z.boolean().default(false),
  commuteMode: z.enum(['walk', 'cycle', 'two-wheeler', 'car', 'bus', 'metro', 'work-from-home']).default('bus'),
  commuteKm: z.coerce.number().min(0).max(200).default(0),
  commuteDaysPerWeek: z.coerce.number().int().min(0).max(7).default(5),
  homeType: z.enum(['apartment', 'house']).default('apartment'),
  cookingFuel: z.enum(['lpg-png', 'induction-electric', 'wood-dung-coal']).default('lpg-png'),
  winterHeating: z.enum(['none', 'electric', 'wood-coal']).default('none'),
  hasAirPurifier: z.boolean().default(false),
  budget: z.enum(['free', 'low', 'flexible']).default('free'),
  language: z.enum(['en', 'hi']).default('en'),
});
export type Profile = z.infer<typeof profileSchema>;

// ─── Plan Action ─────────────────────────────────────────
export const actionSchema = z.object({
  id: z.string(),
  title: z.string(),
  why: z.string(),
  impact: z.object({
    exposure: z.enum(['high', 'medium', 'low']),
    emissions: z.enum(['high', 'medium', 'low', 'none']),
    estimate: z.string(),
  }),
  cost: z.enum(['free', 'low', 'medium']),
  effort: z.enum(['easy', 'moderate', 'hard']),
  category: z.enum([
    'morning', 'commute', 'daytime', 'evening', 'night',
    'indoor-hack', 'sustainable-alternative', 'community-action',
  ]),
});
export type Action = z.infer<typeof actionSchema>;

// ─── Full Plan ───────────────────────────────────────────
export const planSchema = z.object({
  headline: z.string(),
  riskLevel: z.enum(['low', 'moderate', 'high', 'very-high', 'severe']),
  summary: z.string(),
  dailyRoutine: z.object({
    morning: z.array(actionSchema),
    commute: z.array(actionSchema),
    daytime: z.array(actionSchema),
    evening: z.array(actionSchema),
    night: z.array(actionSchema),
  }),
  indoorHacks: z.array(actionSchema),
  sustainableAlternatives: z.array(actionSchema),
  communityActions: z.array(actionSchema),
});
export type Plan = z.infer<typeof planSchema>;

// ─── API Plan Request ────────────────────────────────────
export const planRequestSchema = z.object({
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  locationName: z.string().max(100).trim().default('Unknown'),
  profile: profileSchema,
});
export type PlanRequest = z.infer<typeof planRequestSchema>;

// ─── API Plan Response ───────────────────────────────────
export const planResponseSchema = z.object({
  source: z.enum(['ai', 'rules']),
  plan: planSchema,
  aqi: airQualityDataSchema,
  note: z.string().optional(),
});
export type PlanResponse = z.infer<typeof planResponseSchema>;
