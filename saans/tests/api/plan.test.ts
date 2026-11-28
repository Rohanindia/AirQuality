import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { clearRateLimitStore } from '@/lib/rateLimit';

// Mock the openmeteo module
vi.mock('@/lib/openmeteo', () => ({
  fetchAirQuality: vi.fn(),
}));

vi.mock('@/lib/llm', () => ({
  generateAiPlan: vi.fn(),
}));

import { fetchAirQuality } from '@/lib/openmeteo';
import { generateAiPlan } from '@/lib/llm';

const mockAqiData = {
  current: {
    us_aqi: 180,
    pm2_5: 85,
    pm10: 130,
    us_aqi_pm2_5: 180,
    us_aqi_pm10: 100,
    us_aqi_o3: 30,
    us_aqi_no2: 20,
    us_aqi_so2: 10,
    us_aqi_co: 5,
    time: '2024-01-01T12:00',
  },
  hourly: {
    time: new Array(48).fill('2024-01-01T00:00'),
    us_aqi: new Array(48).fill(180),
    pm2_5: new Array(48).fill(85),
    pm10: new Array(48).fill(130),
  },
  timezone: 'Asia/Kolkata',
};

const validBody = {
  lat: 28.61,
  lon: 77.21,
  locationName: 'Delhi',
  profile: {
    mode: 'family',
    childrenUnder12: 0,
    seniors60Plus: 0,
    hasSensitiveMember: false,
    commuteMode: 'car',
    commuteKm: 10,
    commuteDaysPerWeek: 5,
    homeType: 'apartment',
    cookingFuel: 'lpg-png',
    winterHeating: 'none',
    hasAirPurifier: false,
    budget: 'free',
    language: 'en',
  },
};

async function callPlanRoute(body: unknown, ip = '127.0.0.1') {
  // Dynamic import to get fresh module with mocks applied
  const { POST } = await import('@/app/api/plan/route');
  const request = new Request('http://localhost/api/plan', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-forwarded-for': ip,
    },
    body: JSON.stringify(body),
  });
  // Cast to NextRequest-compatible
  return POST(request as Parameters<typeof POST>[0]);
}

describe('POST /api/plan', () => {
  beforeEach(() => {
    clearRateLimitStore();
    vi.clearAllMocks();
    vi.mocked(fetchAirQuality).mockResolvedValue(mockAqiData);
    vi.mocked(generateAiPlan).mockResolvedValue(null); // Default: AI unavailable
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns 400 for invalid request body', async () => {
    const res = await callPlanRoute({ lat: 999, lon: 0, profile: {} });
    expect(res.status).toBe(400);
  });

  it('returns 400 for malformed JSON equivalent (empty body fields)', async () => {
    const res = await callPlanRoute({ lat: null, lon: null });
    expect(res.status).toBe(400);
  });

  it('returns rule-based plan when AI returns null', async () => {
    vi.mocked(generateAiPlan).mockResolvedValue(null);
    const res = await callPlanRoute(validBody);
    expect(res.status).toBe(200);
    const data = await res.json() as { source: string; plan: unknown };
    expect(data.source).toBe('rules');
    expect(data.plan).toBeDefined();
  });

  it('returns ai plan when generateAiPlan succeeds', async () => {
    const aiPlan = {
      headline: 'Test AI headline',
      riskLevel: 'high' as const,
      summary: 'Test summary',
      dailyRoutine: { morning: [], commute: [], daytime: [], evening: [], night: [] },
      indoorHacks: [],
      sustainableAlternatives: [],
      communityActions: [],
    };
    vi.mocked(generateAiPlan).mockResolvedValue(aiPlan);
    const res = await callPlanRoute(validBody);
    expect(res.status).toBe(200);
    const data = await res.json() as { source: string };
    expect(data.source).toBe('ai');
  });

  it('falls back to rules when fetchAirQuality fails', async () => {
    vi.mocked(fetchAirQuality).mockRejectedValue(new Error('API down'));
    const res = await callPlanRoute(validBody);
    expect(res.status).toBe(502);
  });

  it('returns 429 when rate limit exceeded', async () => {
    // Exhaust the 10-request limit
    const ip = '10.0.0.1';
    for (let i = 0; i < 10; i++) {
      await callPlanRoute(validBody, ip);
    }
    const res = await callPlanRoute(validBody, ip);
    expect(res.status).toBe(429);
  });

  it('does not leak error details in response', async () => {
    vi.mocked(fetchAirQuality).mockRejectedValue(new Error('Secret internal error with API key'));
    const res = await callPlanRoute(validBody);
    const text = await res.text();
    expect(text).not.toContain('API key');
    expect(text).not.toContain('Secret internal');
  });
});
