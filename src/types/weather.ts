// Core domain types for OutdoorScore.
// These shapes are intentionally normalized away from OpenWeather's raw
// response format — see lib/weather.ts for the mapping layer — so the
// scoring engine and UI never need to know about OpenWeather's quirks.

export type ActivityId = "running" | "cycling" | "hiking" | "cricket";

export interface ActivityDefinition {
  id: ActivityId;
  label: string;
  icon: string; // lucide icon name, resolved in components/icon-map.tsx
}

export interface GeoLocation {
  name: string;
  country: string;
  lat: number;
  lon: number;
}

/** A single normalized weather snapshot, current or forecasted. */
export interface WeatherSnapshot {
  /** Unix timestamp, seconds */
  timestamp: number;
  tempC: number;
  feelsLikeC: number;
  humidityPct: number;
  windSpeedKph: number;
  windGustKph: number | null;
  cloudCoverPct: number;
  /** 0-100, probability of precipitation in this window */
  rainProbabilityPct: number;
  /** mm, expected rain volume if any */
  rainVolumeMm: number;
  uvIndex: number | null;
  condition: WeatherCondition;
  conditionIcon: string; // OpenWeather icon code, e.g. "01d"
}

export type WeatherCondition =
  | "clear"
  | "clouds"
  | "rain"
  | "drizzle"
  | "thunderstorm"
  | "snow"
  | "mist"
  | "fog"
  | "haze"
  | "other";

export interface CurrentWeather extends WeatherSnapshot {
  location: GeoLocation;
  sunriseTs: number;
  sunsetTs: number;
}

export interface ForecastBundle {
  location: GeoLocation;
  hourly: WeatherSnapshot[]; // next ~24-48h, 3h steps from OpenWeather
}

/** Result of scoring one activity against one weather snapshot. */
export interface ActivityScore {
  activityId: ActivityId;
  /** 0-10, one decimal place of precision in practice */
  score: number;
  /** Per-factor contribution, for building dynamic explanations & insights */
  factors: ScoreFactor[];
}

export interface ScoreFactor {
  key: "temperature" | "humidity" | "wind" | "rain" | "cloud";
  /** -1 (very bad) to 1 (ideal), before activity-specific weighting */
  rawSeverity: number;
  /** rawSeverity * weight, what actually moved the score */
  weightedImpact: number;
  label: string; // human-readable, e.g. "Comfortable temperature"
  polarity: "positive" | "neutral" | "negative";
}

export interface BestTimeWindow {
  activityId: ActivityId;
  startTs: number;
  endTs: number;
  score: number;
}

export interface RiskAlert {
  id: string;
  severity: "info" | "warning" | "severe";
  title: string;
  description: string;
}
