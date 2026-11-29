import { useEffect, useMemo, useRef, useState } from "react";
import { EXPLAIN_DEBOUNCE_MS, INITIAL_IMPACT_EXPLANATION } from "@/constants/aerowise";
import { AqiData, FamilyProfile, RoutineItem } from "@/types/aerowise";
import { apiUrl } from "@/lib/utils";
import { calculateImpactMetrics, ImpactMetrics } from "@/utils/impactMath";

interface UseImpactCalculatorResult {
  impact: ImpactMetrics;
  explanation: string;
  isExplaining: boolean;
}

/**
 * Memoize live carbon/PM2.5/eco-point impact metrics and debounce
 * personalized Gemini impact explanations whenever active routines change.
 */
export function useImpactCalculator(
  routines: RoutineItem[],
  aqiData: AqiData,
  familyProfile: FamilyProfile
): UseImpactCalculatorResult {
  const [explanation, setExplanation] = useState<string>(INITIAL_IMPACT_EXPLANATION);
  const [isExplaining, setIsExplaining] = useState<boolean>(false);
  const timerRef = useRef<number | null>(null);

  const impact = useMemo(
    () => calculateImpactMetrics(routines, aqiData.standard_exposure_ug_m3),
    [routines, aqiData.standard_exposure_ug_m3]
  );

  const activeTitlesKey = impact.activeTitles.join("|");

  useEffect(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }

    timerRef.current = window.setTimeout(async () => {
      setIsExplaining(true);
      try {
        const res = await fetch(apiUrl("/api/impact-explain"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            city: aqiData.city,
            aqi: aqiData.aqi,
            active_routines: impact.activeTitles,
            total_co2_kg: Number(impact.co2SavedKg.toFixed(1)),
            total_pm25_pct: impact.pm25AvoidedPct,
            total_eco_points: impact.ecoPoints,
            family_profile: familyProfile,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { explanation?: string };
          if (data?.explanation) {
            setExplanation(data.explanation);
          }
        }
      } catch {
        if (impact.activeTitles.length === 0) {
          setExplanation(
            `No routines are active yet for ${familyProfile.family_name}. Toggle a habit on to start reducing PM2.5 inhalation and CO₂.`
          );
        } else {
          setExplanation(
            `By activating ${impact.activeTitles.length} low-emission habits in ${aqiData.city}, ${familyProfile.family_name} cut PM2.5 inhalation by ${impact.pm25AvoidedPct}% and saved ${impact.co2SavedKg.toFixed(1)} kg CO₂ today.`
          );
        }
      } finally {
        setIsExplaining(false);
      }
    }, EXPLAIN_DEBOUNCE_MS);

    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, [
    activeTitlesKey,
    impact.activeTitles,
    impact.co2SavedKg,
    impact.pm25AvoidedPct,
    impact.ecoPoints,
    aqiData.city,
    aqiData.aqi,
    familyProfile,
  ]);

  return { impact, explanation, isExplaining };
}
