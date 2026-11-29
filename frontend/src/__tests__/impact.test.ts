import { describe, it, expect } from "vitest";
import { calculateImpactMetrics } from "@/lib/impact";
import { DEFAULT_ROUTINES } from "@/data/presets";

describe("calculateImpactMetrics", () => {
  it("computes full impact when all 4 default routines are enabled", () => {
    const metrics = calculateImpactMetrics(DEFAULT_ROUTINES, 85);
    expect(metrics.co2SavedKg).toBe(6.8);
    expect(metrics.pm25AvoidedPct).toBe(74);
    expect(metrics.ecoPoints).toBe(140);
    expect(metrics.aerowiseExposure).toBe(22);
    expect(metrics.activeTitles).toHaveLength(4);
  });

  it("recalculates immediately when commute routine is toggled off", () => {
    const toggled = DEFAULT_ROUTINES.map((r) =>
      r.id === "commute" ? { ...r, enabled: false } : r
    );
    const metrics = calculateImpactMetrics(toggled, 85);
    expect(metrics.co2SavedKg).toBe(2.0);
    expect(metrics.pm25AvoidedPct).toBe(48);
    expect(metrics.ecoPoints).toBe(95);
    expect(metrics.aerowiseExposure).toBe(44);
  });

  it("returns standard exposure and zero savings when all routines are off", () => {
    const allOff = DEFAULT_ROUTINES.map((r) => ({ ...r, enabled: false }));
    const metrics = calculateImpactMetrics(allOff, 85);
    expect(metrics.co2SavedKg).toBe(0);
    expect(metrics.pm25AvoidedPct).toBe(0);
    expect(metrics.ecoPoints).toBe(0);
    expect(metrics.aerowiseExposure).toBe(85);
  });
});
