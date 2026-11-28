'use client';

import { useMemo, useState } from 'react';
import { estimateExposure } from '@/lib/exposure';
import { findBestWindow } from '@/lib/aqi';

interface ImpactSimulatorProps {
  hourlyPm25: (number | null)[];
}

/**
 * Interactive what-if exposure simulator.
 * All calculations are deterministic and labelled as estimates with assumptions shown.
 */
export default function ImpactSimulator({ hourlyPm25 }: ImpactSimulatorProps) {
  const [useN95, setUseN95] = useState(false);
  const [usePurifier, setUsePurifier] = useState(false);
  const [shiftToCleanWindow, setShiftToCleanWindow] = useState(false);
  const [showAssumptions, setShowAssumptions] = useState(false);

  const bestWindow = useMemo(() => findBestWindow(hourlyPm25), [hourlyPm25]);

  const result = useMemo(() => estimateExposure({
    hourlyPm25,
    useN95,
    usePurifier,
    shiftToCleanWindow,
    bestWindowStart: bestWindow?.startHour ?? null,
  }), [hourlyPm25, useN95, usePurifier, shiftToCleanWindow, bestWindow]);

  const barWidth = Math.max(0, Math.min(100, 100 - result.reductionPercent));

  return (
    <section
      aria-label="Personal PM2.5 exposure simulator"
      className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-semibold">Impact of Your Choices</h2>
          <p className="text-xs text-[var(--color-muted)] mt-0.5">
            Estimated PM2.5 exposure — toggle actions to see your reduction
          </p>
        </div>
        <span className="rounded-full bg-amber-100 px-2 py-1 text-xs font-medium text-amber-800 dark:bg-amber-900 dark:text-amber-200 shrink-0">
          Estimate
        </span>
      </div>

      {/* Toggles */}
      <fieldset className="mt-4 space-y-3">
        <legend className="text-sm font-medium">What-if toggles</legend>
        {[
          { id: 'toggle-n95', label: 'Wear N95 mask outdoors & commuting', value: useN95, set: setUseN95 },
          { id: 'toggle-purifier', label: 'Run HEPA purifier indoors', value: usePurifier, set: setUsePurifier },
          {
            id: 'toggle-window',
            label: `Shift outdoor time to cleanest window${bestWindow ? ` (${bestWindow.startHour}:00–${bestWindow.startHour + 2}:00, AQI ${bestWindow.avgAqi})` : ''}`,
            value: shiftToCleanWindow,
            set: setShiftToCleanWindow,
          },
        ].map(({ id, label, value, set }) => (
          <label key={id} className="flex cursor-pointer items-center gap-3">
            <input
              id={id}
              type="checkbox"
              checked={value}
              onChange={e => set(e.target.checked)}
              className="h-5 w-5 rounded accent-[var(--color-primary)]"
            />
            <span className="text-sm">{label}</span>
          </label>
        ))}
      </fieldset>

      {/* Result bar */}
      <div className="mt-5">
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-medium">Today&apos;s estimated exposure</span>
          <span className="text-2xl font-bold text-green-600 dark:text-green-400" aria-live="polite">
            −{result.reductionPercent}%
          </span>
        </div>
        <div
          className="mt-2 h-4 w-full overflow-hidden rounded-full bg-[var(--color-border)]"
          role="meter"
          aria-valuenow={barWidth}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${barWidth}% of baseline exposure`}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-green-400 to-blue-500 transition-all duration-500"
            style={{ width: `${barWidth}%` }}
          />
        </div>
        <p className="mt-1 text-xs text-[var(--color-muted)]">
          Modified dose: {result.modifiedDose} vs baseline: {result.baselineDose} µg/m³·h
        </p>
      </div>

      {/* Assumptions toggle */}
      <button
        onClick={() => setShowAssumptions(a => !a)}
        className="mt-4 text-xs text-[var(--color-primary)] underline hover:no-underline focus-visible:outline-2"
        aria-expanded={showAssumptions}
        aria-controls="exposure-assumptions"
      >
        {showAssumptions ? 'Hide' : 'Show'} model assumptions
      </button>

      {showAssumptions && (
        <div id="exposure-assumptions" className="mt-3 rounded-xl bg-[var(--color-background)] p-3 text-xs text-[var(--color-muted)] space-y-1">
          <p className="font-semibold text-[var(--color-foreground)]">Model assumptions (illustrative)</p>
          <p>Default day: 8h sleep + 12h other time indoors, 2h commute, 2h outdoors</p>
          <p>Microenvironment factors: outdoors = 1.0, indoors (natural ventilation) = 0.6, indoors with HEPA purifier = 0.25, outdoors with N95 = 0.3</p>
          <p>Actual exposure depends on activity, breathing rate, mask fit, purifier sizing, and room sealing — not modelled here.</p>
          <p>Not a substitute for professional health or occupational hygiene assessment.</p>
        </div>
      )}
    </section>
  );
}
