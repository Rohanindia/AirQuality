import { GROQ_CONFIG } from './constants';
import { planSchema, type Plan, type AirQualityData, type Profile } from './schemas';

/**
 * Sanitizes a location name for safe inclusion in AI prompts.
 * Strips all characters except letters, digits, spaces, commas, hyphens, and periods.
 */
function sanitizeLocationName(name: string): string {
  return name
    .replace(/[^a-zA-Z0-9\s,\-.]/g, '')
    .trim()
    .slice(0, 100);
}

/** Builds the system prompt for the AI plan generation. */
function buildSystemPrompt(): string {
  return `You are an evidence-based air quality and public health coach. Your role is to help urban families and communities protect themselves from outdoor air pollution and smog.

RULES:
- Ground every recommendation in the supplied AQI, PM2.5, and location context.
- When children under 12, seniors 60+, or sensitive members (asthma, heart/lung conditions, pregnancy) are present, give strictly stricter advice.
- Respect the user's budget constraint.
- Explain the direct health/environmental impact of every action in plain language.
- NO medical diagnosis or treatment claims.
- NEVER recommend: indoor plants for air purification, ionizers or ozone generators, steam inhalation, "detox" or "cleanse" remedies.
- DO recommend: well-fitted N95/FFP2 masks, HEPA purifiers sized to room area, wet mopping, ventilating only during low-AQI windows, kitchen exhaust fans, public transport / EVs / cycling, induction cooking, sealing gaps.
- Output ONLY valid JSON matching the specified schema. No explanatory text outside JSON.`;
}

/** Builds the user prompt from AQI data and profile. */
function buildUserPrompt(aqi: AirQualityData, profile: Profile, locationName: string): string {
  const safe = sanitizeLocationName(locationName);
  const current = aqi.current;

  const profileDesc = [
    `Mode: ${profile.mode}`,
    `Children under 12: ${profile.childrenUnder12}`,
    `Seniors 60+: ${profile.seniors60Plus}`,
    `Sensitive member present: ${profile.hasSensitiveMember}`,
    `Commute: ${profile.commuteKm} km each way by ${profile.commuteMode}, ${profile.commuteDaysPerWeek} days/week`,
    `Home type: ${profile.homeType}`,
    `Cooking fuel: ${profile.cookingFuel}`,
    `Winter heating: ${profile.winterHeating}`,
    `Has air purifier: ${profile.hasAirPurifier}`,
    `Budget: ${profile.budget}`,
  ].join('\n');

  const schema = `{
  "headline": "string (max 80 chars)",
  "riskLevel": "low" | "moderate" | "high" | "very-high" | "severe",
  "summary": "string (2-3 sentences)",
  "dailyRoutine": {
    "morning": [Action],
    "commute": [Action],
    "daytime": [Action],
    "evening": [Action],
    "night": [Action]
  },
  "indoorHacks": [Action],
  "sustainableAlternatives": [Action],
  "communityActions": [Action]
}

Where Action is:
{
  "id": "unique-slug",
  "title": "string",
  "why": "plain-language direct impact explanation",
  "impact": {
    "exposure": "high" | "medium" | "low",
    "emissions": "high" | "medium" | "low" | "none",
    "estimate": "short hedged estimate string"
  },
  "cost": "free" | "low" | "medium",
  "effort": "easy" | "moderate" | "hard",
  "category": "morning" | "commute" | "daytime" | "evening" | "night" | "indoor-hack" | "sustainable-alternative" | "community-action"
}`;

  return `Location: ${safe}
Current AQI (US): ${current.us_aqi ?? 'unavailable'}
PM2.5: ${current.pm2_5 ?? 'unavailable'} µg/m³
PM10: ${current.pm10 ?? 'unavailable'} µg/m³
Dominant pollutant sub-index: PM2.5=${current.us_aqi_pm2_5 ?? 'N/A'}, PM10=${current.us_aqi_pm10 ?? 'N/A'}, O3=${current.us_aqi_o3 ?? 'N/A'}, NO2=${current.us_aqi_no2 ?? 'N/A'}

Household profile:
${profileDesc}

Language: ${profile.language === 'hi' ? 'Hindi (Devanagari script)' : 'English'}

Generate a personalized air quality action plan. Each routine section should have 2-5 actions. indoorHacks should have 3-6 actions sorted free→low→medium cost. sustainableAlternatives should have 2-5 relevant alternatives. communityActions should have 2-4 actions (empty array if mode is "family"). All actions must have unique IDs.

Respond ONLY with JSON matching this schema:
${schema}`;
}

/**
 * Calls the Groq API to generate an AI-personalized plan.
 * Returns null on any failure — the caller should fall back to rule-based plan.
 *
 * @param aqiData - Current air quality data
 * @param profile - User lifestyle profile
 * @param locationName - Human-readable location name (will be sanitized)
 * @returns Parsed and validated Plan, or null on failure
 */
export async function generateAiPlan(
  aqiData: AirQualityData,
  profile: Profile,
  locationName: string,
): Promise<Plan | null> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    console.info('[llm] GROQ_API_KEY not set — skipping AI generation');
    return null;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), GROQ_CONFIG.timeoutMs);

  try {
    const res = await fetch(GROQ_CONFIG.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: GROQ_CONFIG.model,
        temperature: GROQ_CONFIG.temperature,
        max_tokens: GROQ_CONFIG.maxTokens,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: buildSystemPrompt() },
          { role: 'user', content: buildUserPrompt(aqiData, profile, locationName) },
        ],
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!res.ok) {
      console.error(`[llm] Groq API error: ${res.status}`);
      return null;
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      console.error('[llm] Empty content from Groq response');
      return null;
    }

    const parsed: unknown = JSON.parse(content);
    const validated = planSchema.safeParse(parsed);

    if (!validated.success) {
      console.error('[llm] Plan validation failed:', validated.error.message);
      return null;
    }

    return validated.data;
  } catch (err) {
    clearTimeout(timeout);
    if (err instanceof Error && err.name === 'AbortError') {
      console.error('[llm] Groq request timed out');
    } else {
      console.error('[llm] Unexpected error:', err instanceof Error ? err.message : String(err));
    }
    return null;
  }
}
