import React from "react";
import { Home, TrainFront, Wind, Car, Sparkles, RefreshCw } from "lucide-react";
import { RoutineItem } from "@/types/aerowise";
import { Switch } from "@/components/ui/switch";

interface RoutineTimelineProps {
  routines: RoutineItem[];
  onToggle: (id: string) => void;
  onRegenerate: () => void;
  isRegenerating: boolean;
}

const ICONS = {
  home: Home,
  train: TrainFront,
  wind: Wind,
  car: Car,
};

export const RoutineTimeline: React.FC<RoutineTimelineProps> = ({
  routines,
  onToggle,
  onRegenerate,
  isRegenerating,
}) => {
  return (
    <section
      aria-labelledby="routine-timeline-heading"
      className="rounded-2xl border border-[#1E2D45] bg-[#131D2E] p-4 shadow-xl"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-teal-300" aria-hidden="true" />
          <h2 id="routine-timeline-heading" className="text-sm font-semibold text-white">
            AI-Tailored Daily Routine • Low-Emission &amp; Smog-Safe
          </h2>
        </div>

        <button
          type="button"
          onClick={onRegenerate}
          disabled={isRegenerating}
          className="flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 ${isRegenerating ? "animate-spin" : ""}`} aria-hidden="true" />
          Regenerate with AI
        </button>
      </div>

      <div className="relative space-y-3">
        {routines.map((item) => {
          const Icon = ICONS[item.icon] || Home;
          return (
            <div key={item.id} className="flex items-center gap-3">
              {/* Time Column */}
              <div className="w-16 shrink-0 text-right">
                <div className="text-xs font-semibold text-slate-200">{item.time}</div>
                <div className="text-[11px] text-slate-300">{item.slot_label}</div>
              </div>

              {/* Timeline Node */}
              <div className="relative flex flex-col items-center" aria-hidden="true">
                <span
                  className={`h-2.5 w-2.5 rounded-full border-2 ${
                    item.enabled
                      ? "border-emerald-400 bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)]"
                      : "border-slate-500 bg-slate-800"
                  }`}
                />
              </div>

              {/* Card */}
              <div
                className={`flex min-w-0 flex-1 items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition ${
                  item.enabled
                    ? "border-[#253856] bg-[#162236]"
                    : "border-[#1A263B] bg-[#0E1726]/80 opacity-75"
                }`}
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div
                    aria-hidden="true"
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                      item.enabled
                        ? "border-teal-500/30 bg-teal-500/15 text-teal-300"
                        : "border-slate-700 bg-slate-800 text-slate-300"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-xs font-semibold text-white">{item.title}</h3>
                    <p className="truncate text-[11px] text-slate-300">{item.subtitle}</p>
                  </div>
                </div>

                <Switch
                  checked={item.enabled}
                  onCheckedChange={() => onToggle(item.id)}
                  aria-label={`Toggle ${item.slot_label} routine`}
                  data-testid={`routine-switch-${item.id}`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
