import { describe, it, expect, beforeEach } from 'vitest';
import { generateRuleBasedPlan } from '@/lib/rules';
import type { AirQualityData, Profile } from '@/lib/schemas';

function makeAqi(aqi: number): AirQualityData {
  return {
    current: {
      us_aqi: aqi,
      pm2_5: 80,
      pm10: 120,
      time: '2024-01-01T12:00',
    },
    hourly: {
      time: new Array(48).fill('2024-01-01T00:00'),
      us_aqi: new Array(48).fill(aqi),
      pm2_5: new Array(48).fill(80),
      pm10: new Array(48).fill(120),
    },
    timezone: 'Asia/Kolkata',
  };
}

const baseProfile: Profile = {
  mode: 'family',
  childrenUnder12: 0,
  seniors60Plus: 0,
  hasSensitiveMember: false,
  commuteMode: 'car',
  commuteKm: 10,
  commuteDaysPerWeek: 5,
  homeType: 'apartment',
  cookingFuel: 'lpg-png',
  winterHeating: 'none',
  hasAirPurifier: false,
  budget: 'free',
  language: 'en',
};

describe('generateRuleBasedPlan — basic structure', () => {
  it('returns a valid plan with required fields', () => {
    const plan = generateRuleBasedPlan(makeAqi(150), baseProfile, 'Delhi');
    expect(plan.headline).toBeTruthy();
    expect(plan.summary).toBeTruthy();
    expect(['low', 'moderate', 'high', 'very-high', 'severe']).toContain(plan.riskLevel);
    expect(plan.dailyRoutine).toBeDefined();
    expect(Array.isArray(plan.indoorHacks)).toBe(true);
    expect(Array.isArray(plan.sustainableAlternatives)).toBe(true);
    expect(Array.isArray(plan.communityActions)).toBe(true);
  });
});

describe('generateRuleBasedPlan — sensitive member → stricter advice', () => {
  it('gives higher risk level for sensitive household at same AQI', () => {
    const normal = generateRuleBasedPlan(makeAqi(100), baseProfile, 'Delhi');
    const sensitive = generateRuleBasedPlan(makeAqi(100), { ...baseProfile, hasSensitiveMember: true }, 'Delhi');
    const riskOrder = ['low', 'moderate', 'high', 'very-high', 'severe'];
    expect(riskOrder.indexOf(sensitive.riskLevel)).toBeGreaterThanOrEqual(riskOrder.indexOf(normal.riskLevel));
  });

  it('includes children-specific action when children present', () => {
    const plan = generateRuleBasedPlan(makeAqi(160), { ...baseProfile, childrenUnder12: 2 }, 'Delhi');
    const allActions = [...plan.dailyRoutine.morning, ...plan.dailyRoutine.evening];
    const hasKidAction = allActions.some(a => a.id === 'morning-kids-indoor' || a.id === 'evening-limit-outdoor');
    expect(hasKidAction).toBe(true);
  });
});

describe('generateRuleBasedPlan — free budget → no medium-cost actions', () => {
  it('filters out medium-cost actions for free budget', () => {
    const plan = generateRuleBasedPlan(makeAqi(200), { ...baseProfile, budget: 'free' }, 'Delhi');
    const allActions = [
      ...plan.dailyRoutine.morning,
      ...plan.dailyRoutine.daytime,
      ...plan.dailyRoutine.night,
      ...plan.indoorHacks,
    ];
    const hasMediumCost = allActions.some(a => a.cost === 'medium');
    expect(hasMediumCost).toBe(false);
  });
});

describe('generateRuleBasedPlan — community mode → community actions', () => {
  it('includes community actions in community mode', () => {
    const plan = generateRuleBasedPlan(makeAqi(180), { ...baseProfile, mode: 'community' }, 'Delhi');
    expect(plan.communityActions.length).toBeGreaterThan(0);
  });

  it('excludes community actions in family mode', () => {
    const plan = generateRuleBasedPlan(makeAqi(180), baseProfile, 'Delhi');
    expect(plan.communityActions).toHaveLength(0);
  });
});

describe('generateRuleBasedPlan — AQI-based risk levels', () => {
  it('assigns low risk for AQI 30', () => {
    expect(generateRuleBasedPlan(makeAqi(30), baseProfile, 'Delhi').riskLevel).toBe('low');
  });

  it('assigns moderate or higher for AQI 120 (Unhealthy for Sensitive Groups)', () => {
    const plan = generateRuleBasedPlan(makeAqi(120), baseProfile, 'Delhi');
    expect(['moderate', 'high', 'very-high', 'severe']).toContain(plan.riskLevel);
  });

  it('assigns severe for AQI 400 with sensitive member', () => {
    const plan = generateRuleBasedPlan(makeAqi(400), { ...baseProfile, hasSensitiveMember: true }, 'Delhi');
    expect(plan.riskLevel).toBe('severe');
  });
});

describe('generateRuleBasedPlan — indoor hacks sorted by cost', () => {
  it('free hacks come before low, low before medium', () => {
    const plan = generateRuleBasedPlan(makeAqi(200), { ...baseProfile, budget: 'flexible' }, 'Delhi');
    const costOrder: Record<string, number> = { free: 0, low: 1, medium: 2 };
    for (let i = 0; i < plan.indoorHacks.length - 1; i++) {
      const a = plan.indoorHacks[i];
      const b = plan.indoorHacks[i + 1];
      expect(costOrder[a.cost]).toBeLessThanOrEqual(costOrder[b.cost]);
    }
  });
});
