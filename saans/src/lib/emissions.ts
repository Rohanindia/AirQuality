import { EMISSION_FACTORS } from './constants';

/**
 * Calculates weekly CO2e savings from switching commute modes.
 *
 * Formula: savings = km × 2 (round trip) × days × (currentFactor − newFactor)
 *
 * @param currentMode - Current commute mode key
 * @param newMode - Proposed alternative mode key
 * @param km - One-way commute distance in km
 * @param daysPerWeek - Number of commute days per week
 * @returns Object with weekly and annual savings in kg CO2e, and factors used
 *
 * @remarks
 * Emission factors are approximate averages. Actual emissions depend on
 * vehicle age, fuel type, occupancy, traffic, and driving style.
 */
export function calculateCommuteSavings(
  currentMode: string,
  newMode: string,
  km: number,
  daysPerWeek: number,
): {
  weeklyKgCO2e: number;
  annualKgCO2e: number;
  currentFactor: number;
  newFactor: number;
} {
  const currentFactor = EMISSION_FACTORS[currentMode] ?? 0;
  const newFactor = EMISSION_FACTORS[newMode] ?? 0;

  const dailyKm = km * 2;
  const weeklyKgCO2e = Math.round(dailyKm * daysPerWeek * (currentFactor - newFactor) * 100) / 100;
  const annualKgCO2e = Math.round(weeklyKgCO2e * 52 * 100) / 100;

  return {
    weeklyKgCO2e: Math.max(0, weeklyKgCO2e),
    annualKgCO2e: Math.max(0, annualKgCO2e),
    currentFactor,
    newFactor,
  };
}

/**
 * Returns all commute modes that would reduce emissions compared to the current mode.
 */
export function getGreenerAlternatives(currentMode: string): string[] {
  const currentFactor = EMISSION_FACTORS[currentMode] ?? 0;
  return Object.entries(EMISSION_FACTORS)
    .filter(([mode, factor]) => factor < currentFactor && mode !== currentMode)
    .sort((a, b) => a[1] - b[1])
    .map(([mode]) => mode);
}
