'use client';

import { useEffect, useRef } from 'react';
import ActionCard from './ActionCard';
import ShareButton from './ShareButton';
import type { Plan, AirQualityData } from '@/lib/schemas';
import { getAqiCategory } from '@/lib/aqi';

interface PlanViewProps {
  plan: Plan;
  aqi: AirQualityData;
  source: 'ai' | 'rules';
  locationName: string;
  note?: string;
}

const riskColors: Record<Plan['riskLevel'], string> = {
  low: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  moderate: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  high: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
  'very-high': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  severe: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
};

const riskLabels: Record<Plan['riskLevel'], string> = {
  low: '🟢 Low risk',
  moderate: '🟡 Moderate risk',
  high: '🟠 High risk',
  'very-high': '🔴 Very high risk',
  severe: '🟣 Severe risk',
};

function Section({ title, children, id }: { title: string; children: React.ReactNode; id?: string }) {
  return (
    <section aria-labelledby={id ? `${id}-heading` : undefined} className="space-y-3">
      <h3 id={id ? `${id}-heading` : undefined} className="font-semibold text-base">
        {title}
      </h3>
      {children}
    </section>
  );
}

export default function PlanView({ plan, aqi, source, locationName, note }: PlanViewProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const aqiValue = aqi.current.us_aqi ?? 0;
  const aqiCat = getAqiCategory(aqiValue);

  // Move focus to plan heading after generation
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const routineSections = [
    { key: 'morning', label: '🌅 Morning', actions: plan.dailyRoutine.morning },
    { key: 'commute', label: '🚌 Commute', actions: plan.dailyRoutine.commute },
    { key: 'daytime', label: '☀️ Daytime', actions: plan.dailyRoutine.daytime },
    { key: 'evening', label: '🌇 Evening', actions: plan.dailyRoutine.evening },
    { key: 'night', label: '🌙 Night', actions: plan.dailyRoutine.night },
  ] as const;

  return (
    <article aria-label="Your air quality action plan" className="space-y-8">
      {/* Header */}
      <div>
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${source === 'ai' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'}`}
          >
            {source === 'ai' ? '✦ AI-personalized' : '📋 Rule-based plan'}
          </span>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${riskColors[plan.riskLevel]}`}>
            {riskLabels[plan.riskLevel]}
          </span>
          <span
            className="rounded-full px-3 py-1 text-xs font-semibold"
            style={{ backgroundColor: aqiCat.color, color: aqiCat.textColor }}
          >
            AQI {aqiValue} · {aqiCat.label}
          </span>
        </div>

        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-bold leading-snug focus:outline-none"
        >
          {plan.headline}
        </h2>

        <p className="mt-2 text-[var(--color-muted)]">{plan.summary}</p>

        {note && (
          <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200" role="note">
            ℹ️ {note}
          </p>
        )}
      </div>

      {/* Daily Routine */}
      <Section title="📅 Low-Emission Daily Routine" id="daily-routine">
        {routineSections.map(({ key, label, actions }) => {
          if (actions.length === 0) return null;
          return (
            <div key={key}>
              <h4 className="text-sm font-semibold text-[var(--color-muted)] mb-2">{label}</h4>
              <div className="space-y-2">
                {actions.map(action => (
                  <ActionCard key={action.id} action={action} />
                ))}
              </div>
            </div>
          );
        })}
      </Section>

      {/* Indoor Hacks */}
      {plan.indoorHacks.length > 0 && (
        <Section title="🏠 Indoor Air Hacks" id="indoor-hacks">
          <p className="text-xs text-[var(--color-muted)]">Sorted free → low → medium cost</p>
          <div className="space-y-2">
            {plan.indoorHacks.map(action => (
              <ActionCard key={action.id} action={action} />
            ))}
          </div>
        </Section>
      )}

      {/* Sustainable Alternatives */}
      {plan.sustainableAlternatives.length > 0 && (
        <Section title="♻️ Sustainable Alternatives" id="sustainable-alts">
          <div className="space-y-2">
            {plan.sustainableAlternatives.map(action => (
              <ActionCard key={action.id} action={action} />
            ))}
          </div>
        </Section>
      )}

      {/* Community Actions */}
      {plan.communityActions.length > 0 && (
        <Section title="🤝 Community Actions" id="community-actions">
          <div className="space-y-2">
            {plan.communityActions.map(action => (
              <ActionCard key={action.id} action={action} />
            ))}
          </div>
        </Section>
      )}

      {/* Share */}
      <Section title="Share your plan">
        <ShareButton plan={plan} locationName={locationName} aqi={aqiValue} />
      </Section>
    </article>
  );
}
