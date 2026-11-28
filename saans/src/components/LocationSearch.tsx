'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { QUICK_CITIES } from '@/lib/constants';

interface Location {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
}

interface LocationSearchProps {
  onSelect: (location: { name: string; lat: number; lon: number }) => void;
}

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export default function LocationSearch({ onSelect }: LocationSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Location[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [geoError, setGeoError] = useState('');
  const [status, setStatus] = useState('');

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const skipNextFetchRef = useRef(false);
  const [selectedCity, setSelectedCity] = useState<string>('');
  const listboxId = 'location-listbox';
  const statusId = 'location-status';

  const debouncedQuery = useDebounce(query, 350);

  const fetchSuggestions = useCallback(async (q: string) => {
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      return;
    }
    if (q.length < 2) {
      setResults([]);
      setIsOpen(false);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`, {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error('Geocoding failed');
      const data = (await res.json()) as Location[];
      setResults(data);
      setIsOpen(data.length > 0);
      setActiveIndex(-1);
      setStatus(data.length > 0 ? `${data.length} suggestions available.` : 'No results found.');
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setResults([]);
        setIsOpen(false);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchSuggestions(debouncedQuery);
  }, [debouncedQuery, fetchSuggestions]);

  const handleSelect = useCallback((loc: Location) => {
    skipNextFetchRef.current = true;
    setSelectedCity(loc.name);
    setQuery(`${loc.name}${loc.admin1 ? ', ' + loc.admin1 : ''}${loc.country ? ', ' + loc.country : ''}`);
    setIsOpen(false);
    setResults([]);
    onSelect({ name: loc.name, lat: loc.latitude, lon: loc.longitude });
  }, [onSelect]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(i => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      const loc = results[activeIndex];
      if (loc) handleSelect(loc);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  }, [isOpen, results, activeIndex, handleSelect]);

  // Scroll active item into view
  useEffect(() => {
    if (activeIndex >= 0 && listRef.current) {
      const item = listRef.current.children[activeIndex] as HTMLElement;
      item?.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex]);

  const handleUseMyLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }
    setGeoError('');
    setStatus('Getting your location…');
    navigator.geolocation.getCurrentPosition(
      pos => {
        const lat = Math.round(pos.coords.latitude * 100) / 100;
        const lon = Math.round(pos.coords.longitude * 100) / 100;
        skipNextFetchRef.current = true;
        setSelectedCity('');
        setQuery(`My location (${lat}, ${lon})`);
        setIsOpen(false);
        setStatus('Location detected.');
        onSelect({ name: `My location`, lat, lon });
      },
      err => {
        setGeoError(err.code === 1 ? 'Location access denied.' : 'Could not get your location.');
        setStatus('');
      },
      { timeout: 10000 },
    );
  }, [onSelect]);

  const optionId = (i: number) => `location-option-${i}`;

  return (
    <div className="space-y-4">
      {/* Quick city chips */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Quick city selection">
        {QUICK_CITIES.map(city => {
          const isActive = selectedCity === city.name;
          return (
            <button
              key={city.name}
              onClick={() => {
                skipNextFetchRef.current = true;
                setSelectedCity(city.name);
                setQuery(city.name);
                setIsOpen(false);
                setResults([]);
                onSelect({ name: city.name, lat: city.lat, lon: city.lon });
              }}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 ${
                isActive
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white shadow-sm'
                  : 'border-[var(--color-border)] bg-[var(--color-background)] hover:border-[var(--color-primary)]/50 hover:bg-[var(--color-border)]/60'
              }`}
              type="button"
            >
              {city.name}
            </button>
          );
        })}
      </div>

      {/* Combobox */}
      <div className="relative">
        <label htmlFor="location-input" className="block text-sm font-medium mb-1.5">
          Search any city worldwide
        </label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <svg
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
              <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <input
              ref={inputRef}
              id="location-input"
              type="text"
              role="combobox"
              aria-expanded={isOpen}
              aria-controls={listboxId}
              aria-activedescendant={activeIndex >= 0 ? optionId(activeIndex) : undefined}
              aria-autocomplete="list"
              aria-describedby={statusId}
              value={query}
              onChange={e => {
                setSelectedCity('');
                setQuery(e.target.value);
              }}
              onKeyDown={handleKeyDown}
              onBlur={() => setTimeout(() => setIsOpen(false), 150)}
              onFocus={() => { if (results.length > 0) setIsOpen(true); }}
              placeholder="e.g. Mumbai, Dhaka, Lahore…"
              autoComplete="off"
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] pl-10 pr-10 py-3 text-sm transition-colors focus:border-[var(--color-primary)] focus:outline-none"
            />
            {isLoading && (
              <span
                className="absolute right-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              >
                <svg className="animate-spin h-4 w-4 text-[var(--color-muted)]" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleUseMyLocation}
            className="shrink-0 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] px-4 py-3 text-sm font-medium hover:bg-[var(--color-border)] focus-visible:outline-2"
            aria-label="Use my current location"
            title="Use my location"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
              <path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Status for screen readers */}
        <div id={statusId} aria-live="polite" className="sr-only">
          {status}
        </div>

        {/* Error */}
        {geoError && (
          <p className="mt-1 text-xs text-[var(--color-danger)]" role="alert">
            {geoError}
          </p>
        )}

        {/* Dropdown */}
        {isOpen && results.length > 0 && (
          <ul
            ref={listRef}
            id={listboxId}
            role="listbox"
            aria-label="Location suggestions"
            className="absolute z-50 mt-1 w-full overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] shadow-lg"
          >
            {results.map((loc, i) => (
              <li
                key={loc.id}
                id={optionId(i)}
                role="option"
                aria-selected={i === activeIndex}
                onMouseDown={() => handleSelect(loc)}
                onMouseEnter={() => setActiveIndex(i)}
                className={`cursor-pointer px-4 py-3 text-sm ${i === activeIndex ? 'bg-[var(--color-primary)] text-white' : 'hover:bg-[var(--color-border)]'}`}
              >
                <span className="font-medium">{loc.name}</span>
                {(loc.admin1 || loc.country) && (
                  <span className={`ml-1 text-xs ${i === activeIndex ? 'opacity-80' : 'text-[var(--color-muted)]'}`}>
                    {[loc.admin1, loc.country].filter(Boolean).join(', ')}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
