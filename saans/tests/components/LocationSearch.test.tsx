import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// Minimal mock for LocationSearch — just tests ARIA combobox pattern
vi.mock('@/lib/constants', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/constants')>();
  return {
    ...actual,
    QUICK_CITIES: [
      { name: 'Delhi', lat: 28.61, lon: 77.21 },
    ],
  };
});

global.fetch = vi.fn();

import LocationSearch from '@/components/LocationSearch';

describe('LocationSearch — ARIA combobox', () => {
  const onSelect = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => [
        { id: 1, name: 'Mumbai', latitude: 19.07, longitude: 72.87, country: 'India', admin1: 'Maharashtra' },
        { id: 2, name: 'Mumbai Suburban', latitude: 19.1, longitude: 72.9, country: 'India', admin1: 'Maharashtra' },
      ],
    });
  });

  it('renders input with combobox role', () => {
    render(<LocationSearch onSelect={onSelect} />);
    expect(screen.getByRole('combobox')).toBeInTheDocument();
  });

  it('renders quick city chip for Delhi', () => {
    render(<LocationSearch onSelect={onSelect} />);
    expect(screen.getByRole('button', { name: 'Delhi' })).toBeInTheDocument();
  });

  it('calls onSelect when Delhi chip clicked', async () => {
    render(<LocationSearch onSelect={onSelect} />);
    await userEvent.click(screen.getByRole('button', { name: 'Delhi' }));
    expect(onSelect).toHaveBeenCalledWith({ name: 'Delhi', lat: 28.61, lon: 77.21 });
  });

  it('combobox has aria-expanded=false initially', () => {
    render(<LocationSearch onSelect={onSelect} />);
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
  });

  it('has label for the input', () => {
    render(<LocationSearch onSelect={onSelect} />);
    expect(screen.getByLabelText(/search any city/i)).toBeInTheDocument();
  });

  it('has geolocation button with aria-label', () => {
    render(<LocationSearch onSelect={onSelect} />);
    expect(screen.getByRole('button', { name: /use my current location/i })).toBeInTheDocument();
  });
});
