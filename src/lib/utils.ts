import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTime(unixSeconds: number, timeZoneOffsetUnused = 0): string {
  const date = new Date(unixSeconds * 1000);
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function formatHour(unixSeconds: number): string {
  const date = new Date(unixSeconds * 1000);
  return date.toLocaleTimeString([], { hour: "numeric" });
}

export function formatWindowLabel(startTs: number, endTs: number): string {
  return `${formatTime(startTs)} – ${formatTime(endTs)}`;
}

export function scoreBand(score: number): "low" | "mid" | "high" {
  if (score >= 7.5) return "high";
  if (score >= 5) return "mid";
  return "low";
}
