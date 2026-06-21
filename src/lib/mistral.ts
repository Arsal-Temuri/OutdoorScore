import type { CurrentWeather, ForecastBundle } from "@/types/weather";
import { scoreAllActivities } from "@/lib/scoring";
import { ACTIVITY_LABEL, findBestTimeWindows } from "@/lib/recommendations";
import { formatTime, formatWindowLabel } from "@/lib/utils";

const MISTRAL_URL = "https://api.mistral.ai/v1/chat/completions";
const MODEL = "mistral-small-latest";

export class MistralApiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "MistralApiError";
    this.status = status;
  }
}

function getApiKey(): string | null {
  const key = process.env.MISTRAL_API_KEY;
  return key && key.length > 0 ? key : null;
}

export function isMistralConfigured(): boolean {
  return getApiKey() !== null;
}

/**
 * Builds a compact, fully-grounded data summary of current conditions and
 * scores. This is injected into the system prompt so Mistral answers from
 * OutdoorScore's actual numbers instead of guessing or inventing weather —
 * the model is told the real temperature, humidity, wind, rain, every
 * activity's score, and the best forecast window per activity, and is
 * instructed to reason only from that.
 */
function buildContextSummary(current: CurrentWeather, forecast: ForecastBundle): string {
  const scores = scoreAllActivities(current);
  const windows = findBestTimeWindows(forecast.hourly);

  const scoreLines = scores
    .map((s) => `- ${ACTIVITY_LABEL[s.activityId]}: ${s.score.toFixed(1)}/10`)
    .join("\n");

  const windowLines = windows
    .map(
      (w) =>
        `- ${ACTIVITY_LABEL[w.activityId]}: best window ${formatWindowLabel(w.startTs, w.endTs)} (score ${w.score.toFixed(1)})`,
    )
    .join("\n");

  const forecastLines = forecast.hourly
    .slice(0, 8)
    .map(
      (h) =>
        `- ${formatTime(h.timestamp)}: ${Math.round(h.tempC)}°C, ${Math.round(h.humidityPct)}% humidity, ${Math.round(h.windSpeedKph)} km/h wind, ${Math.round(h.rainProbabilityPct)}% rain chance`,
    )
    .join("\n");

  return `Location: ${current.location.name}, ${current.location.country}
Current conditions: ${Math.round(current.tempC)}°C (feels like ${Math.round(current.feelsLikeC)}°C), ${Math.round(current.humidityPct)}% humidity, ${Math.round(current.windSpeedKph)} km/h wind, ${Math.round(current.cloudCoverPct)}% cloud cover, ${Math.round(current.rainProbabilityPct)}% rain probability.

Current activity scores (0-10, higher is better):
${scoreLines}

Best forecast window per activity (next ~24h):
${windowLines}

Upcoming hourly forecast:
${forecastLines}`;
}

const SYSTEM_PROMPT = `You are the assistant inside OutdoorScore, an app that scores outdoor activities (Running, Cycling, Hiking, Cricket) against live weather data.

You will be given the app's real current weather, computed activity scores, and forecast data. Answer the user's question using ONLY that data — never invent temperatures, scores, or times that weren't given to you. If the question is about a specific time, check the hourly forecast lines for the closest match rather than guessing.

Keep answers short: 2-4 sentences, conversational, no markdown headers or bullet lists unless comparing multiple options. Give a direct recommendation when asked "should I" — don't just describe the weather back at them. If the data provided doesn't cover what's asked (e.g. a date beyond the forecast window), say so plainly instead of fabricating an answer.`;

interface MistralChatResponse {
  choices: Array<{ message: { content: string } }>;
}

/** Ask a free-form question, grounded in the app's current weather + score data. */
export async function askMistral(
  question: string,
  current: CurrentWeather,
  forecast: ForecastBundle,
): Promise<string> {
  const key = getApiKey();
  if (!key) {
    throw new MistralApiError("MISTRAL_API_KEY is not configured.");
  }

  const context = buildContextSummary(current, forecast);

  const res = await fetch(MISTRAL_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.3,
      max_tokens: 220,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "system", content: `Current app data:\n${context}` },
        { role: "user", content: question },
      ],
    }),
  });

  if (res.status === 401) {
    throw new MistralApiError("Mistral rejected the API key (401 Unauthorized).", 401);
  }
  if (!res.ok) {
    throw new MistralApiError(`Mistral request failed with status ${res.status}`, res.status);
  }

  const data = (await res.json()) as MistralChatResponse;
  const answer = data.choices?.[0]?.message?.content;
  if (!answer) {
    throw new MistralApiError("Mistral returned an empty response.");
  }
  return answer.trim();
}
