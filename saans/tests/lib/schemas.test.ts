import { describe, it, expect } from 'vitest';
import { planRequestSchema, profileSchema, airQuerySchema } from '@/lib/schemas';

describe('profileSchema — defaults and validation', () => {
  it('parses empty object with defaults', () => {
    const result = profileSchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.mode).toBe('family');
      expect(result.data.budget).toBe('free');
      expect(result.data.language).toBe('en');
    }
  });

  it('coerces string numbers for childrenUnder12', () => {
    const result = profileSchema.safeParse({ childrenUnder12: '3' });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.childrenUnder12).toBe(3);
  });

  it('rejects invalid commuteMode', () => {
    const result = profileSchema.safeParse({ commuteMode: 'rocket' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid language', () => {
    const result = profileSchema.safeParse({ language: 'fr' });
    expect(result.success).toBe(false);
  });

  it('clamps childrenUnder12 at 20', () => {
    const result = profileSchema.safeParse({ childrenUnder12: 25 });
    expect(result.success).toBe(false); // max 20
  });

  it('accepts valid full profile', () => {
    const result = profileSchema.safeParse({
      mode: 'community',
      childrenUnder12: 2,
      seniors60Plus: 1,
      hasSensitiveMember: true,
      commuteMode: 'car',
      commuteKm: 15,
      commuteDaysPerWeek: 5,
      homeType: 'house',
      cookingFuel: 'wood-dung-coal',
      winterHeating: 'wood-coal',
      hasAirPurifier: false,
      budget: 'flexible',
      language: 'hi',
    });
    expect(result.success).toBe(true);
  });
});

describe('airQuerySchema', () => {
  it('coerces string lat/lon', () => {
    const result = airQuerySchema.safeParse({ lat: '28.61', lon: '77.21' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.lat).toBe(28.61);
      expect(result.data.lon).toBe(77.21);
    }
  });

  it('rejects lat > 90', () => {
    expect(airQuerySchema.safeParse({ lat: '95', lon: '0' }).success).toBe(false);
  });

  it('rejects lat < -90', () => {
    expect(airQuerySchema.safeParse({ lat: '-95', lon: '0' }).success).toBe(false);
  });

  it('rejects lon > 180', () => {
    expect(airQuerySchema.safeParse({ lat: '0', lon: '200' }).success).toBe(false);
  });

  it('rejects non-numeric', () => {
    expect(airQuerySchema.safeParse({ lat: 'abc', lon: '0' }).success).toBe(false);
  });
});

describe('planRequestSchema', () => {
  const validBody = {
    lat: 28.61,
    lon: 77.21,
    locationName: 'Delhi',
    profile: {},
  };

  it('accepts valid request', () => {
    expect(planRequestSchema.safeParse(validBody).success).toBe(true);
  });

  it('rejects oversize locationName', () => {
    const result = planRequestSchema.safeParse({ ...validBody, locationName: 'x'.repeat(200) });
    expect(result.success).toBe(false);
  });

  it('defaults locationName to Unknown if missing', () => {
    const result = planRequestSchema.safeParse({ lat: 0, lon: 0, profile: {} });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.locationName).toBe('Unknown');
  });

  it('rejects bad lat', () => {
    expect(planRequestSchema.safeParse({ ...validBody, lat: 999 }).success).toBe(false);
  });
});
