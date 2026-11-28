import { type NextRequest, NextResponse } from 'next/server';
import { airQuerySchema } from '@/lib/schemas';
import { fetchAirQuality } from '@/lib/openmeteo';
import { checkRateLimit } from '@/lib/rateLimit';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  const { allowed, retryAfterMs } = checkRateLimit(ip, 'general');

  if (!allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait before trying again.' },
      {
        status: 429,
        headers: { 'Retry-After': Math.ceil(retryAfterMs / 1000).toString() },
      },
    );
  }

  const { searchParams } = request.nextUrl;
  const parsed = airQuerySchema.safeParse({
    lat: searchParams.get('lat'),
    lon: searchParams.get('lon'),
  });

  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid lat/lon parameters.' }, { status: 400 });
  }

  try {
    const data = await fetchAirQuality(parsed.data.lat, parsed.data.lon);
    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1200' },
    });
  } catch {
    return NextResponse.json({ error: 'Air quality service unavailable.' }, { status: 502 });
  }
}
