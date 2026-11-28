import { OPEN_METEO } from './constants';
import type { GeocodeResult, AirQualityData } from './schemas';

/**
 * Searches for locations using Open-Meteo Geocoding API.
 * @param query - Search query string
 * @returns Array of geocoding results
 */
export async function searchLocations(query: string): Promise<GeocodeResult[]> {
  const url = new URL(OPEN_METEO.geocodingUrl);
  url.searchParams.set('name', query);
  url.searchParams.set('count', '8');
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');

  const res = await fetch(url.toString(), { next: { revalidate: 600 } });
  if (!res.ok) {
    throw new Error(`Geocoding API error: ${res.status}`);
  }

  const data = (await res.json()) as { results?: Array<{ id: number; name: string; latitude: number; longitude: number; country?: string; admin1?: string }> };
  if (!data.results) return [];

  return data.results.map(r => ({
    id: r.id,
    name: r.name,
    latitude: r.latitude,
    longitude: r.longitude,
    country: r.country,
    admin1: r.admin1,
  }));
}

/**
 * Fetches air quality data from Open-Meteo Air Quality API.
 * Returns current AQI, PM2.5, PM10, sub-indices, and 48h hourly forecast.
 * @param lat - Latitude
 * @param lon - Longitude
 * @returns Parsed air quality data
 */
export async function fetchAirQuality(lat: number, lon: number): Promise<AirQualityData> {
  const url = new URL(OPEN_METEO.airQualityUrl);
  url.searchParams.set('latitude', lat.toString());
  url.searchParams.set('longitude', lon.toString());
  url.searchParams.set('current', 'us_aqi,pm2_5,pm10,us_aqi_pm2_5,us_aqi_pm10,us_aqi_o3,us_aqi_no2,us_aqi_so2,us_aqi_co');
  url.searchParams.set('hourly', 'us_aqi,pm2_5,pm10');
  url.searchParams.set('forecast_days', '2');
  url.searchParams.set('timezone', 'auto');

  const res = await fetch(url.toString(), { next: { revalidate: 600 } });
  if (!res.ok) {
    throw new Error(`Air Quality API error: ${res.status}`);
  }

  const raw = (await res.json()) as Record<string, unknown>;
  if (!raw.current || !raw.hourly) {
    throw new Error('Invalid air quality response structure');
  }

  return {
    current: raw.current as AirQualityData['current'],
    hourly: raw.hourly as AirQualityData['hourly'],
    timezone: (raw.timezone as string) ?? undefined,
  };
}
