import { describe, it, expect } from 'vitest';
import { calculateCommuteSavings, getGreenerAlternatives } from '@/lib/emissions';

describe('calculateCommuteSavings', () => {
  it('car to metro saves significant CO2e', () => {
    const result = calculateCommuteSavings('car', 'metro', 10, 5);
    // 10km * 2 * 5days * (0.17 - 0.03) = 14 kg/week
    expect(result.weeklyKgCO2e).toBeCloseTo(14, 1);
    expect(result.annualKgCO2e).toBeCloseTo(14 * 52, 0);
  });

  it('car to cycle saves maximum (zero new factor)', () => {
    const result = calculateCommuteSavings('car', 'cycle', 5, 5);
    // 5 * 2 * 5 * (0.17 - 0) = 8.5
    expect(result.weeklyKgCO2e).toBeCloseTo(8.5, 1);
  });

  it('metro to cycle returns near-zero savings', () => {
    const result = calculateCommuteSavings('metro', 'cycle', 10, 5);
    // (0.03 - 0) = 0.03 → still positive
    expect(result.weeklyKgCO2e).toBeGreaterThanOrEqual(0);
  });

  it('never returns negative savings', () => {
    // Switching to something "worse" should return 0
    const result = calculateCommuteSavings('metro', 'car', 10, 5);
    expect(result.weeklyKgCO2e).toBe(0);
    expect(result.annualKgCO2e).toBe(0);
  });

  it('zero km means zero savings', () => {
    const result = calculateCommuteSavings('car', 'metro', 0, 5);
    expect(result.weeklyKgCO2e).toBe(0);
  });

  it('zero days means zero savings', () => {
    const result = calculateCommuteSavings('car', 'metro', 10, 0);
    expect(result.weeklyKgCO2e).toBe(0);
  });

  it('returns correct factor values', () => {
    const result = calculateCommuteSavings('car', 'bus', 10, 5);
    expect(result.currentFactor).toBe(0.17);
    expect(result.newFactor).toBe(0.08);
  });

  it('two-wheeler to walk saves CO2e', () => {
    const result = calculateCommuteSavings('two-wheeler', 'walk', 3, 5);
    // 3 * 2 * 5 * 0.06 = 1.8
    expect(result.weeklyKgCO2e).toBeCloseTo(1.8, 1);
  });
});

describe('getGreenerAlternatives', () => {
  it('returns options with lower emissions than car', () => {
    const alts = getGreenerAlternatives('car');
    expect(alts).toContain('metro');
    expect(alts).toContain('bus');
    expect(alts).toContain('cycle');
    expect(alts).toContain('walk');
    // car itself should not be in list
    expect(alts).not.toContain('car');
  });

  it('returns empty array for walk (already zero)', () => {
    const alts = getGreenerAlternatives('walk');
    expect(alts).toHaveLength(0);
  });

  it('returns options sorted by factor (ascending)', async () => {
    const alts = getGreenerAlternatives('car');
    const { EMISSION_FACTORS } = await import('@/lib/constants');
    for (let i = 0; i < alts.length - 1; i++) {
      expect(EMISSION_FACTORS[alts[i]]).toBeLessThanOrEqual(EMISSION_FACTORS[alts[i + 1]]);
    }
  });
});
