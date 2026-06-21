# OutdoorScore

OutdoorScore turns live weather into a decision: **what should you do outside
right now?** It scores Running, Cycling, Hiking, and Cricket against current
conditions and the next 24 hours of forecast, then leads with a single
recommendation instead of a weather dashboard.

## Stack

- Next.js 15 (App Router) + TypeScript
- Tailwind CSS v4, hand-built shadcn-style primitives
- Recharts (forecast charts) + Framer Motion (animation)
- OpenWeather (Current Weather + 5-day/3-hour Forecast + Geocoding)

## Demo mode (no API key required)

If `OPENWEATHER_API_KEY` is unset, every server route automatically falls
back to a deterministic mock weather generator (`src/lib/weather.ts`). The
app is fully functional and explorable with realistic, varying data out of
the box — useful for first run, demos, or screenshots without signing up
for anything.

## 1. Create / clone the project

You already have the generated project folder. To start from scratch
elsewhere instead:

```bash
npx create-next-app@latest outdoorscore --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
cd outdoorscore
```

## 2. Install dependencies

```bash
npm install
```

Key packages beyond the Next.js scaffold:

```bash
npm install recharts framer-motion lucide-react clsx tailwind-merge class-variance-authority @radix-ui/react-slot
```

## 3. shadcn/ui setup

This project's `Button`, `Card`, and `Badge` primitives in `src/components/ui`
were hand-written in the shadcn/ui style (so there's no registry dependency
at build time). If you'd rather pull in the official CLI-managed components
instead:

```bash
npx shadcn@latest init
npx shadcn@latest add button card badge progress tooltip
```

## 4. Environment setup

```bash
cp .env.local.example .env.local
```

Get a free key at <https://openweathermap.org/api> (the free tier covers
Current Weather, 5-day/3-hour Forecast, and Geocoding) and set it:

```bash
# .env.local
OPENWEATHER_API_KEY=your_key_here
```

Leave it blank to run in demo mode with mock data.

The key is only ever read server-side (`src/lib/weather.ts`, used by the
`/api/weather` and `/api/geocode` route handlers) — it is never sent to the
browser.

## Confirming the key is working and the data is real

Setting `OPENWEATHER_API_KEY` doesn't guarantee OpenWeather accepts it — a
typo'd or expired key fails silently if you only glance at the UI. Two ways
to check, in increasing order of certainty:

**1. The badge in the app header.** Next to the OutdoorScore wordmark you'll
see one of:

- 🟢 **Live data** — the key is set and OpenWeather accepted it
- 🔵 **Demo data** — no key set, running on mock data (expected if you
  haven't added one yet)
- 🔴 **Key invalid** — a key is set but OpenWeather returned 401
  Unauthorized (typo, revoked key, or wrong key pasted)
- 🟡 **API error** — key looks fine but OpenWeather returned some other
  error, or it couldn't be reached

Hover the badge for the specific reason.

**2. Hit `/api/status` directly.** This makes a real call to OpenWeather
(not just an env-var check) and tells you exactly what happened:

```bash
curl http://localhost:3000/api/status
```

```json
{ "status": "live", "message": "Key is valid — live OpenWeather data is active." }
```

**3. Spot-check the actual numbers.** To confirm the *data itself* is
correct (not just that the key works), compare the temperature and
condition shown in the app against a known source for the same city —
e.g. <https://openweathermap.org/city> search, or any other weather site —
at the same moment. They should match within a degree or two (OpenWeather's
own stations can lag other providers slightly, that's normal).

If you see "Key invalid": double-check you copied the full key with no
trailing space, and note that OpenWeather keys can take up to ~10–15
minutes to activate after creation — a brand-new key returning 401 for a
few minutes is expected, not a bug.

## Ask OutdoorScore (optional — powered by Mistral)

Below the "Best Activity Today" card, there's a free-form question box —
ask things like *"should I go for a run at 5pm?"* or *"is it a good day for
cricket?"* and get a direct answer.

This is powered by the Mistral API (`src/lib/mistral.ts`,
`/api/ask` route). It is **fully optional** — without a key, the box shows
a disabled state explaining how to turn it on, and every other feature in
the app works exactly the same.

### Setup

1. Create a key at <https://console.mistral.ai> (no free tier, but usage is
   a fraction of a cent per question on `mistral-small-latest`)
2. Add it to `.env.local`:

```bash
MISTRAL_API_KEY=your_mistral_key_here
```

3. Restart `npm run dev` (env vars are only read on server start)

### How it stays grounded (doesn't make up weather)

The route never lets Mistral free-associate about the weather. Before
calling the model, `buildContextSummary()` in `src/lib/mistral.ts` packs the
exact numbers already computed elsewhere in the app — current temperature,
humidity, wind, rain probability, every activity's live score, the best
forecast window per activity, and the next 8 forecast steps — into the
system prompt, with an explicit instruction to answer only from that data
and say so plainly if something falls outside it (e.g. a date past the
forecast horizon). If you ask about a specific clock time, it's checking
that data's hourly forecast lines, not inventing a number.

### Verifying it's working

Same idea as the OpenWeather check: ask a question and watch what happens.

- A real, specific answer referencing today's actual numbers → working
- *"MISTRAL_API_KEY isn't set..."* → key missing from `.env.local`, or you
  forgot to restart the dev server after adding it
- *"Mistral rejected the API key (401 Unauthorized)"* → key is wrong/revoked

You can also check directly:

```bash
curl -X POST http://localhost:3000/api/ask \
  -H "Content-Type: application/json" \
  -d '{"question":"should I run today?","current":{...},"forecast":{...}}'
```

(In practice it's easier to just use the box in the UI — it already has the
current/forecast payload in state.)

## 5. Local development

```bash
npm run dev
```

Visit <http://localhost:3000>. Lahore is the default fallback city; use the
search bar, the quick-city buttons, or the locate button to switch.

## 6. Deploying to Vercel

```bash
npm install -g vercel
vercel
```

Or connect the GitHub repo in the Vercel dashboard. Either way, set the
environment variable in your Vercel project settings:

- **Project → Settings → Environment Variables**
- Add `OPENWEATHER_API_KEY` for Production (and Preview, if you want forecasts
  there too)

Redeploy after adding the variable. No other configuration is required —
there's no database and no paid service beyond the free OpenWeather tier.

## How scoring works

`src/lib/scoring.ts` converts each weather factor (temperature, humidity,
wind, rain probability, cloud cover) into a -1..1 "severity" score, then
applies activity-specific weights — e.g. Cricket weights rain at 0.48,
Cycling weights wind at 0.36. The weighted sum maps to a 0–10 score.

`src/lib/recommendations.ts` builds everything else — the hero explanation,
best-time-of-day windows, risk alerts, and pros/cons — directly from those
same factor breakdowns. None of the copy is hardcoded per activity; it's all
derived from whichever factors are actually helping or hurting in the data.

## Project structure

```
src/
├── app/
│   ├── page.tsx              Server component, fetches default-city data
│   ├── layout.tsx
│   ├── globals.css           Design tokens (light/dark palettes, mono rule)
│   └── api/
│       ├── weather/route.ts  Current + forecast, server-side OpenWeather call
│       ├── geocode/route.ts  City search
│       ├── status/route.ts   Verifies the OpenWeather key against a live call
│       └── ask/route.ts      Free-form Q&A, grounded via Mistral
├── components/
│   ├── dashboard.tsx         Client orchestrator: state, data fetch, layout
│   ├── best-activity.tsx     Hero "Best Activity Today" verdict card
│   ├── ask-outdoorscore.tsx  Free-form question box ("should I run at 5pm?")
│   ├── data-source-badge.tsx Live/demo/key-invalid indicator
│   ├── activity-card.tsx     Ranked grid of all 4 activities
│   ├── weather-card.tsx      Current conditions summary
│   ├── forecast-chart.tsx    Recharts temperature/rain/wind visualization
│   ├── best-time-panel.tsx   Best forecast window per activity
│   ├── risk-alerts.tsx       Threshold-derived warnings
│   ├── activity-insights.tsx Pros/cons per activity
│   ├── location-search.tsx
│   ├── theme-toggle.tsx
│   ├── icon-map.tsx
│   └── ui/                   button, card, badge, score-ring
├── lib/
│   ├── weather.ts             OpenWeather client + mock fallback + key check
│   ├── mistral.ts             Mistral client, grounded Q&A
│   ├── scoring.ts              Activity scoring engine
│   ├── recommendations.ts     Explanations, best-time, alerts, insights
│   └── utils.ts
└── types/
    └── weather.ts
```
