'use client';

import { useMemo, useState } from 'react';
import { calculateCommuteSavings, getGreenerAlternatives } from '@/lib/emissions';
import { COMMUTE_LABELS, EMISSION_FACTORS } from '@/lib/constants';
import type { Profile } from '@/lib/schemas';

interface CommuteCalculatorProps {
  profile: Profile;
}

export default function CommuteCalculator({ profile }: CommuteCalculatorProps) {
  const alternatives = useMemo(() => getGreenerAlternatives(profile.commuteMode), [profile.commuteMode]);
  const [selectedAlt, setSelectedAlt] = useState(alternatives[0] ?? 'metro');
  const [showCalc, setShowCalc] = useState(false);

  const savings = useMemo(() => calculateCommuteSavings(
    profile.commuteMode,
    selectedAlt,
    profile.commuteKm,
    profile.commuteDaysPerWeek,
  ), [profile.commuteMode, profile.commuteKm, profile.commuteDaysPerWeek, selectedAlt]);

  if (profile.commuteMode === 'work-from-home' || profile.commuteMode === 'walk' || profile.commuteMode === 'cycle') {
    return (
      <div className="rounded-xl bg-green-50 p-4 text-sm text-green-800 dark:bg-green-950 dark:text-green-200">
        🌿 Your commute mode ({COMMUTE_LABELS[profile.commuteMode]}) already has zero or near-zero emissions. Great choice!
      </div>
    );
  }

  if (alternatives.length === 0) return null;

  const currentFactor = EMISSION_FACTORS[profile.commuteMode] ?? 0;

  return (
    <section aria-label="Commute emissions calculator" className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-semibold">Commute CO₂ Savings</h2>
          <p className="text-xs text-[var(--color-muted)] mt-0.5">
            Current: {COMMUTE_LABELS[profile.commuteMode]} ({currentFactor} kg CO₂e / km)
          </p>
        </div>
        <span className="rounded-full bg-amber-100 px-2 py-1 text-xs font-medium text-amber-800 dark:bg-amber-900 dark:text-amber-200 shrink-0">
          Estimate
        </span>
      </div>

      <div className="mt-4">
        <label htmlFor="alt-mode-select" className="block text-sm font-medium mb-1">
          Switch to
        </label>
        <select
          id="alt-mode-select"
          value={selectedAlt}
          onChange={e => setSelectedAlt(e.target.value)}
          className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-3 text-sm focus:border-[var(--color-primary)] focus:outline-none"
        >
          {alternatives.map(mode => (
            <option key={mode} value={mode}>
              {COMMUTE_LABELS[mode] ?? mode} ({EMISSION_FACTORS[mode] ?? 0} kg CO₂e / km)
            </option>
          ))}
        </select>
      </div>

      {/* Savings display */}
      {savings.weeklyKgCO2e > 0 ? (
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-green-50 p-3 dark:bg-green-950">
            <p className="text-xs text-green-700 dark:text-green-300">Weekly saving</p>
            <p className="text-2xl font-bold text-green-900 dark:text-green-100">
              {savings.weeklyKgCO2e} kg
            </p>
            <p className="text-xs text-green-700 dark:text-green-300">CO₂e</p>
          </div>
          <div className="rounded-xl bg-blue-50 p-3 dark:bg-blue-950">
            <p className="text-xs text-blue-700 dark:text-blue-300">Annual saving</p>
            <p className="text-2xl font-bold text-blue-900 dark:text-blue-100">
              {savings.annualKgCO2e} kg
            </p>
            <p className="text-xs text-blue-700 dark:text-blue-300">CO₂e / year</p>
          </div>
        </div>
      ) : (
        <p className="mt-3 text-sm text-[var(--color-muted)]">
          No emissions saving (both modes have similar factors).
        </p>
      )}

      {/* How calculated */}
      <button
        onClick={() => setShowCalc(c => !c)}
        className="mt-4 text-xs text-[var(--color-primary)] underline hover:no-underline focus-visible:outline-2"
        aria-expanded={showCalc}
        aria-controls="commute-calc-details"
      >
        {showCalc ? 'Hide' : 'How is this calculated?'}
      </button>
      {showCalc && (
        <div id="commute-calc-details" className="mt-3 rounded-xl bg-[var(--color-background)] p-3 text-xs text-[var(--color-muted)] space-y-1">
          <p className="font-semibold text-[var(--color-foreground)]">Calculation method</p>
          <p>Formula: savings = km × 2 (round trip) × days/week × (current factor − new factor)</p>
          <p>Your commute: {profile.commuteKm} km × 2 × {profile.commuteDaysPerWeek} days × ({savings.currentFactor} − {savings.newFactor}) = {savings.weeklyKgCO2e} kg/week</p>
          <p>Annual = weekly × 52 weeks</p>
          <p className="font-medium text-amber-700 dark:text-amber-300">
            Factors are approximate averages. Actual values depend on vehicle age, occupancy, traffic, and driving conditions.
          </p>
        </div>
      )}
    </section>
  );
}
