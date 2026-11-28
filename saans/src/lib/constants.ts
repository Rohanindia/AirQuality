/**
 * Centralized constants for the Saans air quality assistant.
 * All numeric factors are approximate and documented as assumptions.
 */

/** AQI category thresholds based on US AQI scale */
export const AQI_CATEGORIES = [
  { min: 0, max: 50, label: 'Good', color: '#22c55e', darkColor: '#4ade80', textColor: '#ffffff', bgClass: 'bg-green-500', description: 'Air quality is satisfactory.' },
  { min: 51, max: 100, label: 'Moderate', color: '#eab308', darkColor: '#facc15', textColor: '#000000', bgClass: 'bg-yellow-500', description: 'Acceptable; moderate health concern for sensitive people.' },
  { min: 101, max: 150, label: 'Unhealthy for Sensitive Groups', color: '#f97316', darkColor: '#fb923c', textColor: '#000000', bgClass: 'bg-orange-500', description: 'Sensitive groups may experience health effects.' },
  { min: 151, max: 200, label: 'Unhealthy', color: '#ef4444', darkColor: '#f87171', textColor: '#ffffff', bgClass: 'bg-red-500', description: 'Everyone may begin to experience health effects.' },
  { min: 201, max: 300, label: 'Very Unhealthy', color: '#8b5cf6', darkColor: '#a78bfa', textColor: '#ffffff', bgClass: 'bg-purple-500', description: 'Health alert: everyone may experience serious effects.' },
  { min: 301, max: 500, label: 'Hazardous', color: '#991b1b', darkColor: '#dc2626', textColor: '#ffffff', bgClass: 'bg-red-900', description: 'Emergency conditions. Entire population affected.' },
] as const;

/** Quick-pick city chips */
export const QUICK_CITIES = [
  { name: 'Delhi', lat: 28.61, lon: 77.21 },
  { name: 'Lucknow', lat: 26.85, lon: 80.95 },
  { name: 'Kanpur', lat: 26.45, lon: 80.35 },
  { name: 'Patna', lat: 25.60, lon: 85.10 },
  { name: 'Lahore', lat: 31.55, lon: 74.35 },
  { name: 'Kolkata', lat: 22.57, lon: 88.36 },
] as const;

/**
 * Microenvironment PM2.5 penetration factors.
 * Assumption: These are illustrative, approximate values for educational estimation.
 * Indoor factor accounts for natural ventilation typical of South Asian homes in winter.
 */
export const MICROENVIRONMENT_FACTORS = {
  outdoors: 1.0,
  indoorsNaturalVentilation: 0.6,
  indoorsWithPurifier: 0.25,
  outdoorsWithN95: 0.3,
} as const;

/**
 * Default daily time budget (hours).
 * Assumption: Typical urban adult on a workday.
 */
export const DEFAULT_TIME_BUDGET = {
  sleepIndoors: 8,
  otherIndoors: 12,
  commute: 2,
  outdoors: 2,
} as const;

/**
 * Approximate CO2e emission factors in kg per passenger-km.
 * Sources: Various transport emissions studies and government reports.
 * These are approximate averages and actual values vary by vehicle type,
 * occupancy, fuel type, and driving conditions.
 */
export const EMISSION_FACTORS: Record<string, number> = {
  'petrol-car': 0.17,
  car: 0.17,
  'two-wheeler': 0.06,
  bus: 0.08,
  metro: 0.03,
  walk: 0,
  cycle: 0,
  'work-from-home': 0,
};

/** Commute mode labels for display */
export const COMMUTE_LABELS: Record<string, string> = {
  walk: 'Walking',
  cycle: 'Cycling',
  'two-wheeler': 'Two-wheeler',
  car: 'Car (petrol/diesel)',
  bus: 'Bus',
  metro: 'Metro/Rail',
  'work-from-home': 'Work from home',
};

/** Rate limit configuration */
export const RATE_LIMITS = {
  plan: { windowMs: 60_000, maxRequests: 10 },
  general: { windowMs: 60_000, maxRequests: 60 },
} as const;

/** Open-Meteo API endpoints */
export const OPEN_METEO = {
  geocodingUrl: 'https://geocoding-api.open-meteo.com/v1/search',
  airQualityUrl: 'https://air-quality-api.open-meteo.com/v1/air-quality',
} as const;

/** Groq API configuration */
export const GROQ_CONFIG = {
  url: 'https://api.groq.com/openai/v1/chat/completions',
  model: 'qwen/qwen3.8-27b',
  temperature: 0.4,
  timeoutMs: 15_000,
  maxTokens: 4000,
} as const;

export type AqiCategory = (typeof AQI_CATEGORIES)[number];
