import React, { useState, useRef, useEffect } from "react";
import {
  Wind,
  AlertTriangle,
  Users,
  Sparkles,
  Search,
  ChevronDown,
  Globe,
  Check,
  RefreshCw,
} from "lucide-react";
import { PRESET_CITY_OPTIONS } from "@/constants/aerowise";
import { AqiData, FamilyProfile } from "@/types/aerowise";
import { Badge } from "@/components/ui/badge";

interface TopNavBarProps {
  aqiData: AqiData;
  familyProfile: FamilyProfile;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectCity: (city: string, live?: boolean) => void;
  onOpenProfileModal: () => void;
  isLoadingAqi: boolean;
  geminiActive: boolean;
}

export const TopNavBar: React.FC<TopNavBarProps> = ({
  aqiData,
  familyProfile,
  searchQuery,
  onSearchChange,
  onSelectCity,
  onOpenProfileModal,
  isLoadingAqi,
  geminiActive,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [customCity, setCustomCity] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const alertColors =
    aqiData.alert_level === "severe"
      ? "border-amber-500/40 bg-amber-500/10 text-amber-200"
      : aqiData.alert_level === "poor"
      ? "border-orange-500/40 bg-orange-500/10 text-orange-200"
      : "border-emerald-500/40 bg-emerald-500/10 text-emerald-200";

  const handleCustomFetch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customCity.trim()) return;
    onSelectCity(customCity.trim(), true);
    setCustomCity("");
    setDropdownOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#1E2D45] bg-[#0B1220]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 lg:px-6">
        {/* Left: Logo + Subtitle */}
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/20 to-teal-500/10 text-emerald-400 shadow-inner"
            aria-hidden="true"
          >
            <Wind className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white">AeroWise AI</h1>
            <p className="text-xs text-slate-300">GenAI Urban Air Quality Assistant</p>
          </div>
        </div>

        {/* Center: Live City AQI Banner + Family Profile Pill */}
        <nav aria-label="Dashboard controls" className="flex flex-wrap items-center gap-2">
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen((o) => !o)}
              aria-expanded={dropdownOpen}
              aria-haspopup="dialog"
              aria-label={`Active city air quality: ${aqiData.label}. Activate to switch city`}
              data-testid="city-selector-btn"
              className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${alertColors}`}
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="max-w-[360px] truncate" aria-live="polite">
                {aqiData.label}
              </span>
              {isLoadingAqi ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
              )}
            </button>

            {dropdownOpen && (
              <div
                role="dialog"
                aria-label="Select city or fetch live Open-Meteo AQI"
                className="absolute left-0 top-full z-50 mt-2 w-80 rounded-xl border border-[#1E2D45] bg-[#131D2E] p-3 shadow-2xl"
              >
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                  Demo Presets (Instant)
                </p>
                <div className="space-y-1">
                  {PRESET_CITY_OPTIONS.map((opt) => {
                    const active = aqiData.city.toLowerCase().includes(opt.key.toLowerCase());
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          onSelectCity(opt.key, false);
                          setDropdownOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-slate-200 transition hover:bg-[#1A2840] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                      >
                        <span className="flex items-center gap-2">
                          {active && <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />}
                          <span>{opt.label}</span>
                        </span>
                        <span className="text-[11px] text-slate-300">{opt.badge}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="my-2.5 border-t border-[#1E2D45]" />

                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                    Live Open-Meteo AQI
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCity(aqiData.city.split(",")[0], true);
                      setDropdownOpen(false);
                    }}
                    className="flex items-center gap-1 text-[11px] text-emerald-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  >
                    <Globe className="h-3 w-3" aria-hidden="true" />
                    Refresh Current Live
                  </button>
                </div>

                <form onSubmit={handleCustomFetch} className="mt-2 flex gap-1.5">
                  <label htmlFor="custom-city-input" className="sr-only">
                    Custom city name
                  </label>
                  <input
                    id="custom-city-input"
                    type="text"
                    value={customCity}
                    onChange={(e) => setCustomCity(e.target.value)}
                    placeholder="Any city (e.g. London, Tokyo)..."
                    className="flex-1 rounded-lg border border-[#1E2D45] bg-[#0B1220] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-500 px-2.5 py-1.5 text-xs font-medium text-slate-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  >
                    Fetch
                  </button>
                </form>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenProfileModal}
            data-testid="family-profile-btn"
            aria-label="Customize household profile"
            className="flex items-center gap-2 rounded-lg border border-[#1E2D45] bg-[#131D2E] px-3 py-1.5 text-xs text-slate-200 transition hover:border-emerald-500/40 hover:bg-[#182438] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <Users className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
            <span>
              {familyProfile.family_name} • {familyProfile.members_count} Members (
              {familyProfile.children_count} Child, {familyProfile.seniors_count} Senior) • Tailored Mode
            </span>
          </button>
        </nav>

        {/* Right: Gemini Status + Quick Search */}
        <div className="flex items-center gap-2.5">
          <Badge variant="emerald" className="hidden sm:inline-flex">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            {geminiActive ? "GenAI Active • Gemini-Powered" : "GenAI Active • Smart Fallback"}
          </Badge>

          <div className="relative">
            <label htmlFor="quick-search-input" className="sr-only">
              Search hacks or routines
            </label>
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-300"
              aria-hidden="true"
            />
            <input
              id="quick-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search hacks or routines..."
              className="w-48 rounded-lg border border-[#1E2D45] bg-[#131D2E] py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-400 focus:w-56 focus:border-emerald-500/50 focus:outline-none transition-all"
            />
          </div>
        </div>
      </div>
    </header>
  );
};
