'use client';

import { useState, useMemo } from 'react';
import { getAqiCategory, formatHour } from '@/lib/aqi';

interface HourlyChartProps {
  hourlyAqi: (number | null)[];
  hourlyTimes: string[];
}

const CHART_HEIGHT = 160;
const CHART_WIDTH = 800;
const PADDING = { top: 16, right: 16, bottom: 32, left: 48 };
const INNER_WIDTH = CHART_WIDTH - PADDING.left - PADDING.right;
const INNER_HEIGHT = CHART_HEIGHT - PADDING.top - PADDING.bottom;

export default function HourlyChart({ hourlyAqi, hourlyTimes }: HourlyChartProps) {
  const [showTable, setShowTable] = useState(false);

  const validPoints = useMemo(() => {
    // Take first 48 hours
    const slice = hourlyAqi.slice(0, 48);
    return slice.map((v, i) => ({ index: i, value: v, time: hourlyTimes[i] ?? '' }));
  }, [hourlyAqi, hourlyTimes]);

  const maxAqi = useMemo(() => {
    const vals = validPoints.map(p => p.value).filter((v): v is number => v != null);
    return Math.max(300, ...vals);
  }, [validPoints]);

  const toX = (i: number) => PADDING.left + (i / (validPoints.length - 1)) * INNER_WIDTH;
  const toY = (v: number) => PADDING.top + INNER_HEIGHT - (v / maxAqi) * INNER_HEIGHT;

  // Build SVG path from non-null segments
  const pathD = useMemo(() => {
    const parts: string[] = [];
    let inSegment = false;
    for (let i = 0; i < validPoints.length; i++) {
      const p = validPoints[i];
      if (p.value == null) {
        inSegment = false;
        continue;
      }
      const x = toX(i);
      const y = toY(p.value);
      if (!inSegment) {
        parts.push(`M ${x} ${y}`);
        inSegment = true;
      } else {
        parts.push(`L ${x} ${y}`);
      }
    }
    return parts.join(' ');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [validPoints, maxAqi]);

  // Area fill path (closed)
  const areaD = useMemo(() => {
    if (!pathD) return '';
    const firstValid = validPoints.find(p => p.value != null);
    const lastValid = [...validPoints].reverse().find(p => p.value != null);
    if (!firstValid || !lastValid) return '';
    const bottom = PADDING.top + INNER_HEIGHT;
    return `${pathD} L ${toX(lastValid.index)} ${bottom} L ${toX(firstValid.index)} ${bottom} Z`;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathD, validPoints]);

  // AQI zone bands (background colour stripes)
  const bands = [
    { min: 0, max: 50, color: '#22c55e22' },
    { min: 51, max: 100, color: '#eab30822' },
    { min: 101, max: 150, color: '#f9731622' },
    { min: 151, max: 200, color: '#ef444422' },
    { min: 201, max: 300, color: '#8b5cf622' },
  ];

  // Tick labels: every 6 hours
  const tickHours = [0, 6, 12, 18, 24, 30, 36, 42, 48].filter(h => h < validPoints.length);

  const ariaLabel = `48-hour AQI forecast chart. Values range from ${Math.min(...validPoints.map(p => p.value ?? maxAqi))} to ${Math.max(...validPoints.map(p => p.value ?? 0))} AQI.`;

  return (
    <section aria-label="48-hour AQI forecast" className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">48-Hour AQI Forecast</h2>
        <button
          onClick={() => setShowTable(t => !t)}
          className="rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--color-primary)] hover:bg-[var(--color-border)] focus-visible:outline-2"
          aria-expanded={showTable}
          aria-controls="aqi-data-table"
        >
          {showTable ? 'Show chart' : 'Show data table'}
        </button>
      </div>

      {!showTable ? (
        <div className="mt-3 overflow-x-auto">
          <svg
            width="100%"
            viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
            role="img"
            aria-label={ariaLabel}
            className="min-w-[320px]"
          >
            <title>48-hour AQI forecast</title>
            {/* Zone bands */}
            {bands.map(band => {
              const y1 = Math.max(PADDING.top, toY(Math.min(band.max, maxAqi)));
              const y2 = Math.min(PADDING.top + INNER_HEIGHT, toY(band.min));
              if (y1 >= y2) return null;
              return (
                <rect
                  key={band.min}
                  x={PADDING.left}
                  y={y1}
                  width={INNER_WIDTH}
                  height={y2 - y1}
                  fill={band.color}
                />
              );
            })}
            {/* Grid lines */}
            {[50, 100, 150, 200].filter(v => v <= maxAqi).map(v => (
              <g key={v}>
                <line
                  x1={PADDING.left}
                  y1={toY(v)}
                  x2={PADDING.left + INNER_WIDTH}
                  y2={toY(v)}
                  stroke="var(--color-border)"
                  strokeWidth="1"
                  strokeDasharray="4,4"
                />
                <text
                  x={PADDING.left - 6}
                  y={toY(v) + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="var(--color-muted)"
                >
                  {v}
                </text>
              </g>
            ))}
            {/* Area fill */}
            {areaD && (
              <path d={areaD} fill="var(--color-primary)" opacity="0.15" />
            )}
            {/* Line */}
            {pathD && (
              <path
                d={pathD}
                fill="none"
                stroke="var(--color-primary)"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )}
            {/* X-axis ticks */}
            {tickHours.map(h => (
              <text
                key={h}
                x={toX(h)}
                y={CHART_HEIGHT - 4}
                textAnchor="middle"
                fontSize="10"
                fill="var(--color-muted)"
              >
                {h < 24 ? `${formatHour(h)}` : `+${h - 24}h`}
              </text>
            ))}
            {/* Y-axis label */}
            <text
              x={12}
              y={PADDING.top + INNER_HEIGHT / 2}
              textAnchor="middle"
              fontSize="10"
              fill="var(--color-muted)"
              transform={`rotate(-90, 12, ${PADDING.top + INNER_HEIGHT / 2})`}
            >
              AQI
            </text>
          </svg>
        </div>
      ) : (
        <div className="mt-3 overflow-x-auto" id="aqi-data-table">
          <table className="w-full text-sm" aria-label="Hourly AQI data">
            <caption className="sr-only">48-hour hourly AQI forecast data</caption>
            <thead>
              <tr>
                <th scope="col" className="py-2 pr-4 text-left font-medium text-[var(--color-muted)]">Time</th>
                <th scope="col" className="py-2 pr-4 text-left font-medium text-[var(--color-muted)]">AQI</th>
                <th scope="col" className="py-2 text-left font-medium text-[var(--color-muted)]">Category</th>
              </tr>
            </thead>
            <tbody>
              {validPoints.map(({ index, value, time }) => {
                const cat = value != null ? getAqiCategory(value) : null;
                return (
                  <tr key={index} className="border-t border-[var(--color-border)]">
                    <td className="py-1.5 pr-4 tabular-nums text-[var(--color-muted)]">
                      {time ? new Date(time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : `Hour ${index}`}
                    </td>
                    <td className="py-1.5 pr-4 font-semibold tabular-nums">
                      {value ?? '—'}
                    </td>
                    <td className="py-1.5">
                      {cat ? (
                        <span
                          className="inline-block rounded-full px-2 py-0.5 text-xs font-medium"
                          style={{ backgroundColor: cat.color, color: cat.textColor }}
                        >
                          {cat.label}
                        </span>
                      ) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
