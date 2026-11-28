import { describe, it, expect } from 'vitest';
import { getAqiCategory, findBestWindow, findWorstWindow, getAdvisory, formatHour, getDominantPollutant } from '@/lib/aqi';

describe('getAqiCategory', () => {
  it('returns Good for 0', () => expect(getAqiCategory(0).label).toBe('Good'));
  it('returns Good for 50', () => expect(getAqiCategory(50).label).toBe('Good'));
  it('returns Moderate for 51', () => expect(getAqiCategory(51).label).toBe('Moderate'));
  it('returns Moderate for 100', () => expect(getAqiCategory(100).label).toBe('Moderate'));
  it('returns Unhealthy for Sensitive Groups for 101', () => expect(getAqiCategory(101).label).toBe('Unhealthy for Sensitive Groups'));
  it('returns Unhealthy for Sensitive Groups for 150', () => expect(getAqiCategory(150).label).toBe('Unhealthy for Sensitive Groups'));
  it('returns Unhealthy for 151', () => expect(getAqiCategory(151).label).toBe('Unhealthy'));
  it('returns Unhealthy for 200', () => expect(getAqiCategory(200).label).toBe('Unhealthy'));
  it('returns Very Unhealthy for 201', () => expect(getAqiCategory(201).label).toBe('Very Unhealthy'));
  it('returns Very Unhealthy for 300', () => expect(getAqiCategory(300).label).toBe('Very Unhealthy'));
  it('returns Hazardous for 301', () => expect(getAqiCategory(301).label).toBe('Hazardous'));
  it('returns Hazardous for 500', () => expect(getAqiCategory(500).label).toBe('Hazardous'));
  it('handles values above 500 as Hazardous', () => expect(getAqiCategory(999).label).toBe('Hazardous'));
  it('handles negative values as Good', () => expect(getAqiCategory(-10).label).toBe('Good'));
  it('rounds fractional values', () => expect(getAqiCategory(50.4).label).toBe('Good'));
  it('rounds up 50.6 to Moderate', () => expect(getAqiCategory(50.6).label).toBe('Moderate'));
});

describe('findBestWindow', () => {
  it('returns null for empty array', () => expect(findBestWindow([])).toBeNull());
  it('returns null for all-null array', () => expect(findBestWindow(new Array(24).fill(null))).toBeNull());

  it('finds the lowest 2h window in daytime range', () => {
    // Array of 24 hours: spike at hour 10, low at hour 14
    const hourly = new Array(24).fill(150);
    hourly[14] = 50;
    hourly[15] = 60;
    const result = findBestWindow(hourly);
    expect(result).not.toBeNull();
    expect(result?.startHour).toBe(14);
    expect(result?.avgAqi).toBe(55);
  });

  it('only considers daytime hours 6-18', () => {
    // Very low values only at hour 2 (nighttime)
    const hourly = new Array(24).fill(200);
    hourly[2] = 10;
    hourly[3] = 10;
    hourly[8] = 80;
    hourly[9] = 90;
    const result = findBestWindow(hourly);
    expect(result?.startHour).toBe(8);
  });

  it('handles partial null data', () => {
    const hourly = new Array(24).fill(null) as (number | null)[];
    hourly[10] = 100;
    hourly[11] = 120;
    const result = findBestWindow(hourly);
    expect(result?.startHour).toBe(10);
    expect(result?.avgAqi).toBe(110);
  });
});

describe('findWorstWindow', () => {
  it('finds the highest 2h window', () => {
    const hourly = new Array(24).fill(50);
    hourly[12] = 300;
    hourly[13] = 280;
    const result = findWorstWindow(hourly);
    expect(result?.startHour).toBe(12);
    expect(result?.avgAqi).toBe(290);
  });

  it('returns null for empty array', () => expect(findWorstWindow([])).toBeNull());
});

describe('getAdvisory', () => {
  it('gives positive message for Good AQI', () => {
    expect(getAdvisory(25, false)).toContain('good');
  });

  it('is stricter for Moderate AQI with sensitive member', () => {
    const withSensitive = getAdvisory(75, true);
    const without = getAdvisory(75, false);
    expect(withSensitive).not.toBe(without);
  });

  it('recommends N95 for Unhealthy', () => {
    expect(getAdvisory(175, false)).toContain('N95');
  });

  it('recommends staying indoors for Hazardous', () => {
    expect(getAdvisory(400, false)).toContain('indoors');
  });
});

describe('formatHour', () => {
  it('formats midnight as 12 AM', () => expect(formatHour(0)).toBe('12 AM'));
  it('formats noon as 12 PM', () => expect(formatHour(12)).toBe('12 PM'));
  it('formats 6 AM correctly', () => expect(formatHour(6)).toBe('6 AM'));
  it('formats 18 as 6 PM', () => expect(formatHour(18)).toBe('6 PM'));
  it('formats 24 as 12 AM', () => expect(formatHour(24)).toBe('12 AM'));
});

describe('getDominantPollutant', () => {
  it('returns PM2.5 when it is highest', () => {
    expect(getDominantPollutant({ us_aqi_pm2_5: 180, us_aqi_pm10: 50, us_aqi_o3: 30 })).toBe('PM2.5');
  });
  it('returns Ozone when it is highest', () => {
    expect(getDominantPollutant({ us_aqi_pm2_5: 50, us_aqi_o3: 150 })).toBe('Ozone (O₃)');
  });
  it('falls back to PM2.5 for empty object', () => {
    expect(getDominantPollutant({})).toBe('PM2.5');
  });
});
