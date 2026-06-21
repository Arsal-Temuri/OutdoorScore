"use client";

import { useState, useTransition } from "react";
import { Locate, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { GeoLocation } from "@/types/weather";

interface LocationSearchProps {
  currentLocationLabel: string;
  onSelect: (location: GeoLocation) => void;
}

const QUICK_CITIES = ["Lahore", "Islamabad", "Karachi", "London", "Tokyo"];

export function LocationSearch({ currentLocationLabel, onSelect }: LocationSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeoLocation[]>([]);
  const [isPending, startTransition] = useTransition();
  const [geoError, setGeoError] = useState<string | null>(null);

  function search(q: string) {
    setQuery(q);
    if (q.trim().length < 2) {
      setResults([]);
      return;
    }
    startTransition(async () => {
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        setResults(data.results ?? []);
      } catch {
        setResults([]);
      }
    });
  }

  function pick(location: GeoLocation) {
    onSelect(location);
    setQuery("");
    setResults([]);
  }

  async function pickByCityName(city: string) {
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(city)}`);
      const data = await res.json();
      const first = data.results?.[0];
      if (first) pick(first);
    } catch {
      // silently ignore — user can still type the search manually
    }
  }

  function useGeolocation() {
    setGeoError(null);
    if (!navigator.geolocation) {
      setGeoError("Geolocation isn't supported in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        onSelect({
          name: "Current location",
          country: "",
          lat: position.coords.latitude,
          lon: position.coords.longitude,
        });
      },
      () => setGeoError("Location access was denied."),
    );
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative w-full sm:w-72">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
        <input
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder={currentLocationLabel}
          className="w-full rounded-full border border-[var(--border)] bg-[var(--background-elevated)] py-2.5 pl-10 pr-4 text-sm outline-none placeholder:text-[var(--muted)] focus:ring-2 focus:ring-[var(--accent-cool)]"
        />
        {results.length > 0 && (
          <div className="absolute z-10 mt-2 w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--background-elevated)] shadow-lg">
            {results.map((r, i) => (
              <button
                key={`${r.name}-${i}`}
                onClick={() => pick(r)}
                className="block w-full px-4 py-2.5 text-left text-sm hover:bg-[var(--border)]/40"
              >
                {r.name}
                {r.country ? `, ${r.country}` : ""}
              </button>
            ))}
          </div>
        )}
        {isPending && (
          <p className="mt-1 text-xs text-[var(--muted)]">Searching…</p>
        )}
      </div>

      <div className="flex items-center gap-2">
        <div className="hidden gap-1.5 sm:flex">
          {QUICK_CITIES.map((city) => (
            <button
              key={city}
              onClick={() => pickByCityName(city)}
              className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--muted)] hover:bg-[var(--border)]/40 hover:text-[var(--foreground)]"
            >
              {city}
            </button>
          ))}
        </div>
        <Button variant="outline" size="icon" onClick={useGeolocation} title="Use my location">
          <Locate className="h-4 w-4" />
        </Button>
      </div>
      {geoError && <p className="text-xs text-[var(--accent-danger)]">{geoError}</p>}
    </div>
  );
}
