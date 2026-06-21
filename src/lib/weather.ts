import type {
  CurrentWeather,
  ForecastBundle,
  GeoLocation,
  WeatherCondition,
  WeatherSnapshot,
} from "@/types/weather";

const BASE_URL = "https://api.openweathermap.org/data/2.5";
const GEO_URL = "https://api.openweathermap.org/geo/1.0";

export const DEFAULT_CITY = "Lahore";

export class WeatherApiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "WeatherApiError";
    this.status = status;
  }
}

export type DataSourceStatus = "live" | "demo" | "key_invalid" | "error";

function getApiKey(): string | null {
  const key = process.env.OPENWEATHER_API_KEY;
  return key && key.length > 0 ? key : null;
}

/** True when no real API key is configured — callers fall back to mock data. */
export function isMockMode(): boolean {
  return getApiKey() === null;
}

/**
 * Actually calls OpenWeather (not just checks that an env var is set) and
 * reports back what's really going on. Distinguishes "no key configured"
 * from "key configured but rejected" from "key works" — the three states
 * that matter when you're trying to confirm the integration is live.
 */
export async function checkApiKeyStatus(): Promise<{
  status: DataSourceStatus;
  message: string;
}> {
  const key = getApiKey();
  if (!key) {
    return { status: "demo", message: "No OPENWEATHER_API_KEY set — running on mock data." };
  }

  try {
    // Cheapest possible real call: current weather for a fixed coordinate.
    const res = await fetch(
      `${BASE_URL}/weather?lat=31.5497&lon=74.3436&units=metric&appid=${key}`,
    );
    if (res.status === 401) {
      return {
        status: "key_invalid",
        message: "OPENWEATHER_API_KEY is set but OpenWeather rejected it (401 Unauthorized).",
      };
    }
    if (!res.ok) {
      return {
        status: "error",
        message: `OpenWeather responded with status ${res.status}.`,
      };
    }
    return { status: "live", message: "Key is valid — live OpenWeather data is active." };
  } catch {
    return { status: "error", message: "Could not reach OpenWeather (network error)." };
  }
}

function mapCondition(openWeatherMain: string): WeatherCondition {
  const main = openWeatherMain.toLowerCase();
  if (main === "clear") return "clear";
  if (main === "clouds") return "clouds";
  if (main === "rain") return "rain";
  if (main === "drizzle") return "drizzle";
  if (main === "thunderstorm") return "thunderstorm";
  if (main === "snow") return "snow";
  if (main === "mist") return "mist";
  if (main === "fog") return "fog";
  if (main === "haze") return "haze";
  return "other";
}

// --- OpenWeather raw response shapes (only the fields we use) -------------

interface OWWeatherEntry {
  main: string;
  icon: string;
}

interface OWCurrentResponse {
  coord: { lat: number; lon: number };
  weather: OWWeatherEntry[];
  main: {
    temp: number;
    feels_like: number;
    humidity: number;
  };
  wind: { speed: number; gust?: number };
  clouds: { all: number };
  rain?: { "1h"?: number };
  sys: { sunrise: number; sunset: number; country: string };
  name: string;
  dt: number;
}

interface OWForecastEntry {
  dt: number;
  main: { temp: number; feels_like: number; humidity: number };
  weather: OWWeatherEntry[];
  wind: { speed: number; gust?: number };
  clouds: { all: number };
  pop: number; // probability of precipitation, 0-1
  rain?: { "3h"?: number };
}

interface OWForecastResponse {
  city: { name: string; country: string; coord: { lat: number; lon: number } };
  list: OWForecastEntry[];
}

interface OWGeoEntry {
  name: string;
  country: string;
  lat: number;
  lon: number;
}

function msToKph(metersPerSecond: number): number {
  return metersPerSecond * 3.6;
}

function mapCurrentResponse(raw: OWCurrentResponse): CurrentWeather {
  const weather = raw.weather[0];
  return {
    timestamp: raw.dt,
    tempC: raw.main.temp,
    feelsLikeC: raw.main.feels_like,
    humidityPct: raw.main.humidity,
    windSpeedKph: msToKph(raw.wind.speed),
    windGustKph: raw.wind.gust ? msToKph(raw.wind.gust) : null,
    cloudCoverPct: raw.clouds.all,
    rainProbabilityPct: raw.rain?.["1h"] ? 80 : weather.main.toLowerCase() === "rain" ? 60 : 5,
    rainVolumeMm: raw.rain?.["1h"] ?? 0,
    uvIndex: null, // requires separate OneCall endpoint; omitted to avoid paid tier
    condition: mapCondition(weather.main),
    conditionIcon: weather.icon,
    location: {
      name: raw.name,
      country: raw.sys.country,
      lat: raw.coord.lat,
      lon: raw.coord.lon,
    },
    sunriseTs: raw.sys.sunrise,
    sunsetTs: raw.sys.sunset,
  };
}

function mapForecastEntry(entry: OWForecastEntry): WeatherSnapshot {
  const weather = entry.weather[0];
  return {
    timestamp: entry.dt,
    tempC: entry.main.temp,
    feelsLikeC: entry.main.feels_like,
    humidityPct: entry.main.humidity,
    windSpeedKph: msToKph(entry.wind.speed),
    windGustKph: entry.wind.gust ? msToKph(entry.wind.gust) : null,
    cloudCoverPct: entry.clouds.all,
    rainProbabilityPct: Math.round(entry.pop * 100),
    rainVolumeMm: entry.rain?.["3h"] ?? 0,
    uvIndex: null,
    condition: mapCondition(weather.main),
    conditionIcon: weather.icon,
  };
}

/** Resolve a free-text city query to coordinates via the Geocoding API. */
export async function geocodeCity(query: string): Promise<GeoLocation[]> {
  const key = getApiKey();
  if (!key) return mockGeocode(query);

  const url = `${GEO_URL}/direct?q=${encodeURIComponent(query)}&limit=5&appid=${key}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new WeatherApiError(`Geocoding failed with status ${res.status}`, res.status);
  }
  const data = (await res.json()) as OWGeoEntry[];
  return data.map((entry) => ({
    name: entry.name,
    country: entry.country,
    lat: entry.lat,
    lon: entry.lon,
  }));
}

/** Fetch current weather for a coordinate pair. */
export async function fetchCurrentWeather(
  lat: number,
  lon: number,
): Promise<CurrentWeather> {
  const key = getApiKey();
  if (!key) return mockCurrentWeather(lat, lon);

  const url = `${BASE_URL}/weather?lat=${lat}&lon=${lon}&units=metric&appid=${key}`;
  const res = await fetch(url, { next: { revalidate: 300 } });
  if (!res.ok) {
    throw new WeatherApiError(`Current weather request failed with status ${res.status}`, res.status);
  }
  const data = (await res.json()) as OWCurrentResponse;
  return mapCurrentResponse(data);
}

/** Fetch the 5-day / 3-hour forecast for a coordinate pair. */
export async function fetchForecast(
  lat: number,
  lon: number,
): Promise<ForecastBundle> {
  const key = getApiKey();
  if (!key) return mockForecast(lat, lon);

  const url = `${BASE_URL}/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${key}`;
  const res = await fetch(url, { next: { revalidate: 300 } });
  if (!res.ok) {
    throw new WeatherApiError(`Forecast request failed with status ${res.status}`, res.status);
  }
  const data = (await res.json()) as OWForecastResponse;
  return {
    location: {
      name: data.city.name,
      country: data.city.country,
      lat: data.city.coord.lat,
      lon: data.city.coord.lon,
    },
    hourly: data.list.map(mapForecastEntry),
  };
}

// --- Mock data layer --------------------------------------------------------
// Used automatically whenever OPENWEATHER_API_KEY is not set, so the product
// is fully demoable out of the box. Deterministic per-city, with a smooth
// diurnal temperature curve and pseudo-random (but seeded) variation so the
// UI has believable texture instead of flat numbers.

const MOCK_CITIES: Record<string, GeoLocation & { baseTempC: number; humidity: number }> = {
  lahore: { name: "Lahore", country: "PK", lat: 31.5497, lon: 74.3436, baseTempC: 34, humidity: 48 },
  islamabad: { name: "Islamabad", country: "PK", lat: 33.6844, lon: 73.0479, baseTempC: 30, humidity: 52 },
  karachi: { name: "Karachi", country: "PK", lat: 24.8607, lon: 67.0011, baseTempC: 32, humidity: 68 },
  london: { name: "London", country: "GB", lat: 51.5072, lon: -0.1276, baseTempC: 18, humidity: 70 },
  tokyo: { name: "Tokyo", country: "JP", lat: 35.6762, lon: 139.6503, baseTempC: 26, humidity: 64 },
};

function mockGeocode(query: string): GeoLocation[] {
  const key = query.trim().toLowerCase();
  const match = MOCK_CITIES[key];
  if (match) return [{ name: match.name, country: match.country, lat: match.lat, lon: match.lon }];
  // Unknown city: fabricate a plausible location so search never dead-ends.
  return [
    {
      name: query.trim().replace(/\b\w/g, (c) => c.toUpperCase()),
      country: "--",
      lat: 0,
      lon: 0,
    },
  ];
}

function seededRandom(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function findMockCity(lat: number, lon: number) {
  const entry = Object.values(MOCK_CITIES).find(
    (c) => Math.abs(c.lat - lat) < 0.5 && Math.abs(c.lon - lon) < 0.5,
  );
  return entry ?? MOCK_CITIES.lahore;
}

function diurnalTemp(baseTempC: number, hourOfDay: number): number {
  // Peak heat ~3pm, coolest ~5am, smooth sinusoid.
  const phase = ((hourOfDay - 15) / 24) * 2 * Math.PI;
  return baseTempC + Math.cos(phase) * 6;
}

function buildSnapshot(
  city: ReturnType<typeof findMockCity>,
  timestamp: number,
  index: number,
): WeatherSnapshot {
  const date = new Date(timestamp * 1000);
  const hour = date.getUTCHours();
  const tempC = diurnalTemp(city.baseTempC, hour) + (seededRandom(index * 7.3) - 0.5) * 2;
  const humidityPct = Math.max(
    20,
    Math.min(95, city.humidity + (seededRandom(index * 3.1) - 0.5) * 20 - (hour > 11 && hour < 17 ? 8 : 0)),
  );
  const windSpeedKph = 6 + seededRandom(index * 5.5) * 22;
  const rainRoll = seededRandom(index * 11.2);
  const cloudCoverPct = Math.round(seededRandom(index * 2.2) * 100);
  const rainProbabilityPct = Math.round(Math.max(0, (rainRoll - 0.55) * 220));

  return {
    timestamp,
    tempC: Math.round(tempC * 10) / 10,
    feelsLikeC: Math.round((tempC + (humidityPct > 60 ? 1.5 : 0)) * 10) / 10,
    humidityPct: Math.round(humidityPct),
    windSpeedKph: Math.round(windSpeedKph * 10) / 10,
    windGustKph: Math.round(windSpeedKph * 1.4 * 10) / 10,
    cloudCoverPct,
    rainProbabilityPct: Math.min(100, rainProbabilityPct),
    rainVolumeMm: rainProbabilityPct > 60 ? Math.round(seededRandom(index * 9) * 8 * 10) / 10 : 0,
    uvIndex: hour > 9 && hour < 17 ? Math.round((3 + seededRandom(index * 1.7) * 8) * 10) / 10 : 0,
    condition: rainProbabilityPct > 60 ? "rain" : cloudCoverPct > 65 ? "clouds" : "clear",
    conditionIcon: rainProbabilityPct > 60 ? "10d" : cloudCoverPct > 65 ? "03d" : "01d",
  };
}

function mockCurrentWeather(lat: number, lon: number): CurrentWeather {
  const city = findMockCity(lat, lon);
  const now = Math.floor(Date.now() / 1000);
  const snapshot = buildSnapshot(city, now, 0);
  return {
    ...snapshot,
    location: { name: city.name, country: city.country, lat: city.lat, lon: city.lon },
    sunriseTs: now - 3 * 3600,
    sunsetTs: now + 6 * 3600,
  };
}

function mockForecast(lat: number, lon: number): ForecastBundle {
  const city = findMockCity(lat, lon);
  const now = Math.floor(Date.now() / 1000);
  const stepSeconds = 3 * 3600;
  const hourly: WeatherSnapshot[] = Array.from({ length: 16 }, (_, i) =>
    buildSnapshot(city, now + i * stepSeconds, i + 1),
  );
  return {
    location: { name: city.name, country: city.country, lat: city.lat, lon: city.lon },
    hourly,
  };
}
