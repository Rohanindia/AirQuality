# Saans — Urban Air Quality Assistant

> **Hack2skill PromptWars — Challenge 6** | A GenAI-powered assistant helping families and communities navigate urban air pollution.

## Overview

**Saans** (Hindi: साँस, meaning "breath") provides personalized, real-time air quality guidance. It combines live AQI data from Open-Meteo with AI-powered (Groq / Llama 3.3 70B) or deterministic rule-based action plans tailored to your household's lifestyle, location, and budget.

```
Architecture
────────────
Browser (Next.js App Router)
  ├── LocationSearch   → GET /api/geocode → Open-Meteo Geocoding API
  ├── AqiCard          → GET /api/air     → Open-Meteo Air Quality API
  ├── HourlyChart (SVG, inline, no charting library)
  ├── ProfileForm      → POST /api/plan
  │                       ├── [AI path]  Groq API (llama-3.3-70b-versatile, JSON mode)
  │                       └── [Fallback] lib/rules.ts (deterministic, ~30 curated actions)
  ├── PlanView / ActionCard  (checkable, progress in localStorage)
  ├── ImpactSimulator  → lib/exposure.ts  (pure deterministic math)
  └── CommuteCalculator → lib/emissions.ts (pure deterministic math)
```

## Setup

### Prerequisites
- Node.js 18+
- npm 9+

### Local development

```bash
# 1. Clone / download and enter the project
cd saans

# 2. Install dependencies
npm install

# 3. Create your .env.local
cp .env.example .env.local
# Add your GROQ_API_KEY (optional — app works without it via rule-based fallback)

# 4. Start dev server
npm run dev
# → http://localhost:3000
```

### Environment variables

| Variable | Required | Description |
|---|---|---|
| `GROQ_API_KEY` | Optional | Groq API key for AI plan generation. App falls back to rule-based plans when unset or on error. |

> **Security**: Never prefix with `NEXT_PUBLIC_`. The key is only accessed server-side in `src/lib/llm.ts` via `process.env.GROQ_API_KEY`.

## Available Scripts

```bash
npm run dev          # Development server (http://localhost:3000)
npm run build        # Production build
npm run start        # Start production server
npm run lint         # ESLint
npm run test         # Run all tests (Vitest)
npm run test:watch   # Watch mode
npm run test:coverage # Coverage report
```

## Deploy to Vercel

1. Push repo to GitHub
2. Import in [vercel.com/new](https://vercel.com/new)
3. Add `GROQ_API_KEY` in **Settings → Environment Variables**
4. Deploy — zero config needed (Next.js detected automatically)

## Data Sources & Attribution

- **Air quality data**: [Open-Meteo](https://open-meteo.com/) Air Quality API — licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- **Data model**: CAMS (Copernicus Atmosphere Monitoring Service) — this is **modelled/forecast data, not real-time station readings**. Values may differ from ground-level sensors.
- **Geocoding**: Open-Meteo Geocoding API (free, no key required)

## Security Decisions

### Content Security Policy
CSP is set in `next.config.ts` headers. `unsafe-inline` is included for `script-src` and `style-src` because Next.js injects inline scripts for hydration and Tailwind generates inline styles via CSS-in-JS. **Trade-off**: This weakens XSS protection slightly. Mitigation: all model output is rendered as plain React text nodes — no `dangerouslySetInnerHTML` anywhere in the codebase.

### Prompt-Injection Safety
No free-text user input ever reaches the LLM. The prompt is built exclusively from:
- Enums (commuteMode, budget, language, etc.)
- Numbers (childrenUnder12, commuteKm, etc.)
- Booleans
- The geocoder's place name (sanitized: non-alphanumeric chars stripped, capped at 100 chars)

### Rate Limiting
In-memory sliding-window rate limiter (10 req/min for `/api/plan`, 60 req/min for others). **Limitation**: resets on serverless cold starts. For production scale, replace `src/lib/rateLimit.ts` with a Redis-backed solution (e.g., Upstash).

### No PII
- No cookies, analytics, or server-side logging of personal data
- Profile data lives exclusively in `localStorage` — never sent anywhere until "Generate my plan" is clicked
- Coordinates are rounded to 2 decimal places (≈1.1 km precision) for geolocation

## Accessibility (WCAG 2.2 AA)

- Skip-to-main-content link
- All interactive elements: `aria-label`, `aria-describedby`, `role`
- ARIA combobox pattern on LocationSearch (keyboard navigable: ↑↓ arrows, Enter, Escape)
- `aria-live="polite"` on AQI data, loading states, and plan output
- Focus moved to plan heading after generation (`useEffect` + `tabIndex={-1}`)
- Colour contrast ≥ 4.5:1 for normal text in both light and dark mode
- Meaning never conveyed by colour alone (AQI icons use distinct shapes)
- `prefers-reduced-motion` honoured in CSS
- `prefers-color-scheme` dark mode via CSS custom properties
- `lang="hi"` on Hindi content (set at element level where relevant)
- Minimum touch targets: 44×44px
- Responsive from 320px wide

## Impact Models — Assumptions

### Exposure Estimation (`src/lib/exposure.ts`)

| Factor | Value | Assumption |
|---|---|---|
| Outdoors | 1.0 | Full outdoor PM2.5 concentration |
| Indoors, natural ventilation | 0.6 | Typical South Asian winter home; some infiltration |
| Indoors with HEPA purifier | 0.25 | Adequately sized purifier running continuously |
| Outdoors with well-fitted N95 | 0.3 | ~70% filtration efficiency accounting for fit factor |

**Default time budget**: 8h sleep + 12h other indoor + 2h commute + 2h outdoors.

> These are **illustrative educational estimates**. Actual exposure depends on activity level, breathing rate, mask fit, purifier sizing, room volume, sealing, and infiltration rate — none of which are modelled.

### Emissions Estimation (`src/lib/emissions.ts`)

| Mode | kg CO₂e per passenger-km |
|---|---|
| Car (petrol/diesel) | 0.17 |
| Two-wheeler | 0.06 |
| Bus | 0.08 |
| Metro/Rail | 0.03 |
| Walk / Cycle / WFH | 0.00 |

Formula: `savings = km × 2 × days/week × (currentFactor − newFactor)`

> Approximate averages. Actual values vary with vehicle age, occupancy, traffic, and driving conditions. No citations fabricated — these are general-purpose illustrative constants used for directional guidance only.

## Judging Criteria Mapping

| Criterion | Implementation |
|---|---|
| **Code Quality** | Strict TypeScript (`noImplicitAny`, `strict`), Zod schemas, JSDoc on all public functions, components < 150 lines, centralized constants, no `any` |
| **Security** | Server-only secrets, CSP headers, HSTS, rate limiting, Zod input validation on all API routes, no stack traces in responses, prompt-injection safe by design |
| **Efficiency** | Server-side `revalidate: 600`, debounced search with AbortController, `dynamic import` for PlanView/ImpactSimulator/CommuteCalculator, `next/font`, memoized derived data |
| **Testing** | 103 tests: AQI boundaries, window finder, rules engine, exposure math, emissions math, Zod schema validation, API route mocking, component rendering + ARIA |
| **Accessibility** | WCAG 2.2 AA: landmarks, skip link, combobox ARIA, live regions, focus management, 4.5:1 contrast, 44px targets, reduced-motion, responsive 320px |
| **Problem Alignment** | Location-aware AQI dashboard, 48h forecast, household profile, AI/rule-based daily routine + indoor hacks + sustainable alternatives + community actions, impact calculator |

## AI Rules Summary

The LLM is instructed (in `src/lib/llm.ts`) to:
- **Recommend**: N95/FFP2 masks, HEPA purifiers, wet mopping, ventilating in low-AQI windows, kitchen exhaust, public transport/EV/cycling, induction cooking
- **Never recommend**: indoor plants (no evidence for PM2.5), ionizers/ozone generators (harmful), steam inhalation (no evidence), "detox" or "cleanse" claims
- **Never** make medical diagnoses or treatment claims
- Give stricter advice when children, seniors, or sensitive members present
- Output ONLY JSON matching the plan schema (JSON mode enforced)

## Limitations & Trade-offs

- Rate limit is in-memory — not shared across serverless instances. Use Redis (Upstash) for production scale.
- CAMS data is modelled, not measured — can diverge significantly from local readings especially in hyperlocal pollution events (crop burning, construction).
- Hindi plan generation depends on AI being available. Rule-based fallback is English-only.
- Exposure and emissions models are illustrative — not substitutes for professional assessment.
- No persistent storage beyond `localStorage` — progress is lost if browser storage is cleared.

## Disclaimer

> **Not medical advice.** Saans provides general public health information based on modelled air quality data and curated guidance. It is not a substitute for professional medical advice, diagnosis, or treatment. Consult a qualified healthcare professional for health concerns related to air pollution.
