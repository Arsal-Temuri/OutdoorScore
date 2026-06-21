import { NextRequest, NextResponse } from "next/server";
import { geocodeCity, WeatherApiError } from "@/lib/weather";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q");

  if (!query || query.trim().length === 0) {
    return NextResponse.json(
      { error: "Query param 'q' is required." },
      { status: 400 },
    );
  }

  try {
    const results = await geocodeCity(query.trim());
    return NextResponse.json({ results });
  } catch (error) {
    if (error instanceof WeatherApiError) {
      return NextResponse.json({ error: error.message }, { status: 502 });
    }
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 });
  }
}
