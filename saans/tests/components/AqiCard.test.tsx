import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import AqiCard from '@/components/AqiCard';
import type { AirQualityData } from '@/lib/schemas';

function makeAqiData(aqi: number): AirQualityData {
  return {
    current: {
      us_aqi: aqi,
      pm2_5: 55.3,
      pm10: 90.1,
      us_aqi_pm2_5: aqi,
      us_aqi_pm10: 60,
      us_aqi_o3: 20,
      us_aqi_no2: 15,
      us_aqi_so2: 5,
      us_aqi_co: 3,
      time: '2024-01-01T12:00',
    },
    hourly: {
      time: new Array(48).fill('2024-01-01T00:00'),
      us_aqi: new Array(48).fill(aqi),
      pm2_5: new Array(48).fill(55),
      pm10: new Array(48).fill(90),
    },
    timezone: 'Asia/Kolkata',
  };
}

describe('AqiCard', () => {
  it('renders location name', () => {
    render(<AqiCard data={makeAqiData(150)} locationName="Delhi" />);
    expect(screen.getByText('Delhi')).toBeInTheDocument();
  });

  it('renders AQI value prominently', () => {
    render(<AqiCard data={makeAqiData(150)} locationName="Delhi" />);
    expect(screen.getByText('150')).toBeInTheDocument();
  });

  it('shows correct category label', () => {
    render(<AqiCard data={makeAqiData(150)} locationName="Delhi" />);
    expect(screen.getByText('Unhealthy for Sensitive Groups')).toBeInTheDocument();
  });

  it('shows Good category for AQI 25', () => {
    render(<AqiCard data={makeAqiData(25)} locationName="Shimla" />);
    expect(screen.getByText('Good')).toBeInTheDocument();
  });

  it('renders PM2.5 value', () => {
    render(<AqiCard data={makeAqiData(150)} locationName="Delhi" />);
    expect(screen.getByText(/55\.3/)).toBeInTheDocument();
  });

  it('renders PM10 value', () => {
    render(<AqiCard data={makeAqiData(150)} locationName="Delhi" />);
    expect(screen.getByText(/90\.1/)).toBeInTheDocument();
  });

  it('renders section with aria-label', () => {
    render(<AqiCard data={makeAqiData(150)} locationName="Delhi" />);
    expect(screen.getByRole('region', { name: /air quality index for delhi/i })).toBeInTheDocument();
  });

  it('shows best and worst time windows', () => {
    render(<AqiCard data={makeAqiData(150)} locationName="Delhi" />);
    // The chart windows section should render since hourly data is available
    expect(screen.getByText(/best time/i)).toBeInTheDocument();
  });

  it('renders modelled data attribution', () => {
    render(<AqiCard data={makeAqiData(150)} locationName="Delhi" />);
    expect(screen.getByText(/modelled/i)).toBeInTheDocument();
  });
});
