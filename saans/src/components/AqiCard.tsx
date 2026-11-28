'use client';

import { useMemo } from 'react';
import { getAqiCategory, getAqiIcon, getAdvisory, findBestWindow, findWorstWindow, formatHour, getDominantPollutant } from '@/lib/aqi';
import type { AirQualityData } from '@/lib/schemas';

interface AqiCardProps {
  data: AirQualityData;
  locationName: string;
}

function formatUpdatedTime(isoTime: string): string {
  try {
    const date = new Date(isoTime);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return isoTime;
  }
}

export default function AqiCard({ data, locationName }: AqiCardProps) {
  const aqi = data.current.us_aqi ?? 0;
  const category = useMemo(() => getAqiCategory(aqi), [aqi]);
  const iconPath = useMemo(() => getAqiIcon(category.label), [category.label]);
  const advisory = useMemo(() => getAdvisory(aqi, false), [aqi]);
  const bestWindow = useMemo(() => findBestWindow(data.hourly.us_aqi), [data.hourly.us_aqi]);
  const worstWindow = useMemo(() => findWorstWindow(data.hourly.us_aqi), [data.hourly.us_aqi]);
  const dominantPollutant = useMemo(() => getDominantPollutant({
    us_aqi_pm2_5: data.current.us_aqi_pm2_5,
    us_aqi_pm10: data.current.us_aqi_pm10,
    us_aqi_o3: data.current.us_aqi_o3,
    us_aqi_no2: data.current.us_aqi_no2,
    us_aqi_so2: data.current.us_aqi_so2,
    us_aqi_co: data.current.us_aqi_co,
  }), [data.current]);

  return (
    <section
      aria-label={`Air Quality Index for ${locationName}`}
      className="relative overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 shadow-sm"
      style={{ borderTopWidth: '4px', borderTopColor: category.color }}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        {/* AQI Value + Category */}
        <div className="flex items-center gap-4">
          <div
            className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl shadow-md"
            style={{ backgroundColor: category.color }}
            aria-hidden="true"
          >
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d={iconPath} fill="white" />
            </svg>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span
                className="text-5xl font-bold tracking-tight tabular-nums"
                aria-label={`AQI ${aqi}`}
              >
                {aqi}
              </span>
              <span className="text-sm font-medium text-[var(--color-muted)]">US AQI</span>
            </div>
            <div
              className="mt-1.5 inline-block rounded-full px-3 py-0.5 text-xs font-semibold tracking-wide"
              style={{ backgroundColor: category.color, color: category.textColor }}
            >
              {category.label}
            </div>
          </div>
        </div>

        {/* Location + Time */}
        <div className="text-left sm:text-right">
          <p className="text-base font-semibold">{locationName}</p>
          <p className="text-sm text-[var(--color-muted)]">
            Updated {formatUpdatedTime(data.current.time)}
          </p>
          <p className="mt-1 inline-block rounded-md bg-[var(--color-background)] px-2 py-0.5 text-xs text-[var(--color-muted)] border border-[var(--color-border)]">
            Modelled data (CAMS)
          </p>
        </div>
      </div>

      {/* Advisory */}
      <div
        aria-live="polite"
        className="mt-5 rounded-xl px-4 py-3 text-sm leading-relaxed"
        style={{ backgroundColor: `${category.color}18`, borderLeft: `4px solid ${category.color}` }}
      >
        {advisory}
      </div>

      {/* Pollutant Stats */}
      <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'PM2.5', value: data.current.pm2_5, unit: 'µg/m³' },
          { label: 'PM10', value: data.current.pm10, unit: 'µg/m³' },
          { label: 'Dominant', value: dominantPollutant, unit: '' },
          { label: 'Category', value: category.description, unit: '' },
        ].map(({ label, value, unit }) => (
          <div
            key={label}
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] p-3.5"
          >
            <dt className="text-xs font-medium text-[var(--color-muted)]">{label}</dt>
            <dd className="mt-1 text-sm font-semibold">
              {value != null ? `${value}${unit ? ' ' + unit : ''}` : '—'}
            </dd>
          </div>
        ))}
      </dl>

      {/* Best/Worst Windows */}
      {(bestWindow || worstWindow) && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {bestWindow && (
            <div className="rounded-xl border border-green-500/20 bg-green-50 p-3.5 dark:bg-green-950/60">
              <p className="text-xs font-semibold text-green-700 dark:text-green-300">
                ✓ Best time to air out / exercise
              </p>
              <p className="mt-1 text-sm font-bold text-green-900 dark:text-green-100">
                {formatHour(bestWindow.startHour)} – {formatHour(bestWindow.startHour + 2)}
              </p>
              <p className="text-xs text-green-700 dark:text-green-300">
                Avg AQI {bestWindow.avgAqi}
              </p>
            </div>
          )}
          {worstWindow && (
            <div className="rounded-xl border border-red-500/20 bg-red-50 p-3.5 dark:bg-red-950/60">
              <p className="text-xs font-semibold text-red-700 dark:text-red-300">
                ✗ Worst window — stay indoors
              </p>
              <p className="mt-1 text-sm font-bold text-red-900 dark:text-red-100">
                {formatHour(worstWindow.startHour)} – {formatHour(worstWindow.startHour + 2)}
              </p>
              <p className="text-xs text-red-700 dark:text-red-300">
                Avg AQI {worstWindow.avgAqi}
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
