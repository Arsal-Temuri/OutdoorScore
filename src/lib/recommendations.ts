import type {
  ActivityId,
  ActivityScore,
  BestTimeWindow,
  RiskAlert,
  WeatherSnapshot,
} from "@/types/weather";
import { scoreActivity, scoreAllActivities } from "@/lib/scoring";

export const ACTIVITY_LABEL: Record<ActivityId, string> = {
  running: "Running",
  cycling: "Cycling",
  hiking: "Hiking",
  cricket: "Cricket",
};

/**
 * Builds the natural-language explanation for the "Best Activity Today"
 * hero. Entirely derived from the winning score's factors — nothing here
 * is a canned template string per activity.
 */
export function explainScore(score: ActivityScore): string {
  const positives = score.factors
    .filter((f) => f.polarity === "positive")
    .sort((a, b) => b.weightedImpact - a.weightedImpact);
  const negatives = score.factors
    .filter((f) => f.polarity === "negative")
    .sort((a, b) => a.weightedImpact - b.weightedImpact);

  const lead = positives.slice(0, 2).map((f) => f.label.toLowerCase());
  const caveat = negatives[0]?.label.toLowerCase();

  if (lead.length === 0 && !caveat) {
    return "Conditions are unremarkable — nothing strongly helps or hurts right now.";
  }

  const leadText =
    lead.length === 2
      ? `${capitalize(lead[0])} and ${lead[1]}`
      : lead.length === 1
        ? capitalize(lead[0])
        : "Conditions are mixed";

  if (score.score >= 8) {
    return caveat
      ? `${leadText} make for ideal conditions, with only ${caveat} to keep in mind.`
      : `${leadText} make conditions ideal right now.`;
  }
  if (score.score >= 6) {
    return caveat
      ? `${leadText} work in your favor, though ${caveat} takes a little off the top.`
      : `${leadText} make this a solid window.`;
  }
  if (score.score >= 4) {
    return caveat
      ? `${caveat ? capitalize(caveat) : "Mixed conditions"} holds this back, even with ${lead[0] ?? "some upside"}.`
      : "Conditions are middling — workable, but not ideal.";
  }
  return caveat
    ? `${capitalize(caveat)} makes this a difficult window.`
    : "Conditions are working against you right now.";
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** The single top-ranked activity for the current snapshot. */
export function getBestActivity(snapshot: WeatherSnapshot): ActivityScore {
  return scoreAllActivities(snapshot)[0];
}

/**
 * Scans an hourly forecast and finds the best contiguous (or single) window
 * for each activity within the lookahead horizon. "Best" = highest single
 * score in the window; ties broken by earliest occurrence.
 */
export function findBestTimeWindows(
  hourly: WeatherSnapshot[],
  lookaheadHours = 24,
): BestTimeWindow[] {
  const horizonMs = lookaheadHours * 60 * 60 * 1000;
  const now = hourly[0]?.timestamp ? hourly[0].timestamp * 1000 : Date.now();
  const relevant = hourly.filter((s) => s.timestamp * 1000 - now <= horizonMs);
  const pool = relevant.length > 0 ? relevant : hourly;

  const activityIds: ActivityId[] = ["running", "cycling", "hiking", "cricket"];

  return activityIds.map((activityId) => {
    let best: { snapshot: WeatherSnapshot; score: number } | null = null;
    for (const snapshot of pool) {
      const { score } = scoreActivity(activityId, snapshot);
      if (!best || score > best.score) {
        best = { snapshot, score };
      }
    }
    const fallback = pool[0];
    const chosen = best ?? { snapshot: fallback, score: 5 };
    // Each forecast step represents a 3h window in OpenWeather's 5-day API.
    const startTs = chosen.snapshot.timestamp;
    const endTs = startTs + 3 * 60 * 60;
    return {
      activityId,
      startTs,
      endTs,
      score: chosen.score,
    };
  });
}

interface RiskThresholds {
  extremeHeatC: number;
  highUv: number;
  heavyRainPct: number;
  strongWindKph: number;
}

const DEFAULT_THRESHOLDS: RiskThresholds = {
  extremeHeatC: 36,
  highUv: 8,
  heavyRainPct: 70,
  strongWindKph: 40,
};

/** Generates risk alerts purely from threshold comparisons against live data. */
export function generateRiskAlerts(
  snapshot: WeatherSnapshot,
  thresholds: RiskThresholds = DEFAULT_THRESHOLDS,
): RiskAlert[] {
  const alerts: RiskAlert[] = [];

  if (snapshot.tempC >= thresholds.extremeHeatC) {
    alerts.push({
      id: "extreme-heat",
      severity: "severe",
      title: "Extreme heat",
      description: `Temperature is ${Math.round(snapshot.tempC)}°C. Limit prolonged outdoor effort and stay hydrated.`,
    });
  }

  if (snapshot.uvIndex !== null && snapshot.uvIndex >= thresholds.highUv) {
    alerts.push({
      id: "high-uv",
      severity: "warning",
      title: "High UV exposure",
      description: `UV index is ${Math.round(snapshot.uvIndex)}. Sun protection is strongly advised for midday activity.`,
    });
  }

  if (snapshot.rainProbabilityPct >= thresholds.heavyRainPct) {
    alerts.push({
      id: "heavy-rain",
      severity: "warning",
      title: "Heavy rain expected",
      description: `Rain probability is ${Math.round(snapshot.rainProbabilityPct)}%. Outdoor plans may need a backup.`,
    });
  }

  if (
    snapshot.windSpeedKph >= thresholds.strongWindKph ||
    (snapshot.windGustKph ?? 0) >= thresholds.strongWindKph + 10
  ) {
    alerts.push({
      id: "strong-wind",
      severity: "warning",
      title: "Strong winds",
      description: `Sustained wind near ${Math.round(snapshot.windSpeedKph)} km/h. Cycling and exposed routes will feel it most.`,
    });
  }

  return alerts;
}

export interface ActivityInsight {
  activityId: ActivityId;
  pros: string[];
  cons: string[];
}

/** Builds pros/cons per activity straight from the factor breakdown. */
export function buildActivityInsights(snapshot: WeatherSnapshot): ActivityInsight[] {
  const scores = scoreAllActivities(snapshot);
  return scores.map((score) => ({
    activityId: score.activityId,
    pros: score.factors
      .filter((f) => f.polarity === "positive")
      .sort((a, b) => b.weightedImpact - a.weightedImpact)
      .map((f) => f.label),
    cons: score.factors
      .filter((f) => f.polarity === "negative")
      .sort((a, b) => a.weightedImpact - b.weightedImpact)
      .map((f) => f.label),
  }));
}
