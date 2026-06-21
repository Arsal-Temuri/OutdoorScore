import { NextResponse } from "next/server";
import { checkApiKeyStatus } from "@/lib/weather";

export const runtime = "nodejs";

// Visit /api/status (or curl it) to check, with certainty, whether
// OPENWEATHER_API_KEY is set and whether OpenWeather actually accepts it.
// This makes a real network call — it does not just check that the env
// var exists.
export async function GET() {
  const result = await checkApiKeyStatus();
  return NextResponse.json(result);
}
