import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AqiData,
  ChatMessage,
  FamilyProfile,
  IndoorHack,
  LifestyleSwap,
  RoutineItem,
} from "@/types/aerowise";
import {
  DEFAULT_FAMILY_PROFILE,
  DEFAULT_HACKS,
  DEFAULT_ROUTINES,
  DEFAULT_SWAPS,
  INITIAL_BRIEFING,
  PRESET_AQI_DATA,
} from "@/data/presets";
import { calculateImpactMetrics } from "@/lib/impact";
import { apiUrl } from "@/lib/utils";
import { TopNavBar } from "@/components/TopNavBar";
import { AssistantPanel } from "@/components/AssistantPanel";
import { RoutineTimeline } from "@/components/RoutineTimeline";
import { IndoorHacksGrid } from "@/components/IndoorHacksGrid";
import { LifestyleSwaps } from "@/components/LifestyleSwaps";
import { ImpactDashboard } from "@/components/ImpactDashboard";
import { CommunityHub } from "@/components/CommunityHub";

const FamilyProfileModal = lazy(() =>
  import("@/components/FamilyProfileModal").then((m) => ({ default: m.FamilyProfileModal }))
);

const STORAGE_KEYS = {
  PROFILE: "aerowise_family_profile_v1",
  ROUTINES: "aerowise_routines_v1",
  CITY: "aerowise_city_v1",
};

function loadSaved<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [familyProfile, setFamilyProfile] = useState<FamilyProfile>(() =>
    loadSaved(STORAGE_KEYS.PROFILE, DEFAULT_FAMILY_PROFILE)
  );
  const [aqiData, setAqiData] = useState<AqiData>(() => {
    const savedCity = loadSaved<string>(STORAGE_KEYS.CITY, "New Delhi");
    return PRESET_AQI_DATA[savedCity] ?? PRESET_AQI_DATA["New Delhi"];
  });
  const [routines, setRoutines] = useState<RoutineItem[]>(() =>
    loadSaved(STORAGE_KEYS.ROUTINES, DEFAULT_ROUTINES)
  );
  const [hacks, setHacks] = useState<IndoorHack[]>(DEFAULT_HACKS);
  const [swaps, setSwaps] = useState<LifestyleSwap[]>(DEFAULT_SWAPS);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: "init-briefing", role: "assistant", content: INITIAL_BRIEFING },
  ]);

  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoadingAqi, setIsLoadingAqi] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [isExplaining, setIsExplaining] = useState(false);
  const [geminiActive, setGeminiActive] = useState(false);

  const [explanation, setExplanation] = useState(
    "By shifting transit & indoor ventilation timing, your family reduced respiratory risk by 74% and local emissions by 6.8 kg CO₂ today."
  );

  const explainTimerRef = useRef<number | null>(null);

  // Persist key state to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(familyProfile));
  }, [familyProfile]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ROUTINES, JSON.stringify(routines));
  }, [routines]);

  // Check backend health on mount
  useEffect(() => {
    fetch(apiUrl("/api/health"))
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.gemini_configured === "boolean") {
          setGeminiActive(data.gemini_configured);
        }
      })
      .catch(() => {});
  }, []);

  // Deterministic impact totals computed instantaneously on toggle
  const impact = useMemo(
    () => calculateImpactMetrics(routines, aqiData.standard_exposure_ug_m3),
    [routines, aqiData.standard_exposure_ug_m3]
  );

  // Debounced (600ms) call to /api/impact-explain when active routines or city change
  useEffect(() => {
    if (explainTimerRef.current) {
      window.clearTimeout(explainTimerRef.current);
    }

    explainTimerRef.current = window.setTimeout(async () => {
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
          const data = await res.json();
          if (data?.explanation) setExplanation(data.explanation);
        }
      } catch {
        // Keep deterministic local fallback if backend is unreachable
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
    }, 600);

    return () => {
      if (explainTimerRef.current) window.clearTimeout(explainTimerRef.current);
    };
  }, [
    impact.activeTitles.join("|"),
    impact.co2SavedKg,
    impact.pm25AvoidedPct,
    impact.ecoPoints,
    aqiData.city,
    aqiData.aqi,
    familyProfile,
  ]);

  const regenerateRoutine = useCallback(
    async (targetAqi: AqiData, targetProfile: FamilyProfile) => {
      setIsRegenerating(true);
      try {
        const res = await fetch(apiUrl("/api/routine"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            city: targetAqi.city,
            aqi: targetAqi.aqi,
            pm25: targetAqi.pm25,
            family_profile: targetProfile,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.routines) && data.routines.length === 4) {
            setRoutines(data.routines);
          }
          if (Array.isArray(data.hacks) && data.hacks.length > 0) {
            setHacks(data.hacks);
          }
          if (Array.isArray(data.swaps) && data.swaps.length > 0) {
            setSwaps(data.swaps);
          }
          if (data.briefing) {
            setMessages([
              { id: `briefing-${Date.now()}`, role: "assistant", content: data.briefing, source: data.source },
            ]);
          }
        }
      } catch {
        // Graceful local fallback already present
      } finally {
        setIsRegenerating(false);
      }
    },
    []
  );

  const handleSelectCity = useCallback(
    async (city: string, live = false) => {
      setIsLoadingAqi(true);
      localStorage.setItem(STORAGE_KEYS.CITY, JSON.stringify(city));
      let nextAqi: AqiData | null = null;

      if (!live && PRESET_AQI_DATA[city]) {
        nextAqi = PRESET_AQI_DATA[city];
        setAqiData(nextAqi);
      }

      try {
        const res = await fetch(
          apiUrl(`/api/aqi?city=${encodeURIComponent(city)}&live=${live ? "true" : "false"}`)
        );
        if (res.ok) {
          nextAqi = (await res.json()) as AqiData;
          setAqiData(nextAqi);
        }
      } catch {
        // Preset already applied if available
      } finally {
        setIsLoadingAqi(false);
      }

      if (nextAqi) {
        await regenerateRoutine(nextAqi, familyProfile);
      }
    },
    [familyProfile, regenerateRoutine]
  );

  const handleToggleRoutine = useCallback((id: string) => {
    setRoutines((prev) =>
      prev.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item))
    );
  }, []);

  const handleSaveProfile = useCallback(
    async (updated: FamilyProfile) => {
      setFamilyProfile(updated);
      await regenerateRoutine(aqiData, updated);
    },
    [aqiData, regenerateRoutine]
  );

  const handleSendMessage = useCallback(
    async (text: string) => {
      const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: "user", content: text };
      setMessages((prev) => [...prev, userMsg]);
      setIsSendingChat(true);

      try {
        const res = await fetch(apiUrl("/api/chat"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: text,
            city: aqiData.city,
            aqi: aqiData.aqi,
            pm25: aqiData.pm25,
            family_profile: familyProfile,
            history: messages.slice(-4).map((m) => ({ role: m.role, content: m.content })),
          }),
        });
        if (res.ok) {
          const data = await res.json();
          setMessages((prev) => [
            ...prev,
            { id: `a-${Date.now()}`, role: "assistant", content: data.reply, source: data.source },
          ]);
        } else {
          throw new Error("Chat request failed");
        }
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            content: `**AeroWise Guidance (${aqiData.city}, AQI ${aqiData.aqi}):**\n- Prioritize **${familyProfile.commute_mode}** and keep ${familyProfile.child_name} indoors during peak haze.\n- Use the 1:00 PM – 1:20 PM micro-ventilation window.`,
            source: "fallback",
          },
        ]);
      } finally {
        setIsSendingChat(false);
      }
    },
    [aqiData.city, aqiData.aqi, aqiData.pm25, familyProfile, messages]
  );

  const filteredRoutines = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return routines;
    return routines.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.subtitle.toLowerCase().includes(q) ||
        r.slot_label.toLowerCase().includes(q)
    );
  }, [routines, searchQuery]);

  const filteredHacks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return hacks;
    return hacks.filter(
      (h) => h.title.toLowerCase().includes(q) || h.summary.toLowerCase().includes(q)
    );
  }, [hacks, searchQuery]);

  return (
    <div className="flex min-h-screen flex-col bg-[#0B1220] text-slate-100">
      <TopNavBar
        aqiData={aqiData}
        familyProfile={familyProfile}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSelectCity={handleSelectCity}
        onOpenProfileModal={() => setProfileModalOpen(true)}
        isLoadingAqi={isLoadingAqi}
        geminiActive={geminiActive}
      />

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-5 lg:px-6">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Column — AeroWise GenAI Assistant */}
          <div className="lg:col-span-3">
            <AssistantPanel
              messages={messages}
              isSending={isSendingChat}
              onSendMessage={handleSendMessage}
            />
          </div>

          {/* Center Column — Routine, Hacks & Swaps */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            <RoutineTimeline
              routines={filteredRoutines}
              onToggle={handleToggleRoutine}
              onRegenerate={() => regenerateRoutine(aqiData, familyProfile)}
              isRegenerating={isRegenerating}
            />
            <IndoorHacksGrid hacks={filteredHacks} />
            <LifestyleSwaps swaps={swaps} />
          </div>

          {/* Right Column — Direct Impact & Community */}
          <div className="flex flex-col gap-5 lg:col-span-4">
            <ImpactDashboard
              co2SavedKg={impact.co2SavedKg}
              pm25AvoidedPct={impact.pm25AvoidedPct}
              ecoPoints={impact.ecoPoints}
              standardExposure={aqiData.standard_exposure_ug_m3}
              aerowiseExposure={impact.aerowiseExposure}
              explanation={explanation}
              isExplaining={isExplaining}
            />
            <CommunityHub
              city={aqiData.city}
              sensors={aqiData.sensors}
              ecoPoints={impact.ecoPoints}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-[#1E2D45] bg-[#0B1220] px-4 py-3 text-xs text-slate-500 lg:px-6">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2">
          <span>Hack2Skill PromptWars • Challenge 6: Urban Air Quality Assistant</span>
          <span>GenAI Impact Calculator • Version 1.4</span>
        </div>
      </footer>

      <Suspense fallback={null}>
        <FamilyProfileModal
          open={profileModalOpen}
          onOpenChange={setProfileModalOpen}
          profile={familyProfile}
          onSave={handleSaveProfile}
        />
      </Suspense>
    </div>
  );
}
