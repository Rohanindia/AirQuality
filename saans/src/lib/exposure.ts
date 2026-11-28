import { MICROENVIRONMENT_FACTORS, DEFAULT_TIME_BUDGET } from './constants';

/** Configuration for exposure estimation */
export interface ExposureConfig {
  /** Hourly PM2.5 values (index 0 = midnight, length should be >= 24) */
  hourlyPm25: (number | null)[];
  /** Whether using N95 mask outdoors/commute */
  useN95: boolean;
  /** Whether running HEPA purifier indoors */
  usePurifier: boolean;
  /** Whether shifting outdoor time to cleanest window */
  shiftToCleanWindow: boolean;
  /** Best (cleanest) 2h window start hour (0-23) */
  bestWindowStart: number | null;
  /** Time budget overrides (hours) */
  timeBudget?: Partial<typeof DEFAULT_TIME_BUDGET>;
}

/**
 * Calculates the average PM2.5 for a given hour range.
 * Falls back to overall average if specific hours lack data.
 */
function avgPm25ForHours(hourly: (number | null)[], startHour: number, hours: number): number {
  const values: number[] = [];
  for (let i = startHour; i < startHour + hours && i < hourly.length; i++) {
    if (hourly[i] != null) values.push(hourly[i] as number);
  }
  if (values.length === 0) {
    const all = hourly.filter((v): v is number => v != null);
    return all.length > 0 ? all.reduce((a, b) => a + b, 0) / all.length : 0;
  }
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/**
 * Estimates daily PM2.5 exposure dose (arbitrary weighted units: µg/m³·hours).
 * Model: dose = Σ (hours × PM2.5(hour) × microenvironment_factor).
 *
 * @param config - Exposure configuration
 * @returns Object with baseline dose, modified dose, and percentage reduction
 *
 * @remarks
 * This is an illustrative educational estimate, not a precise exposure assessment.
 * Actual exposure depends on many factors not modeled here (activity level,
 * breathing rate, mask fit, purifier sizing, room sealing, infiltration rate, etc.).
 */
export function estimateExposure(config: ExposureConfig): {
  baselineDose: number;
  modifiedDose: number;
  reductionPercent: number;
} {
  const budget = { ...DEFAULT_TIME_BUDGET, ...config.timeBudget };
  const hourly = config.hourlyPm25;

  // Baseline: typical day without interventions
  const sleepPm25 = avgPm25ForHours(hourly, 22, 8);
  const indoorPm25 = avgPm25ForHours(hourly, 8, 10);
  const commutePm25 = (avgPm25ForHours(hourly, 8, 1) + avgPm25ForHours(hourly, 18, 1)) / 2;
  const defaultOutdoorPm25 = avgPm25ForHours(hourly, 10, 2);

  const baselineDose =
    budget.sleepIndoors * sleepPm25 * MICROENVIRONMENT_FACTORS.indoorsNaturalVentilation +
    budget.otherIndoors * indoorPm25 * MICROENVIRONMENT_FACTORS.indoorsNaturalVentilation +
    budget.commute * commutePm25 * MICROENVIRONMENT_FACTORS.outdoors +
    budget.outdoors * defaultOutdoorPm25 * MICROENVIRONMENT_FACTORS.outdoors;

  // Modified dose with interventions
  const indoorFactor = config.usePurifier
    ? MICROENVIRONMENT_FACTORS.indoorsWithPurifier
    : MICROENVIRONMENT_FACTORS.indoorsNaturalVentilation;

  const outdoorFactor = config.useN95
    ? MICROENVIRONMENT_FACTORS.outdoorsWithN95
    : MICROENVIRONMENT_FACTORS.outdoors;

  const commuteFactor = config.useN95
    ? MICROENVIRONMENT_FACTORS.outdoorsWithN95
    : MICROENVIRONMENT_FACTORS.outdoors;

  let modifiedOutdoorPm25 = defaultOutdoorPm25;
  if (config.shiftToCleanWindow && config.bestWindowStart != null) {
    modifiedOutdoorPm25 = avgPm25ForHours(hourly, config.bestWindowStart, 2);
  }

  const modifiedDose =
    budget.sleepIndoors * sleepPm25 * indoorFactor +
    budget.otherIndoors * indoorPm25 * indoorFactor +
    budget.commute * commutePm25 * commuteFactor +
    budget.outdoors * modifiedOutdoorPm25 * outdoorFactor;

  const reductionPercent = baselineDose > 0
    ? Math.round(((baselineDose - modifiedDose) / baselineDose) * 100)
    : 0;

  return {
    baselineDose: Math.round(baselineDose * 10) / 10,
    modifiedDose: Math.round(modifiedDose * 10) / 10,
    reductionPercent: Math.max(0, Math.min(100, reductionPercent)),
  };
}
