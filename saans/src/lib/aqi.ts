import { AQI_CATEGORIES, type AqiCategory } from './constants';

/**
 * Returns the AQI category for a given AQI value.
 * @param aqi - US AQI value (0-500+)
 * @returns The matching AQI category
 */
export function getAqiCategory(aqi: number): AqiCategory {
  const clamped = Math.max(0, Math.round(aqi));
  const category = AQI_CATEGORIES.find(c => clamped >= c.min && clamped <= c.max);
  return category ?? AQI_CATEGORIES[AQI_CATEGORIES.length - 1];
}

/**
 * Returns the AQI icon SVG path data for a given category label.
 * Uses distinct shapes so meaning is never conveyed by color alone.
 */
export function getAqiIcon(label: string): string {
  switch (label) {
    case 'Good':
      return 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1 15l-5-5 1.41-1.41L11 14.17l7.59-7.59L20 8l-9 9z';
    case 'Moderate':
      return 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z';
    case 'Unhealthy for Sensitive Groups':
      return 'M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z';
    case 'Unhealthy':
      return 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z';
    case 'Very Unhealthy':
      return 'M12 2L1 21h22L12 2zm0 3.5L19.5 19h-15L12 5.5zM11 10v4h2v-4h-2zm0 6v2h2v-2h-2z';
    case 'Hazardous':
      return 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z';
    default:
      return 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z';
  }
}

/**
 * Returns a one-line advisory for the current AQI level.
 */
export function getAdvisory(aqi: number, hasSensitive: boolean): string {
  const cat = getAqiCategory(aqi);
  if (cat.label === 'Good') {
    return 'Air quality is good. A great time to open windows and exercise outdoors.';
  }
  if (cat.label === 'Moderate') {
    return hasSensitive
      ? 'Air quality is acceptable. Sensitive individuals should consider reducing prolonged outdoor exertion.'
      : 'Air quality is acceptable for most people. Enjoy your day.';
  }
  if (cat.label === 'Unhealthy for Sensitive Groups') {
    return hasSensitive
      ? 'Sensitive groups should avoid prolonged outdoor exertion. Keep windows closed.'
      : 'Consider reducing prolonged outdoor exertion. Sensitive groups should stay indoors.';
  }
  if (cat.label === 'Unhealthy') {
    return 'Everyone should reduce outdoor exertion. Use an N95 mask if going outside. Keep windows closed.';
  }
  if (cat.label === 'Very Unhealthy') {
    return 'Avoid outdoor activity. Run air purifiers indoors. Use a well-fitted N95 mask if you must go outside.';
  }
  return 'Emergency conditions. Stay indoors with air purifier running. Seal windows. Only go outside with N95 if absolutely necessary.';
}

/**
 * Finds the cleanest 2-hour daytime window (06:00–20:00 local time) from hourly AQI data.
 * @param hourlyAqi - Array of hourly AQI values (index 0 = midnight)
 * @returns Object with start hour and average AQI, or null if no valid data
 */
export function findBestWindow(hourlyAqi: (number | null)[]): { startHour: number; avgAqi: number } | null {
  let bestStart = -1;
  let bestAvg = Infinity;

  for (let h = 6; h <= 18; h++) {
    const v1 = hourlyAqi[h];
    const v2 = hourlyAqi[h + 1];
    if (v1 == null || v2 == null) continue;
    const avg = (v1 + v2) / 2;
    if (avg < bestAvg) {
      bestAvg = avg;
      bestStart = h;
    }
  }

  if (bestStart === -1) return null;
  return { startHour: bestStart, avgAqi: Math.round(bestAvg) };
}

/**
 * Finds the worst 2-hour daytime window (06:00–20:00 local time) from hourly AQI data.
 */
export function findWorstWindow(hourlyAqi: (number | null)[]): { startHour: number; avgAqi: number } | null {
  let worstStart = -1;
  let worstAvg = -Infinity;

  for (let h = 6; h <= 18; h++) {
    const v1 = hourlyAqi[h];
    const v2 = hourlyAqi[h + 1];
    if (v1 == null || v2 == null) continue;
    const avg = (v1 + v2) / 2;
    if (avg > worstAvg) {
      worstAvg = avg;
      worstStart = h;
    }
  }

  if (worstStart === -1) return null;
  return { startHour: worstStart, avgAqi: Math.round(worstAvg) };
}

/**
 * Formats an hour number to a 12-hour time string.
 * @param hour - Hour (0-23)
 */
export function formatHour(hour: number): string {
  if (hour === 0 || hour === 24) return '12 AM';
  if (hour === 12) return '12 PM';
  if (hour < 12) return `${hour} AM`;
  return `${hour - 12} PM`;
}

/**
 * Determines the dominant pollutant from sub-index values.
 */
export function getDominantPollutant(subIndices: Record<string, number | null | undefined>): string {
  let maxKey = 'us_aqi_pm2_5';
  let maxVal = -1;
  const labels: Record<string, string> = {
    us_aqi_pm2_5: 'PM2.5',
    us_aqi_pm10: 'PM10',
    us_aqi_o3: 'Ozone (O₃)',
    us_aqi_no2: 'NO₂',
    us_aqi_so2: 'SO₂',
    us_aqi_co: 'CO',
  };
  for (const [key, val] of Object.entries(subIndices)) {
    if (val != null && val > maxVal && key in labels) {
      maxVal = val;
      maxKey = key;
    }
  }
  return labels[maxKey] ?? 'PM2.5';
}
