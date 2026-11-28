import { type NextRequest, NextResponse } from 'next/server';
import { planRequestSchema } from '@/lib/schemas';
import { fetchAirQuality } from '@/lib/openmeteo';
import { generateAiPlan } from '@/lib/llm';
import { generateRuleBasedPlan } from '@/lib/rules';
import { checkRateLimit } from '@/lib/rateLimit';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  const { allowed, retryAfterMs } = checkRateLimit(ip, 'plan');

  if (!allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait before trying again.' },
      {
        status: 429,
        headers: { 'Retry-After': Math.ceil(retryAfterMs / 1000).toString() },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = planRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request parameters.' }, { status: 400 });
  }

  const { lat, lon, locationName, profile } = parsed.data;

  // Server re-fetches AQI — never trusts client-supplied AQI values
  let aqiData;
  try {
    aqiData = await fetchAirQuality(lat, lon);
  } catch {
    return NextResponse.json({ error: 'Air quality data unavailable.' }, { status: 502 });
  }

  // Try AI plan first, fall back to rules
  const aiPlan = await generateAiPlan(aqiData, profile, locationName);

  if (aiPlan) {
    return NextResponse.json({
      source: 'ai',
      plan: aiPlan,
      aqi: aqiData,
    });
  }

  // Deterministic fallback
  const rulesPlan = generateRuleBasedPlan(aqiData, profile, locationName);
  const note =
    profile.language === 'hi'
      ? 'AI generation unavailable; showing English rule-based plan.'
      : undefined;

  return NextResponse.json({
    source: 'rules',
    plan: rulesPlan,
    aqi: aqiData,
    ...(note ? { note } : {}),
  });
}
