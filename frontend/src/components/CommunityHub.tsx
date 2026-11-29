import React, { lazy, Suspense, useEffect, useState } from "react";
import { Users, Radio, Award, Car, MapPin } from "lucide-react";
import { SensorNode } from "@/types/aerowise";
import type { CommunityModalType } from "@/components/CommunityModal";

const CommunityModal = lazy(() =>
  import("@/components/CommunityModal").then((m) => ({ default: m.CommunityModal }))
);

interface CommunityHubProps {
  city: string;
  sensors: SensorNode[];
  ecoPoints: number;
}

export const CommunityHub: React.FC<CommunityHubProps> = ({ city, sensors, ecoPoints }) => {
  const [selectedSensor, setSelectedSensor] = useState<SensorNode | null>(sensors[0] ?? null);
  const [activeModal, setActiveModal] = useState<CommunityModalType>(null);

  useEffect(() => {
    setSelectedSensor(sensors[0] ?? null);
  }, [sensors]);

  const pinColor = (node: SensorNode) => {
    if (node.kind === "ev_shuttle") return "#10B981";
    if (node.aqi >= 300) return "#EF4444";
    if (node.aqi >= 150) return "#F59E0B";
    return "#14B8A6";
  };

  const handlePinKeyDown = (e: React.KeyboardEvent, node: SensorNode) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setSelectedSensor(node);
    }
  };

  return (
    <section
      aria-labelledby="community-hub-heading"
      className="rounded-2xl border border-[#1E2D45] bg-[#131D2E] p-4 shadow-xl"
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-teal-300" aria-hidden="true" />
          <h2 id="community-hub-heading" className="text-sm font-semibold text-white">
            Community Smog Defense Hub
          </h2>
        </div>
        <span className="text-[11px] text-slate-300">{city}</span>
      </div>

      {/* Interactive Accessible SVG Neighborhood AQI Node Map */}
      <div className="relative overflow-hidden rounded-xl border border-[#1E2D45] bg-[#0B1220]">
        <svg
          viewBox="0 0 100 58"
          className="h-36 w-full select-none"
          role="img"
          aria-labelledby="aqi-map-title aqi-map-desc"
        >
          <title id="aqi-map-title">{`Neighborhood AQI Nodes & EV Shuttles for ${city}`}</title>
          <desc id="aqi-map-desc">
            Interactive neighborhood map with hyperlocal air quality sensors and electric shuttle stops.
          </desc>
          <defs>
            <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#162338" strokeWidth="0.35" />
            </pattern>
          </defs>
          <rect width="100" height="58" fill="url(#grid)" />
          <path d="M 5 46 Q 35 30, 95 14" fill="none" stroke="#1E2D45" strokeWidth="1.2" />
          <path d="M 14 8 Q 50 28, 86 52" fill="none" stroke="#1E2D45" strokeWidth="1.0" />
          <path
            d="M 22 52 L 74 10"
            fill="none"
            stroke="#10B981"
            strokeOpacity="0.25"
            strokeWidth="0.9"
            strokeDasharray="2 1.5"
          />

          {sensors.map((node) => {
            const color = pinColor(node);
            const scaledY = Math.max(10, Math.min(48, Math.round(node.y * 0.56)));
            const isSelected = selectedSensor?.id === node.id;
            return (
              <g
                key={node.id}
                role="button"
                tabIndex={0}
                aria-label={`${node.name}, AQI ${node.aqi}, ${node.status}`}
                aria-pressed={isSelected}
                data-testid={`sensor-pin-${node.id}`}
                className="cursor-pointer focus:outline-none"
                onClick={() => setSelectedSensor(node)}
                onKeyDown={(e) => handlePinKeyDown(e, node)}
              >
                <circle
                  cx={node.x}
                  cy={scaledY}
                  r={isSelected ? 5.2 : 3.8}
                  fill={color}
                  fillOpacity="0.22"
                />
                <circle
                  cx={node.x}
                  cy={scaledY}
                  r={isSelected ? 2.5 : 1.9}
                  fill={color}
                  stroke={isSelected ? "#FFFFFF" : "#0B1220"}
                  strokeWidth="0.6"
                />
                <title>{`${node.name} • AQI ${node.aqi} (${node.status})`}</title>
              </g>
            );
          })}
        </svg>

        {/* Active Pin Readout Bar */}
        <div
          aria-live="polite"
          data-testid="selected-sensor-readout"
          className="flex items-center justify-between border-t border-[#1E2D45] bg-[#0E1726]/95 px-3 py-1.5 text-[11px]"
        >
          {selectedSensor ? (
            <>
              <span className="flex items-center gap-1.5 truncate font-medium text-slate-200">
                <MapPin className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                {selectedSensor.name}
              </span>
              <span className="shrink-0 text-slate-300">
                AQI <strong className="text-white">{selectedSensor.aqi}</strong> •{" "}
                {selectedSensor.status}
              </span>
            </>
          ) : (
            <span className="text-slate-300">Neighborhood AQI Nodes &amp; Shared EV Shuttles</span>
          )}
        </div>
      </div>

      {/* 3 Interactive Action Tiles */}
      <div className="mt-3 grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setActiveModal("carpool")}
          className="flex flex-col items-start rounded-xl border border-[#1E2D45] bg-[#0E1726] p-2.5 text-left transition hover:border-emerald-500/40 hover:bg-[#17253B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <Car className="mb-1.5 h-4 w-4 text-teal-300" aria-hidden="true" />
          <span className="text-[11px] font-medium leading-tight text-slate-200">
            Neighbor Carpool Matching
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveModal("sensors")}
          className="flex flex-col items-start rounded-xl border border-[#1E2D45] bg-[#0E1726] p-2.5 text-left transition hover:border-emerald-500/40 hover:bg-[#17253B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <Radio className="mb-1.5 h-4 w-4 text-emerald-400" aria-hidden="true" />
          <span className="text-[11px] font-medium leading-tight text-slate-200">
            Real-time Community Air Sensors
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveModal("leaderboard")}
          className="flex flex-col items-start rounded-xl border border-[#1E2D45] bg-[#0E1726] p-2.5 text-left transition hover:border-emerald-500/40 hover:bg-[#17253B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <Award className="mb-1.5 h-4 w-4 text-amber-300" aria-hidden="true" />
          <span className="text-[11px] font-medium leading-tight text-slate-200">
            Local Smog Volunteer Leaderboard
          </span>
        </button>
      </div>

      <Suspense fallback={null}>
        <CommunityModal
          activeModal={activeModal}
          onClose={() => setActiveModal(null)}
          city={city}
          sensors={sensors}
          ecoPoints={ecoPoints}
        />
      </Suspense>
    </section>
  );
};
