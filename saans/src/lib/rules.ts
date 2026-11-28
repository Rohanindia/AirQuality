import type { Plan, Action, Profile, AirQualityData } from './schemas';
import { getAqiCategory } from './aqi';

/**
 * Curated library of air quality actions.
 * These are deterministic recommendations filtered by AQI level, profile, and budget.
 */
const ACTION_LIBRARY: Action[] = [
  // ── Morning ──
  {
    id: 'morning-check-aqi',
    title: 'Check AQI before opening windows',
    why: 'Opening windows when AQI is high floods your home with polluted air. Checking first lets you ventilate only when it is safe.',
    impact: { exposure: 'high', emissions: 'none', estimate: 'Can prevent 40-60% spike in indoor PM2.5' },
    cost: 'free',
    effort: 'easy',
    category: 'morning',
  },
  {
    id: 'morning-wet-mop',
    title: 'Wet-mop floors instead of dry sweeping',
    why: 'Dry sweeping resuspends settled dust and PM into the air you breathe. Wet mopping traps particles.',
    impact: { exposure: 'medium', emissions: 'none', estimate: 'Reduces resuspended indoor dust by roughly 50%' },
    cost: 'free',
    effort: 'easy',
    category: 'morning',
  },
  {
    id: 'morning-n95',
    title: 'Wear a well-fitted N95/FFP2 mask before stepping out',
    why: 'An N95 mask filters out ~95% of fine particles (PM2.5), dramatically cutting your inhaled dose.',
    impact: { exposure: 'high', emissions: 'none', estimate: 'Reduces inhaled PM2.5 by up to 70% when well-fitted' },
    cost: 'low',
    effort: 'easy',
    category: 'morning',
  },
  {
    id: 'morning-exercise-indoors',
    title: 'Move exercise indoors on high-AQI days',
    why: 'Heavy breathing during exercise increases the volume of polluted air inhaled by 10-20x compared to rest.',
    impact: { exposure: 'high', emissions: 'none', estimate: 'Avoids 10-20x higher pollutant intake during exercise' },
    cost: 'free',
    effort: 'easy',
    category: 'morning',
  },
  {
    id: 'morning-kids-indoor',
    title: 'Keep children indoors during peak pollution hours',
    why: 'Children breathe faster relative to body weight and their developing lungs are more vulnerable to PM2.5 damage.',
    impact: { exposure: 'high', emissions: 'none', estimate: 'Significantly reduces daily PM2.5 dose for children' },
    cost: 'free',
    effort: 'moderate',
    category: 'morning',
  },
  // ── Commute ──
  {
    id: 'commute-mask',
    title: 'Wear N95 mask during your commute',
    why: 'Roadside PM2.5 concentrations are often 2-3x higher than residential areas due to traffic emissions.',
    impact: { exposure: 'high', emissions: 'none', estimate: 'Reduces commute PM2.5 exposure by ~70%' },
    cost: 'low',
    effort: 'easy',
    category: 'commute',
  },
  {
    id: 'commute-windows-up',
    title: 'Keep vehicle windows closed, use recirculate mode',
    why: 'Cabin air in recirculate mode has 20-50% lower PM2.5 than outside. Open windows let in road-level pollution.',
    impact: { exposure: 'medium', emissions: 'none', estimate: '20-50% lower in-cabin PM2.5' },
    cost: 'free',
    effort: 'easy',
    category: 'commute',
  },
  {
    id: 'commute-off-peak',
    title: 'Shift commute to off-peak hours if possible',
    why: 'Rush-hour traffic creates pollution hotspots. Traveling 30-60 minutes earlier/later can mean significantly cleaner air.',
    impact: { exposure: 'medium', emissions: 'low', estimate: 'May reduce exposure during commute by 20-40%' },
    cost: 'free',
    effort: 'moderate',
    category: 'commute',
  },
  {
    id: 'commute-public-transport',
    title: 'Switch to public transport or carpool',
    why: 'Fewer vehicles on the road means less traffic emission. A bus replaces 30-40 cars.',
    impact: { exposure: 'low', emissions: 'high', estimate: 'Saves 0.09-0.14 kg CO₂e per passenger-km vs driving alone' },
    cost: 'free',
    effort: 'moderate',
    category: 'commute',
  },
  {
    id: 'commute-wfh',
    title: 'Work from home on severe AQI days',
    why: 'Eliminates commute exposure entirely and reduces your contribution to traffic pollution.',
    impact: { exposure: 'high', emissions: 'high', estimate: 'Zero commute emissions; avoids 2+ hours of outdoor exposure' },
    cost: 'free',
    effort: 'moderate',
    category: 'commute',
  },
  // ── Daytime ──
  {
    id: 'daytime-purifier',
    title: 'Run HEPA air purifier in occupied rooms',
    why: 'A properly sized HEPA purifier can reduce indoor PM2.5 by 50-80%, creating a clean-air zone.',
    impact: { exposure: 'high', emissions: 'none', estimate: 'Reduces indoor PM2.5 by 50-80% in the purified room' },
    cost: 'medium',
    effort: 'easy',
    category: 'daytime',
  },
  {
    id: 'daytime-ventilate-window',
    title: 'Ventilate only during the cleanest AQI window',
    why: 'AQI varies throughout the day. Ventilating during the lowest-AQI window refreshes indoor air with minimal pollution.',
    impact: { exposure: 'medium', emissions: 'none', estimate: 'Can reduce ventilation-related PM2.5 intake by 30-60%' },
    cost: 'free',
    effort: 'easy',
    category: 'daytime',
  },
  {
    id: 'daytime-seal-gaps',
    title: 'Seal gaps around doors and windows',
    why: 'Air leaks let outdoor pollution infiltrate continuously. Sealing reduces passive PM2.5 ingress.',
    impact: { exposure: 'medium', emissions: 'none', estimate: 'Can reduce indoor PM infiltration by 20-40%' },
    cost: 'low',
    effort: 'moderate',
    category: 'daytime',
  },
  {
    id: 'daytime-cooking-exhaust',
    title: 'Always use kitchen exhaust or chimney while cooking',
    why: 'Cooking generates PM2.5 and NO2. An exhaust fan vents these pollutants outdoors instead of into your living space.',
    impact: { exposure: 'medium', emissions: 'none', estimate: 'Reduces cooking-related indoor PM2.5 by 50-70%' },
    cost: 'free',
    effort: 'easy',
    category: 'daytime',
  },
  {
    id: 'daytime-hydrate',
    title: 'Stay well hydrated throughout the day',
    why: 'Adequate hydration supports mucus membranes that trap inhaled particles. It is a simple free defense.',
    impact: { exposure: 'low', emissions: 'none', estimate: 'Supports natural respiratory defense' },
    cost: 'free',
    effort: 'easy',
    category: 'daytime',
  },
  // ── Evening ──
  {
    id: 'evening-no-incense',
    title: 'Avoid burning incense, candles, or mosquito coils indoors',
    why: 'Each agarbatti produces PM2.5 comparable to several cigarettes. Eliminating indoor combustion directly cuts exposure.',
    impact: { exposure: 'high', emissions: 'low', estimate: 'Prevents major indoor PM2.5 spike (single stick can exceed 300 µg/m³)' },
    cost: 'free',
    effort: 'easy',
    category: 'evening',
  },
  {
    id: 'evening-damp-cloth',
    title: 'Hang damp towels near windows and vents',
    why: 'Damp fabric traps some airborne particles as air passes through. A free, low-tech partial filter.',
    impact: { exposure: 'low', emissions: 'none', estimate: 'Provides modest supplementary filtration' },
    cost: 'free',
    effort: 'easy',
    category: 'evening',
  },
  {
    id: 'evening-limit-outdoor',
    title: 'Limit children and seniors outdoor time after sunset',
    why: 'Evening inversions trap pollutants near ground level, often spiking AQI after dark.',
    impact: { exposure: 'medium', emissions: 'none', estimate: 'Avoids exposure during typically higher-AQI evening hours' },
    cost: 'free',
    effort: 'easy',
    category: 'evening',
  },
  // ── Night ──
  {
    id: 'night-purifier-bedroom',
    title: 'Run purifier in bedroom during sleep',
    why: 'You spend 8 hours sleeping. A purifier running all night provides sustained clean-air exposure for a third of your day.',
    impact: { exposure: 'high', emissions: 'none', estimate: 'Protects 8 hours (~33% of day) of breathing clean air' },
    cost: 'medium',
    effort: 'easy',
    category: 'night',
  },
  {
    id: 'night-windows-closed',
    title: 'Keep bedroom windows closed at night',
    why: 'Nighttime temperature inversions often cause PM2.5 to peak. Closed windows prevent infiltration during sleep.',
    impact: { exposure: 'medium', emissions: 'none', estimate: 'Prevents sleep-time exposure to nocturnal PM2.5 peaks' },
    cost: 'free',
    effort: 'easy',
    category: 'night',
  },
  // ── Indoor Hacks ──
  {
    id: 'hack-diy-filter',
    title: 'DIY box-fan air filter (Corsi-Rosenthal box)',
    why: 'A box fan with MERV-13 furnace filters creates a low-cost air purifier nearly as effective as commercial HEPA units.',
    impact: { exposure: 'high', emissions: 'none', estimate: 'Can reduce room PM2.5 by 40-60% at ~₹2000 build cost' },
    cost: 'low',
    effort: 'moderate',
    category: 'indoor-hack',
  },
  {
    id: 'hack-wet-mop-daily',
    title: 'Wet-mop all rooms daily during pollution season',
    why: 'PM2.5 settles on surfaces and re-enters air when disturbed. Daily wet mopping removes settled particles.',
    impact: { exposure: 'medium', emissions: 'none', estimate: 'Meaningful reduction in resuspended indoor PM' },
    cost: 'free',
    effort: 'easy',
    category: 'indoor-hack',
  },
  {
    id: 'hack-shoe-free',
    title: 'Maintain a shoe-free home policy',
    why: 'Shoes track in road dust, brake-pad particles, and outdoor PM. Leaving them at the door keeps that out.',
    impact: { exposure: 'low', emissions: 'none', estimate: 'Reduces tracked-in particulate matter indoors' },
    cost: 'free',
    effort: 'easy',
    category: 'indoor-hack',
  },
  {
    id: 'hack-hepa-purifier',
    title: 'Invest in a HEPA air purifier sized for your room',
    why: 'HEPA purifiers remove 99.97% of particles ≥0.3µm. Right-sizing ensures adequate air changes per hour.',
    impact: { exposure: 'high', emissions: 'none', estimate: 'Reduces room PM2.5 by 50-80%' },
    cost: 'medium',
    effort: 'easy',
    category: 'indoor-hack',
  },
  {
    id: 'hack-exhaust-cooking',
    title: 'Install or use kitchen exhaust while cooking',
    why: 'Gas and solid fuel cooking generates substantial PM2.5 and NO2. Venting prevents these from spreading through your home.',
    impact: { exposure: 'medium', emissions: 'none', estimate: 'Cuts cooking-related indoor PM2.5 by 50-70%' },
    cost: 'low',
    effort: 'easy',
    category: 'indoor-hack',
  },
  // ── Sustainable Alternatives ──
  {
    id: 'alt-induction-cooking',
    title: 'Switch from LPG/biomass to induction cooking',
    why: 'Induction produces zero combustion emissions indoors. No PM2.5, NO2, or CO from the cooking process itself.',
    impact: { exposure: 'high', emissions: 'high', estimate: 'Eliminates cooking combustion PM2.5 and reduces CO₂' },
    cost: 'medium',
    effort: 'moderate',
    category: 'sustainable-alternative',
  },
  {
    id: 'alt-electric-heating',
    title: 'Replace wood/coal heating with electric heater',
    why: 'Burning wood/coal indoors is a major source of PM2.5, CO, and black carbon. Electric heaters produce none.',
    impact: { exposure: 'high', emissions: 'high', estimate: 'Eliminates heating combustion emissions entirely' },
    cost: 'medium',
    effort: 'moderate',
    category: 'sustainable-alternative',
  },
  {
    id: 'alt-public-transport',
    title: 'Use metro/bus instead of personal vehicle',
    why: 'Public transport produces 3-6x less CO₂ per passenger-km than a car.',
    impact: { exposure: 'low', emissions: 'high', estimate: 'Saves 0.09-0.14 kg CO₂e per passenger-km' },
    cost: 'free',
    effort: 'moderate',
    category: 'sustainable-alternative',
  },
  {
    id: 'alt-cycle-short',
    title: 'Cycle or walk for trips under 3 km',
    why: 'Short car trips have disproportionately high emissions (cold engine, low efficiency). Cycling eliminates them entirely.',
    impact: { exposure: 'low', emissions: 'medium', estimate: 'Zero emissions for replaced trips' },
    cost: 'free',
    effort: 'moderate',
    category: 'sustainable-alternative',
  },
  {
    id: 'alt-no-waste-burn',
    title: 'Never burn household waste or garden leaves',
    why: 'Open burning of waste produces dioxins, furans, and extreme PM2.5. It is one of the worst local pollution sources.',
    impact: { exposure: 'high', emissions: 'high', estimate: 'Prevents massive local PM2.5 spike affecting entire neighborhood' },
    cost: 'free',
    effort: 'easy',
    category: 'sustainable-alternative',
  },
  {
    id: 'alt-no-firecrackers',
    title: 'Avoid firecrackers during festivals',
    why: 'A single night of firecrackers can push AQI past 999. Skipping them directly prevents severe neighborhood pollution.',
    impact: { exposure: 'high', emissions: 'high', estimate: 'Prevents AQI spikes of 500+ in immediate vicinity' },
    cost: 'free',
    effort: 'easy',
    category: 'sustainable-alternative',
  },
  {
    id: 'alt-compost',
    title: 'Compost kitchen waste instead of burning',
    why: 'Composting diverts waste from burning while producing useful fertilizer. Zero emissions vs. heavy PM2.5 from burning.',
    impact: { exposure: 'low', emissions: 'medium', estimate: 'Eliminates emissions from waste burning' },
    cost: 'free',
    effort: 'moderate',
    category: 'sustainable-alternative',
  },
  // ── Community Actions ──
  {
    id: 'community-carpool',
    title: 'Organize a neighborhood carpool system',
    why: 'Each shared ride removes one car from the road, reducing traffic emissions and congestion.',
    impact: { exposure: 'low', emissions: 'high', estimate: 'Can halve per-person commute emissions' },
    cost: 'free',
    effort: 'hard',
    category: 'community-action',
  },
  {
    id: 'community-no-burn',
    title: 'Establish a no-garbage-burning agreement in your area',
    why: 'Community-wide compliance multiplies the air quality benefit. One fire can pollute an entire neighborhood.',
    impact: { exposure: 'high', emissions: 'high', estimate: 'Prevents neighborhood-scale PM2.5 spikes' },
    cost: 'free',
    effort: 'moderate',
    category: 'community-action',
  },
  {
    id: 'community-construction-dust',
    title: 'Advocate for construction dust control in your area',
    why: 'Construction dust is a major source of PM10. Mandatory water spraying and covering can cut it by 50-70%.',
    impact: { exposure: 'medium', emissions: 'none', estimate: 'Reduces local PM10 by 50-70% at construction sites' },
    cost: 'free',
    effort: 'hard',
    category: 'community-action',
  },
  {
    id: 'community-clean-air-room',
    title: 'Set up a shared clean-air room for children and seniors',
    why: 'A community room with a HEPA purifier gives vulnerable people a refuge during severe pollution episodes.',
    impact: { exposure: 'high', emissions: 'none', estimate: 'Provides clean-air shelter for most vulnerable community members' },
    cost: 'medium',
    effort: 'hard',
    category: 'community-action',
  },
  {
    id: 'community-tree-barrier',
    title: 'Plant dense hedgerows along busy roads',
    why: 'Dense vegetation barriers can trap and filter 20-50% of roadside PM. Best with broadleaf evergreen species.',
    impact: { exposure: 'medium', emissions: 'low', estimate: '20-50% PM reduction behind vegetation barriers (long-term)' },
    cost: 'low',
    effort: 'hard',
    category: 'community-action',
  },
];

/**
 * Determines risk level based on AQI value and household composition.
 */
function getRiskLevel(aqi: number, hasSensitive: boolean, hasChildren: boolean, hasSeniors: boolean): Plan['riskLevel'] {
  const vulnerable = hasSensitive || hasChildren || hasSeniors;
  if (aqi <= 50) return 'low';
  if (aqi <= 100) return vulnerable ? 'moderate' : 'low';
  if (aqi <= 150) return vulnerable ? 'high' : 'moderate';
  if (aqi <= 200) return vulnerable ? 'very-high' : 'high';
  if (aqi <= 300) return vulnerable ? 'severe' : 'very-high';
  return 'severe';
}

/**
 * Generates a headline for the plan.
 */
function getHeadline(aqi: number, locationName: string, riskLevel: Plan['riskLevel']): string {
  const labels: Record<Plan['riskLevel'], string> = {
    low: 'Air quality is good',
    moderate: 'Take basic precautions',
    high: 'Protect your household today',
    'very-high': 'High alert for your household',
    severe: 'Emergency: maximize protection',
  };
  return `${labels[riskLevel]} in ${locationName}`;
}

/**
 * Generates a summary based on current conditions.
 */
function getSummary(aqi: number, pm25: number | null, riskLevel: Plan['riskLevel'], hasChildren: boolean, hasSeniors: boolean, hasSensitive: boolean): string {
  const cat = getAqiCategory(aqi);
  let summary = `Current AQI is ${aqi} (${cat.label}). `;
  if (pm25 != null) summary += `PM2.5 is ${pm25} µg/m³. `;

  if (riskLevel === 'low') {
    summary += 'Conditions are favorable. Focus on sustainable habits.';
  } else if (riskLevel === 'moderate') {
    summary += 'Take basic precautions, especially for sensitive members.';
  } else {
    const vulnerable: string[] = [];
    if (hasChildren) vulnerable.push('children');
    if (hasSeniors) vulnerable.push('seniors');
    if (hasSensitive) vulnerable.push('sensitive members');
    if (vulnerable.length > 0) {
      summary += `Extra care needed for ${vulnerable.join(', ')}. `;
    }
    summary += 'Minimize outdoor exposure and follow the actions below.';
  }
  return summary;
}

/**
 * Filters actions based on AQI level, profile, and budget.
 */
function filterActions(actions: Action[], aqi: number, profile: Profile): Action[] {
  return actions.filter(action => {
    // Filter out community actions unless community mode
    if (action.category === 'community-action' && profile.mode !== 'community') return false;

    // Filter out medium-cost items for free budget
    if (action.cost === 'medium' && profile.budget === 'free') return false;

    // Filter out low-cost items for free budget (keep them, they're affordable)
    // Actually keep low-cost for free budget - they're essential masks etc.

    // Children-specific actions only when children present
    if (action.id === 'morning-kids-indoor' && profile.childrenUnder12 === 0) return false;
    if (action.id === 'evening-limit-outdoor' && profile.childrenUnder12 === 0 && profile.seniors60Plus === 0) return false;

    // Heating alternative only when using wood/coal
    if (action.id === 'alt-electric-heating' && profile.winterHeating !== 'wood-coal') return false;

    // Cooking alternative only when using combustion fuels
    if (action.id === 'alt-induction-cooking' && profile.cookingFuel === 'induction-electric') return false;

    // Public transport alternative only when driving
    if (action.id === 'alt-public-transport' && (profile.commuteMode === 'bus' || profile.commuteMode === 'metro' || profile.commuteMode === 'walk' || profile.commuteMode === 'cycle' || profile.commuteMode === 'work-from-home')) return false;

    // WFH suggestion only for people who commute
    if (action.id === 'commute-wfh' && profile.commuteMode === 'work-from-home') return false;

    // Purifier actions only relevant when they don't have one (or when suggesting purchase)
    if (action.id === 'night-purifier-bedroom' && !profile.hasAirPurifier) {
      // Only suggest if budget allows
      if (profile.budget === 'free') return false;
    }

    // For good AQI, only include sustainable alternatives and basic habits
    if (aqi <= 50) {
      return action.category === 'sustainable-alternative' ||
        action.category === 'community-action' ||
        action.id === 'morning-check-aqi' ||
        action.id === 'daytime-cooking-exhaust' ||
        action.id === 'hack-shoe-free';
    }

    // For moderate AQI, include most things but skip extreme measures
    if (aqi <= 100) {
      if (profile.hasSensitiveMember || profile.childrenUnder12 > 0 || profile.seniors60Plus > 0) return true;
      // Skip N95 and purifier suggestions for moderate with no sensitive members
      if (action.id === 'morning-n95' || action.id === 'commute-mask') return false;
    }

    return true;
  });
}

/**
 * Generates a deterministic rule-based plan from the curated action library.
 * Used as fallback when AI generation is unavailable or fails.
 *
 * @param aqiData - Current air quality data
 * @param profile - User's lifestyle profile
 * @param locationName - Name of the location
 * @returns A complete Plan object matching the planSchema
 */
export function generateRuleBasedPlan(
  aqiData: AirQualityData,
  profile: Profile,
  locationName: string,
): Plan {
  const aqi = aqiData.current.us_aqi ?? 0;
  const hasChildren = profile.childrenUnder12 > 0;
  const hasSeniors = profile.seniors60Plus > 0;
  const riskLevel = getRiskLevel(aqi, profile.hasSensitiveMember, hasChildren, hasSeniors);

  const filtered = filterActions(ACTION_LIBRARY, aqi, profile);

  // Sort indoor hacks by cost: free -> low -> medium
  const costOrder: Record<string, number> = { free: 0, low: 1, medium: 2 };
  const sortByCost = (a: Action, b: Action) => (costOrder[a.cost] ?? 0) - (costOrder[b.cost] ?? 0);

  const morning = filtered.filter(a => a.category === 'morning');
  const commute = filtered.filter(a => a.category === 'commute');
  const daytime = filtered.filter(a => a.category === 'daytime');
  const evening = filtered.filter(a => a.category === 'evening');
  const night = filtered.filter(a => a.category === 'night');
  const indoorHacks = filtered.filter(a => a.category === 'indoor-hack').sort(sortByCost);
  const sustainableAlternatives = filtered.filter(a => a.category === 'sustainable-alternative');
  const communityActions = filtered.filter(a => a.category === 'community-action');

  return {
    headline: getHeadline(aqi, locationName, riskLevel),
    riskLevel,
    summary: getSummary(aqi, aqiData.current.pm2_5, riskLevel, hasChildren, hasSeniors, profile.hasSensitiveMember),
    dailyRoutine: { morning, commute, daytime, evening, night },
    indoorHacks,
    sustainableAlternatives,
    communityActions,
  };
}
