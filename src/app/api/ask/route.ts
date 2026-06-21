import { NextRequest, NextResponse } from "next/server";
import { askMistral, isMistralConfigured, MistralApiError } from "@/lib/mistral";
import type { CurrentWeather, ForecastBundle } from "@/types/weather";

export const runtime = "nodejs";

interface AskRequestBody {
  question: string;
  current: CurrentWeather;
  forecast: ForecastBundle;
}

export async function POST(request: NextRequest) {
  if (!isMistralConfigured()) {
    return NextResponse.json(
      {
        error:
          "MISTRAL_API_KEY isn't set. Add it to .env.local to enable the question box — see README.",
      },
      { status: 503 },
    );
  }

  let body: AskRequestBody;
  try {
    body = (await request.json()) as AskRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { question, current, forecast } = body;
  if (!question || question.trim().length === 0) {
    return NextResponse.json({ error: "A question is required." }, { status: 400 });
  }
  if (!current || !forecast) {
    return NextResponse.json(
      { error: "Current weather and forecast data are required for context." },
      { status: 400 },
    );
  }
  if (question.length > 300) {
    return NextResponse.json({ error: "Keep questions under 300 characters." }, { status: 400 });
  }

  try {
    const answer = await askMistral(question.trim(), current, forecast);
    return NextResponse.json({ answer });
  } catch (error) {
    if (error instanceof MistralApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status ?? 502 });
    }
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 });
  }
}
