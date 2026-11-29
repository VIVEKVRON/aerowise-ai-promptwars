import { RoutineItem } from "@/types/aerowise";

export interface ImpactMetrics {
  activeTitles: string[];
  co2SavedKg: number;
  pm25AvoidedPct: number;
  ecoPoints: number;
  aerowiseExposure: number;
}

/**
 * Compute real-time carbon, particulate exposure, and eco-point metrics
 * from the currently enabled daily routine items.
 */
export function calculateImpactMetrics(
  routines: RoutineItem[],
  standardExposureUgM3: number
): ImpactMetrics {
  const active = routines.filter((r) => r.enabled);
  const co2SavedKg = Number(active.reduce((acc, r) => acc + r.co2_kg, 0).toFixed(2));
  const pm25AvoidedPct = Math.min(95, active.reduce((acc, r) => acc + r.pm25_reduction_pct, 0));
  const ecoPoints = active.reduce((acc, r) => acc + r.eco_points, 0);
  const aerowiseExposure =
    active.length === 0
      ? standardExposureUgM3
      : Math.max(10, Math.round(standardExposureUgM3 * (1 - pm25AvoidedPct / 100)));

  return {
    activeTitles: active.map((r) => r.title),
    co2SavedKg,
    pm25AvoidedPct,
    ecoPoints,
    aerowiseExposure,
  };
}
