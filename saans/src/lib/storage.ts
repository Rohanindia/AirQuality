import type { Profile } from './schemas';

const PROFILE_KEY = 'saans_profile';
const CHECKED_ACTIONS_KEY = 'saans_checked_actions';

/** Saves the user's lifestyle profile to localStorage. */
export function saveProfile(profile: Partial<Profile>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // localStorage full or unavailable
  }
}

/** Loads the user's saved lifestyle profile from localStorage. */
export function loadProfile(): Partial<Profile> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<Profile>;
  } catch {
    return null;
  }
}

/** Saves checked action IDs to localStorage. */
export function saveCheckedActions(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CHECKED_ACTIONS_KEY, JSON.stringify(ids));
  } catch {
    // fail silently
  }
}

/** Loads checked action IDs from localStorage. */
export function loadCheckedActions(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CHECKED_ACTIONS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as string[];
  } catch {
    return [];
  }
}

/** Clears all Saans data from localStorage. */
export function clearAllData(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(PROFILE_KEY);
    localStorage.removeItem(CHECKED_ACTIONS_KEY);
  } catch {
    // fail silently
  }
}
