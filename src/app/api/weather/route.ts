import { NextRequest, NextResponse } from "next/server";
import { fetchCurrentWeather, fetchForecast, WeatherApiError } from "@/lib/weather";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const lat = Number(searchParams.get("lat"));
  const lon = Number(searchParams.get("lon"));

  if (Number.isNaN(lat) || Number.isNaN(lon)) {
    return NextResponse.json(
      { error: "Query params 'lat' and 'lon' are required and must be numbers." },
      { status: 400 },
    );
  }

  try {
    const [current, forecast] = await Promise.all([
      fetchCurrentWeather(lat, lon),
      fetchForecast(lat, lon),
    ]);
    return NextResponse.json({ current, forecast });
  } catch (error) {
    if (error instanceof WeatherApiError) {
      return NextResponse.json({ error: error.message }, { status: 502 });
    }
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 });
  }
}
