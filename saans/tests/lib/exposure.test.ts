import { describe, it, expect } from 'vitest';
import { estimateExposure } from '@/lib/exposure';

const flatPm25 = new Array(48).fill(100) as number[];
const cleanMorning = [...flatPm25];
// Make hours 8-9 clean (best window)
cleanMorning[8] = 20;
cleanMorning[9] = 20;

describe('estimateExposure — baseline', () => {
  it('returns positive baseline dose for PM2.5 of 100', () => {
    const result = estimateExposure({
      hourlyPm25: flatPm25,
      useN95: false,
      usePurifier: false,
      shiftToCleanWindow: false,
      bestWindowStart: null,
    });
    expect(result.baselineDose).toBeGreaterThan(0);
    expect(result.reductionPercent).toBe(0);
  });

  it('returns zero dose for all-zero PM2.5', () => {
    const result = estimateExposure({
      hourlyPm25: new Array(48).fill(0),
      useN95: false,
      usePurifier: false,
      shiftToCleanWindow: false,
      bestWindowStart: null,
    });
    expect(result.baselineDose).toBe(0);
    expect(result.reductionPercent).toBe(0);
  });
});

describe('estimateExposure — interventions are monotonically beneficial', () => {
  const base = estimateExposure({ hourlyPm25: flatPm25, useN95: false, usePurifier: false, shiftToCleanWindow: false, bestWindowStart: 8 });
  const withN95 = estimateExposure({ hourlyPm25: flatPm25, useN95: true, usePurifier: false, shiftToCleanWindow: false, bestWindowStart: 8 });
  const withPurifier = estimateExposure({ hourlyPm25: flatPm25, useN95: false, usePurifier: true, shiftToCleanWindow: false, bestWindowStart: 8 });
  const withBoth = estimateExposure({ hourlyPm25: flatPm25, useN95: true, usePurifier: true, shiftToCleanWindow: false, bestWindowStart: 8 });
  const withAll = estimateExposure({ hourlyPm25: flatPm25, useN95: true, usePurifier: true, shiftToCleanWindow: true, bestWindowStart: 8 });

  it('N95 reduces dose vs baseline', () => expect(withN95.modifiedDose).toBeLessThan(base.baselineDose));
  it('Purifier reduces dose vs baseline', () => expect(withPurifier.modifiedDose).toBeLessThan(base.baselineDose));
  it('Both interventions reduce dose more than either alone', () => {
    expect(withBoth.modifiedDose).toBeLessThan(withN95.modifiedDose);
    expect(withBoth.modifiedDose).toBeLessThan(withPurifier.modifiedDose);
  });
  it('All three interventions give max reduction', () => expect(withAll.modifiedDose).toBeLessThanOrEqual(withBoth.modifiedDose));
  it('reductionPercent is bounded 0-100', () => {
    expect(withAll.reductionPercent).toBeGreaterThanOrEqual(0);
    expect(withAll.reductionPercent).toBeLessThanOrEqual(100);
  });
});

describe('estimateExposure — edge cases', () => {
  it('handles empty array gracefully', () => {
    const result = estimateExposure({
      hourlyPm25: [],
      useN95: true,
      usePurifier: true,
      shiftToCleanWindow: true,
      bestWindowStart: 8,
    });
    expect(result.baselineDose).toBe(0);
    expect(result.reductionPercent).toBe(0);
  });

  it('handles all-null array gracefully', () => {
    const result = estimateExposure({
      hourlyPm25: new Array(24).fill(null),
      useN95: false,
      usePurifier: false,
      shiftToCleanWindow: false,
      bestWindowStart: null,
    });
    expect(result.baselineDose).toBe(0);
  });

  it('shifting to clean window with clean hours reduces exposure', () => {
    const hourly = new Array(48).fill(200) as number[];
    hourly[8] = 10;
    hourly[9] = 10;
    const withShift = estimateExposure({ hourlyPm25: hourly, useN95: false, usePurifier: false, shiftToCleanWindow: true, bestWindowStart: 8 });
    const withoutShift = estimateExposure({ hourlyPm25: hourly, useN95: false, usePurifier: false, shiftToCleanWindow: false, bestWindowStart: 8 });
    expect(withShift.modifiedDose).toBeLessThan(withoutShift.modifiedDose);
  });
});
