import { type NextRequest, NextResponse } from 'next/server';
import { geocodeQuerySchema } from '@/lib/schemas';
import { searchLocations } from '@/lib/openmeteo';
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
  const parsed = geocodeQuerySchema.safeParse({ q: searchParams.get('q') });

  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid query parameter.' }, { status: 400 });
  }

  try {
    const results = await searchLocations(parsed.data.q);
    return NextResponse.json(results, {
      headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1200' },
    });
  } catch {
    return NextResponse.json({ error: 'Geocoding service unavailable.' }, { status: 502 });
  }
}
