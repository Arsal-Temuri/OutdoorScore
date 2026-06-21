import type {
  ActivityId,
  ActivityScore,
  ScoreFactor,
  WeatherSnapshot,
} from "@/types/weather";

/**
 * Scoring model
 * -------------
 * Each weather factor is first converted to a "severity" curve independent
 * of activity: -1 = as bad as it gets, 0 = neutral, 1 = ideal. The curve
 * shape differs per factor (temperature is a bell curve around an ideal,
 * rain/wind are monotonic decays).
 *
 * Each activity then applies its own *weights* to those same severities.
 * This is what makes cricket hate rain far more than cycling does, while
 * cycling cares about wind far more than hiking does — same inputs,
 * different lenses.
 *
 * Final score = 5 + 5 * weightedSum, clamped to [0, 10].
 * A weightedSum of 0 (perfectly neutral conditions) lands at 5/10, +1
 * (everything ideal) at 10/10, -1 (everything terrible) at 0/10.
 */

interface ActivityWeights {
  temperature: number;
  humidity: number;
  wind: number;
  rain: number;
  cloud: number;
}

interface ActivityProfile {
  weights: ActivityWeights;
  /** Ideal temperature band in Celsius for this activity */
  idealTempC: [number, number];
  /** Temperature beyond which discomfort is most severe (tunes curve width) */
  tempTolerance: number;
}

const ACTIVITY_PROFILES: Record<ActivityId, ActivityProfile> = {
  running: {
    weights: { temperature: 0.34, humidity: 0.26, wind: 0.1, rain: 0.22, cloud: 0.08 },
    idealTempC: [8, 18],
    tempTolerance: 14,
  },
  cycling: {
    weights: { temperature: 0.22, humidity: 0.1, wind: 0.36, rain: 0.24, cloud: 0.08 },
    idealTempC: [10, 24],
    tempTolerance: 16,
  },
  hiking: {
    weights: { temperature: 0.24, humidity: 0.14, wind: 0.14, rain: 0.38, cloud: 0.1 },
    idealTempC: [6, 22],
    tempTolerance: 18,
  },
  cricket: {
    weights: { temperature: 0.18, humidity: 0.12, wind: 0.16, rain: 0.48, cloud: 0.06 },
    idealTempC: [18, 30],
    tempTolerance: 12,
  },
};

/** Bell-curve severity: 1 at the ideal band, decaying outward. */
function temperatureSeverity(
  tempC: number,
  idealBand: [number, number],
  tolerance: number,
): number {
  const [lo, hi] = idealBand;
  if (tempC >= lo && tempC <= hi) return 1;
  const distance = tempC < lo ? lo - tempC : tempC - hi;
  const severity = 1 - (distance / tolerance) * 1.4;
  return Math.max(-1, Math.min(1, severity));
}

/** Monotonic decay: ideal at/below a comfortable threshold, worsening past it. */
function decaySeverity(value: number, comfortable: number, harsh: number): number {
  if (value <= comfortable) return 1;
  if (value >= harsh) return -1;
  const span = harsh - comfortable;
  const progress = (value - comfortable) / span;
  return 1 - progress * 2;
}

function computeFactors(
  snapshot: WeatherSnapshot,
  profile: ActivityProfile,
): ScoreFactor[] {
  const tempSeverity = temperatureSeverity(
    snapshot.tempC,
    profile.idealTempC,
    profile.tempTolerance,
  );
  const humiditySeverity = decaySeverity(snapshot.humidityPct, 45, 90);
  const windSeverity = decaySeverity(snapshot.windSpeedKph, 12, 45);
  const rainSeverity = decaySeverity(snapshot.rainProbabilityPct, 8, 75);
  const cloudSeverity = decaySeverity(snapshot.cloudCoverPct, 60, 100) * 0.6; // mild factor

  const factors: ScoreFactor[] = [
    {
      key: "temperature",
      rawSeverity: tempSeverity,
      weightedImpact: tempSeverity * profile.weights.temperature,
      label: temperatureLabel(snapshot.tempC, profile.idealTempC),
      polarity: polarityOf(tempSeverity),
    },
    {
      key: "humidity",
      rawSeverity: humiditySeverity,
      weightedImpact: humiditySeverity * profile.weights.humidity,
      label: humidityLabel(snapshot.humidityPct),
      polarity: polarityOf(humiditySeverity),
    },
    {
      key: "wind",
      rawSeverity: windSeverity,
      weightedImpact: windSeverity * profile.weights.wind,
      label: windLabel(snapshot.windSpeedKph),
      polarity: polarityOf(windSeverity),
    },
    {
      key: "rain",
      rawSeverity: rainSeverity,
      weightedImpact: rainSeverity * profile.weights.rain,
      label: rainLabel(snapshot.rainProbabilityPct),
      polarity: polarityOf(rainSeverity),
    },
    {
      key: "cloud",
      rawSeverity: cloudSeverity,
      weightedImpact: cloudSeverity * profile.weights.cloud,
      label: cloudLabel(snapshot.cloudCoverPct),
      polarity: polarityOf(cloudSeverity),
    },
  ];

  return factors;
}

function polarityOf(severity: number): ScoreFactor["polarity"] {
  if (severity > 0.25) return "positive";
  if (severity < -0.25) return "negative";
  return "neutral";
}

function temperatureLabel(tempC: number, idealBand: [number, number]): string {
  const [lo, hi] = idealBand;
  if (tempC >= lo && tempC <= hi) return "Comfortable temperature";
  if (tempC < lo) return tempC < lo - 8 ? "Quite cold" : "A little cool";
  return tempC > hi + 8 ? "Very hot" : "A bit warm";
}

function humidityLabel(humidityPct: number): string {
  if (humidityPct <= 45) return "Low humidity";
  if (humidityPct <= 70) return "Moderate humidity";
  return "High humidity";
}

function windLabel(windKph: number): string {
  if (windKph <= 12) return "Light winds";
  if (windKph <= 25) return "Breezy conditions";
  if (windKph <= 45) return "Strong winds";
  return "Severe winds";
}

function rainLabel(rainProbabilityPct: number): string {
  if (rainProbabilityPct <= 8) return "Low rain risk";
  if (rainProbabilityPct <= 35) return "Slight rain chance";
  if (rainProbabilityPct <= 75) return "Rain likely";
  return "Heavy rain expected";
}

function cloudLabel(cloudCoverPct: number): string {
  if (cloudCoverPct <= 30) return "Mostly clear skies";
  if (cloudCoverPct <= 70) return "Partly cloudy";
  return "Overcast skies";
}

/** Score a single activity against a single weather snapshot. */
export function scoreActivity(
  activityId: ActivityId,
  snapshot: WeatherSnapshot,
): ActivityScore {
  const profile = ACTIVITY_PROFILES[activityId];
  const factors = computeFactors(snapshot, profile);
  const weightedSum = factors.reduce((sum, f) => sum + f.weightedImpact, 0);
  const score = clampScore(5 + 5 * weightedSum);
  return { activityId, score, factors };
}

/** Score every known activity against a single snapshot, ranked best-first. */
export function scoreAllActivities(snapshot: WeatherSnapshot): ActivityScore[] {
  const ids: ActivityId[] = ["running", "cycling", "hiking", "cricket"];
  return ids
    .map((id) => scoreActivity(id, snapshot))
    .sort((a, b) => b.score - a.score);
}

function clampScore(value: number): number {
  return Math.round(Math.max(0, Math.min(10, value)) * 10) / 10;
}

export { ACTIVITY_PROFILES };
