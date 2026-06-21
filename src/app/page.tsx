import { Dashboard } from "@/components/dashboard";
import {
  DEFAULT_CITY,
  checkApiKeyStatus,
  fetchCurrentWeather,
  fetchForecast,
  geocodeCity,
} from "@/lib/weather";
import { isMistralConfigured } from "@/lib/mistral";

// Default fallback city, fetched server-side so the page has data on first
// paint with no client round-trip. Subsequent location changes are handled
// client-side via /api/weather.
export default async function Home() {
  const dataSource = await checkApiKeyStatus();
  const matches = await geocodeCity(DEFAULT_CITY).catch(() => []);
  const location = matches[0] ?? { name: DEFAULT_CITY, country: "", lat: 31.5497, lon: 74.3436 };

  const [current, forecast] = await Promise.all([
    fetchCurrentWeather(location.lat, location.lon),
    fetchForecast(location.lat, location.lon),
  ]);

  return (
    <Dashboard
      initialCurrent={current}
      initialForecast={forecast}
      dataSourceStatus={dataSource.status}
      mistralEnabled={isMistralConfigured()}
    />
  );
}