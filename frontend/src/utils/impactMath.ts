import { RoutineItem } from "@/types/aerowise";

export interface ImpactMetrics {
  activeTitles: string[];
  co2SavedKg: number;
  pm25AvoidedPct: number;
  ecoPoints: number;
  aerowiseExposure: number;
}

/**
 * Compute real-time carbon savings, PM2.5 inhalation avoidance, and eco points
 * from the active daily routine items.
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

/**
 * Safely read and parse JSON state from localStorage with deterministic fallback.
 */
export function loadSavedState<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Safely persist JSON state to localStorage without throwing on quota errors.
 */
export function saveState<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}
