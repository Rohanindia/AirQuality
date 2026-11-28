'use client';

import { useEffect, useState } from 'react';
import { profileSchema, type Profile } from '@/lib/schemas';
import { saveProfile, loadProfile, clearAllData } from '@/lib/storage';

interface ProfileFormProps {
  onSubmit: (profile: Profile) => void;
  isLoading: boolean;
}

const defaults: Profile = {
  mode: 'family',
  childrenUnder12: 0,
  seniors60Plus: 0,
  hasSensitiveMember: false,
  commuteMode: 'bus',
  commuteKm: 10,
  commuteDaysPerWeek: 5,
  homeType: 'apartment',
  cookingFuel: 'lpg-png',
  winterHeating: 'none',
  hasAirPurifier: false,
  budget: 'free',
  language: 'en',
};

function FieldRow({ label, htmlFor, children, hint }: { label: string; htmlFor: string; children: React.ReactNode; hint?: string }) {
  const hintId = hint ? `${htmlFor}-hint` : undefined;
  return (
    <div className="grid gap-1">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {hint && <p id={hintId} className="text-xs text-[var(--color-muted)]">{hint}</p>}
      {children}
    </div>
  );
}

function Select({ id, value, onChange, options, 'aria-describedby': ariaDescribedby }: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  'aria-describedby'?: string;
}) {
  return (
    <select
      id={id}
      value={value}
      onChange={e => onChange(e.target.value)}
      aria-describedby={ariaDescribedby}
      className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-3 text-sm focus:border-[var(--color-primary)] focus:outline-none"
    >
      {options.map(o => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

export default function ProfileForm({ onSubmit, isLoading }: ProfileFormProps) {
  const [profile, setProfile] = useState<Profile>(defaults);
  const [cleared, setCleared] = useState(false);

  useEffect(() => {
    const saved = loadProfile();
    if (saved) {
      const merged = profileSchema.safeParse({ ...defaults, ...saved });
      if (merged.success) setProfile(merged.data);
    }
  }, []);

  const set = <K extends keyof Profile>(key: K, value: Profile[K]) => {
    setProfile(prev => {
      const next = { ...prev, [key]: value };
      saveProfile(next);
      return next;
    });
  };

  const handleClear = () => {
    clearAllData();
    setProfile(defaults);
    setCleared(true);
    setTimeout(() => setCleared(false), 2000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(profile);
  };

  return (
    <form onSubmit={handleSubmit} noValidate aria-label="Lifestyle profile form">
      <div className="grid gap-5 sm:grid-cols-2">
        {/* Mode */}
        <FieldRow label="Mode" htmlFor="profile-mode">
          <Select
            id="profile-mode"
            value={profile.mode}
            onChange={v => set('mode', v as Profile['mode'])}
            options={[
              { value: 'family', label: 'Family / Individual' },
              { value: 'community', label: 'Community / RWA' },
            ]}
          />
        </FieldRow>

        {/* Budget */}
        <FieldRow label="Budget for new items" htmlFor="profile-budget">
          <Select
            id="profile-budget"
            value={profile.budget}
            onChange={v => set('budget', v as Profile['budget'])}
            options={[
              { value: 'free', label: 'Free only (no purchases)' },
              { value: 'low', label: 'Low (under ₹2000)' },
              { value: 'flexible', label: 'Flexible' },
            ]}
          />
        </FieldRow>

        {/* Children */}
        <FieldRow label="Children under 12" htmlFor="profile-children">
          <input
            id="profile-children"
            type="number"
            min={0}
            max={20}
            value={profile.childrenUnder12}
            onChange={e => set('childrenUnder12', Math.max(0, parseInt(e.target.value, 10) || 0))}
            className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-3 text-sm focus:border-[var(--color-primary)] focus:outline-none"
          />
        </FieldRow>

        {/* Seniors */}
        <FieldRow label="Seniors aged 60+" htmlFor="profile-seniors">
          <input
            id="profile-seniors"
            type="number"
            min={0}
            max={20}
            value={profile.seniors60Plus}
            onChange={e => set('seniors60Plus', Math.max(0, parseInt(e.target.value, 10) || 0))}
            className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-3 text-sm focus:border-[var(--color-primary)] focus:outline-none"
          />
        </FieldRow>

        {/* Sensitive member */}
        <div className="sm:col-span-2">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              id="profile-sensitive"
              type="checkbox"
              checked={profile.hasSensitiveMember}
              onChange={e => set('hasSensitiveMember', e.target.checked)}
              className="mt-0.5 h-5 w-5 rounded accent-[var(--color-primary)]"
            />
            <span className="text-sm">
              <span className="font-medium">Someone is more sensitive to air pollution</span>
              <span className="block text-xs text-[var(--color-muted)]">
                Asthma, heart/lung condition, or pregnancy
              </span>
            </span>
          </label>
        </div>

        {/* Commute mode */}
        <FieldRow label="Main commute mode" htmlFor="profile-commute-mode">
          <Select
            id="profile-commute-mode"
            value={profile.commuteMode}
            onChange={v => set('commuteMode', v as Profile['commuteMode'])}
            options={[
              { value: 'walk', label: 'Walk' },
              { value: 'cycle', label: 'Cycle / Bicycle' },
              { value: 'two-wheeler', label: 'Two-wheeler (scooter/motorcycle)' },
              { value: 'car', label: 'Car (petrol/diesel)' },
              { value: 'bus', label: 'Bus / Shared transport' },
              { value: 'metro', label: 'Metro / Rail' },
              { value: 'work-from-home', label: 'Work from home' },
            ]}
          />
        </FieldRow>

        {/* Commute km */}
        {profile.commuteMode !== 'work-from-home' && (
          <FieldRow label="One-way commute distance (km)" htmlFor="profile-commute-km">
            <input
              id="profile-commute-km"
              type="number"
              min={0}
              max={200}
              step={0.5}
              value={profile.commuteKm}
              onChange={e => set('commuteKm', Math.max(0, parseFloat(e.target.value) || 0))}
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-3 text-sm focus:border-[var(--color-primary)] focus:outline-none"
            />
          </FieldRow>
        )}

        {/* Commute days */}
        {profile.commuteMode !== 'work-from-home' && (
          <FieldRow label="Commute days per week" htmlFor="profile-commute-days">
            <input
              id="profile-commute-days"
              type="number"
              min={0}
              max={7}
              value={profile.commuteDaysPerWeek}
              onChange={e => set('commuteDaysPerWeek', Math.min(7, Math.max(0, parseInt(e.target.value, 10) || 0)))}
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-3 text-sm focus:border-[var(--color-primary)] focus:outline-none"
            />
          </FieldRow>
        )}

        {/* Home type */}
        <FieldRow label="Home type" htmlFor="profile-home-type">
          <Select
            id="profile-home-type"
            value={profile.homeType}
            onChange={v => set('homeType', v as Profile['homeType'])}
            options={[
              { value: 'apartment', label: 'Apartment / Flat' },
              { value: 'house', label: 'Independent house / Villa' },
            ]}
          />
        </FieldRow>

        {/* Cooking fuel */}
        <FieldRow label="Cooking fuel" htmlFor="profile-cooking">
          <Select
            id="profile-cooking"
            value={profile.cookingFuel}
            onChange={v => set('cookingFuel', v as Profile['cookingFuel'])}
            options={[
              { value: 'lpg-png', label: 'LPG / PNG (gas stove)' },
              { value: 'induction-electric', label: 'Induction / Electric' },
              { value: 'wood-dung-coal', label: 'Wood / Dung / Coal (chulha)' },
            ]}
          />
        </FieldRow>

        {/* Winter heating */}
        <FieldRow label="Winter heating" htmlFor="profile-heating">
          <Select
            id="profile-heating"
            value={profile.winterHeating}
            onChange={v => set('winterHeating', v as Profile['winterHeating'])}
            options={[
              { value: 'none', label: 'None / blankets only' },
              { value: 'electric', label: 'Electric heater / heat pump' },
              { value: 'wood-coal', label: 'Wood / coal burning (angithi)' },
            ]}
          />
        </FieldRow>

        {/* Air purifier */}
        <div>
          <label className="flex cursor-pointer items-center gap-3">
            <input
              id="profile-purifier"
              type="checkbox"
              checked={profile.hasAirPurifier}
              onChange={e => set('hasAirPurifier', e.target.checked)}
              className="h-5 w-5 rounded accent-[var(--color-primary)]"
            />
            <span className="text-sm font-medium">I have an air purifier</span>
          </label>
        </div>

        {/* Language */}
        <FieldRow label="Plan language" htmlFor="profile-language">
          <Select
            id="profile-language"
            value={profile.language}
            onChange={v => set('language', v as Profile['language'])}
            options={[
              { value: 'en', label: 'English' },
              { value: 'hi', label: 'हिन्दी (Hindi)' },
            ]}
          />
        </FieldRow>
      </div>

      {/* Actions */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={isLoading}
          className="flex-1 rounded-xl bg-[var(--color-primary)] px-6 py-3 font-semibold text-white hover:opacity-90 focus-visible:outline-2 disabled:opacity-50 sm:flex-none"
          aria-busy={isLoading}
        >
          {isLoading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Generating plan…
            </span>
          ) : (
            '✦ Generate my plan'
          )}
        </button>
        <button
          type="button"
          onClick={handleClear}
          className="rounded-xl border border-[var(--color-border)] px-4 py-3 text-sm hover:bg-[var(--color-border)] focus-visible:outline-2"
          aria-live="polite"
        >
          {cleared ? '✓ Cleared' : 'Clear my data'}
        </button>
      </div>
    </form>
  );
}
