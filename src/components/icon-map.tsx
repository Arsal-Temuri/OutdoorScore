import {
  Bike,
  CircleDot,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Mountain,
  PersonStanding,
  Sun,
  type LucideIcon,
} from "lucide-react";
import type { ActivityId, WeatherCondition } from "@/types/weather";

export const ACTIVITY_ICONS: Record<ActivityId, LucideIcon> = {
  running: PersonStanding,
  cycling: Bike,
  hiking: Mountain,
  cricket: CircleDot,
};

export const CONDITION_ICONS: Record<WeatherCondition, LucideIcon> = {
  clear: Sun,
  clouds: Cloud,
  rain: CloudRain,
  drizzle: CloudDrizzle,
  thunderstorm: CloudLightning,
  snow: CloudSnow,
  mist: CloudFog,
  fog: CloudFog,
  haze: CloudFog,
  other: Cloud,
};
