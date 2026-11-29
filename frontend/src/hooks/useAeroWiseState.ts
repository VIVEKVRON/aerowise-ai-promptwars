import { useCallback, useEffect, useMemo, useState } from "react";
import { STORAGE_KEYS } from "@/constants/aerowise";
import {
  DEFAULT_FAMILY_PROFILE,
  DEFAULT_HACKS,
  DEFAULT_ROUTINES,
  DEFAULT_SWAPS,
  INITIAL_BRIEFING,
  PRESET_AQI_DATA,
} from "@/data/presets";
import { apiUrl } from "@/lib/utils";
import {
  AqiData,
  ChatMessage,
  FamilyProfile,
  IndoorHack,
  LifestyleSwap,
  RoutineItem,
} from "@/types/aerowise";
import { loadSavedState, saveState } from "@/utils/impactMath";

/**
 * Central state hook for AeroWise AI managing persisted household preferences,
 * city AQI switching, routine regeneration, and Gemini chat history.
 */
export function useAeroWiseState() {
  const [familyProfile, setFamilyProfile] = useState<FamilyProfile>(() =>
    loadSavedState(STORAGE_KEYS.PROFILE, DEFAULT_FAMILY_PROFILE)
  );
  const [aqiData, setAqiData] = useState<AqiData>(() => {
    const savedCity = loadSavedState<string>(STORAGE_KEYS.CITY, "New Delhi");
    return PRESET_AQI_DATA[savedCity] ?? PRESET_AQI_DATA["New Delhi"];
  });
  const [routines, setRoutines] = useState<RoutineItem[]>(() =>
    loadSavedState(STORAGE_KEYS.ROUTINES, DEFAULT_ROUTINES)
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
  const [geminiActive, setGeminiActive] = useState(false);

  useEffect(() => {
    saveState(STORAGE_KEYS.PROFILE, familyProfile);
  }, [familyProfile]);

  useEffect(() => {
    saveState(STORAGE_KEYS.ROUTINES, routines);
  }, [routines]);

  useEffect(() => {
    fetch(apiUrl("/api/health"))
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { gemini_configured?: boolean } | null) => {
        if (data && typeof data.gemini_configured === "boolean") {
          setGeminiActive(data.gemini_configured);
        }
      })
      .catch(() => {});
  }, []);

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
          const data = (await res.json()) as {
            routines?: RoutineItem[];
            hacks?: IndoorHack[];
            swaps?: LifestyleSwap[];
            briefing?: string;
            source?: "gemini" | "fallback";
          };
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
              {
                id: `briefing-${Date.now()}`,
                role: "assistant",
                content: data.briefing,
                source: data.source,
              },
            ]);
          }
        }
      } catch {
        // Keep current deterministic preset data when offline
      } finally {
        setIsRegenerating(false);
      }
    },
    []
  );

  const handleSelectCity = useCallback(
    async (city: string, live = false) => {
      setIsLoadingAqi(true);
      saveState(STORAGE_KEYS.CITY, city);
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
        // Keep instant preset when backend is offline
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
          const data = (await res.json()) as { reply: string; source?: "gemini" | "fallback" };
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

  return {
    familyProfile,
    aqiData,
    routines,
    filteredRoutines,
    filteredHacks,
    swaps,
    messages,
    profileModalOpen,
    setProfileModalOpen,
    searchQuery,
    setSearchQuery,
    isLoadingAqi,
    isRegenerating,
    isSendingChat,
    geminiActive,
    regenerateRoutine,
    handleSelectCity,
    handleToggleRoutine,
    handleSaveProfile,
    handleSendMessage,
  };
}
