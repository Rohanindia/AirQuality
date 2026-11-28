'use client';

import { useState, useCallback, lazy, Suspense } from 'react';
import LocationSearch from '@/components/LocationSearch';
import AqiCard from '@/components/AqiCard';
import HourlyChart from '@/components/HourlyChart';
import ProfileForm from '@/components/ProfileForm';
import type { AirQualityData, Plan, PlanResponse, Profile } from '@/lib/schemas';

const PlanView = lazy(() => import('@/components/PlanView'));
const ImpactSimulator = lazy(() => import('@/components/ImpactSimulator'));
const CommuteCalculator = lazy(() => import('@/components/CommuteCalculator'));

interface SelectedLocation {
  name: string;
  lat: number;
  lon: number;
}

interface PlanState {
  source: 'ai' | 'rules';
  plan: Plan;
  note?: string;
}

function LoadingSpinner({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-8 text-[var(--color-muted)]" aria-live="polite" role="status">
      <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
      <span>{label}</span>
    </div>
  );
}

export default function HomePage() {
  const [location, setLocation] = useState<SelectedLocation | null>(null);
  const [aqiData, setAqiData] = useState<AirQualityData | null>(null);
  const [planState, setPlanState] = useState<PlanState | null>(null);
  const [currentProfile, setCurrentProfile] = useState<Profile | null>(null);

  const [aqiLoading, setAqiLoading] = useState(false);
  const [planLoading, setPlanLoading] = useState(false);
  const [aqiError, setAqiError] = useState('');
  const [planError, setPlanError] = useState('');

  const handleLocationSelect = useCallback(async (loc: SelectedLocation) => {
    setLocation(loc);
    setAqiData(null);
    setPlanState(null);
    setAqiError('');

    setAqiLoading(true);
    try {
      const res = await fetch(`/api/air?lat=${loc.lat}&lon=${loc.lon}`);
      if (!res.ok) {
        const err = (await res.json()) as { error: string };
        throw new Error(err.error || 'Failed to load air quality data.');
      }
      const data = (await res.json()) as AirQualityData;
      setAqiData(data);
    } catch (err) {
      setAqiError(err instanceof Error ? err.message : 'Failed to load air quality data.');
    } finally {
      setAqiLoading(false);
    }
  }, []);

  const handleGeneratePlan = useCallback(async (profile: Profile) => {
    if (!location) return;
    setCurrentProfile(profile);
    setPlanError('');
    setPlanLoading(true);

    try {
      const res = await fetch('/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lat: location.lat,
          lon: location.lon,
          locationName: location.name,
          profile,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error: string };
        throw new Error(err.error || 'Failed to generate plan.');
      }
      const data = (await res.json()) as PlanResponse;
      setAqiData(data.aqi);
      setPlanState({ source: data.source, plan: data.plan, note: data.note });
    } catch (err) {
      setPlanError(err instanceof Error ? err.message : 'Could not generate plan. Please try again.');
    } finally {
      setPlanLoading(false);
    }
  }, [location]);

  return (
    <div className="space-y-8">
      {/* Intro */}
      <div className="relative overflow-hidden rounded-3xl border border-[var(--color-border)] bg-gradient-to-b from-blue-500/10 via-[var(--color-card)] to-[var(--color-card)] px-6 py-8 text-center shadow-sm">
        <div className="mx-auto max-w-2xl space-y-3">
          <span className="inline-flex items-center rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-600 dark:text-blue-400">
            Real-Time AQI &amp; Personalized Guidance
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Breathe smarter this winter
          </h2>
          <p className="text-sm sm:text-base text-[var(--color-muted)] max-w-xl mx-auto">
            Get a personalized air quality action plan for your family — low-emission routines,
            indoor air hacks, and sustainable alternatives based on real-time data.
          </p>
        </div>
      </div>

      {/* Step 1: Location */}
      <section
        aria-labelledby="step1-heading"
        className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 shadow-sm"
      >
        <h2 id="step1-heading" className="flex items-center gap-2.5 text-lg font-semibold mb-4">
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-primary)] text-xs font-bold text-white"
          >
            1
          </span>
          Choose your location
        </h2>
        <LocationSearch onSelect={handleLocationSelect} />
      </section>

      {/* AQI Loading */}
      {aqiLoading && <LoadingSpinner label="Loading air quality data…" />}

      {/* AQI Error */}
      {aqiError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200" role="alert">
          {aqiError}
        </div>
      )}

      {/* AQI Dashboard */}
      {aqiData && location && (
        <>
          <AqiCard data={aqiData} locationName={location.name} />
          <HourlyChart
            hourlyAqi={aqiData.hourly.us_aqi}
            hourlyTimes={aqiData.hourly.time}
          />
        </>
      )}

      {/* Step 2: Profile */}
      {aqiData && (
        <section
          aria-labelledby="step2-heading"
          className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 shadow-sm"
        >
          <h2 id="step2-heading" className="flex items-center gap-2.5 text-lg font-semibold mb-1.5">
            <span
              aria-hidden="true"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-primary)] text-xs font-bold text-white"
            >
              2
            </span>
            Tell us about your household
          </h2>
          <p className="text-sm text-[var(--color-muted)] mb-5">
            All fields are optional. Data is saved locally on your device — never sent anywhere.
          </p>
          <ProfileForm onSubmit={handleGeneratePlan} isLoading={planLoading} />
        </section>
      )}

      {/* Plan Loading */}
      {planLoading && <LoadingSpinner label="Generating your personalized plan…" />}

      {/* Plan Error */}
      {planError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200" role="alert">
          {planError}
        </div>
      )}

      {/* Plan */}
      {planState && aqiData && location && (
        <section
          aria-labelledby="step3-heading"
          className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6"
        >
          <h2 id="step3-heading" className="sr-only">Your plan</h2>
          <Suspense fallback={<LoadingSpinner label="Loading plan…" />}>
            <PlanView
              plan={planState.plan}
              aqi={aqiData}
              source={planState.source}
              locationName={location.name}
              note={planState.note}
            />
          </Suspense>
        </section>
      )}

      {/* Impact tools */}
      {aqiData && planState && currentProfile && (
        <div className="space-y-6">
          <Suspense fallback={null}>
            <ImpactSimulator hourlyPm25={aqiData.hourly.pm2_5} />
          </Suspense>
          <Suspense fallback={null}>
            <CommuteCalculator profile={currentProfile} />
          </Suspense>
        </div>
      )}
    </div>
  );
}
