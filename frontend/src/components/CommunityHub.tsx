import React, { useState, useEffect } from "react";
import { Users, Radio, Award, Car, MapPin } from "lucide-react";
import { SensorNode } from "@/types/aerowise";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface CommunityHubProps {
  city: string;
  sensors: SensorNode[];
  ecoPoints: number;
}

type ModalType = "carpool" | "sensors" | "leaderboard" | null;

export const CommunityHub: React.FC<CommunityHubProps> = ({ city, sensors, ecoPoints }) => {
  const [selectedSensor, setSelectedSensor] = useState<SensorNode | null>(sensors[0] ?? null);
  const [activeModal, setActiveModal] = useState<ModalType>(null);

  useEffect(() => {
    setSelectedSensor(sensors[0] ?? null);
  }, [sensors]);

  const pinColor = (node: SensorNode) => {
    if (node.kind === "ev_shuttle") return "#10B981";
    if (node.aqi >= 300) return "#EF4444";
    if (node.aqi >= 150) return "#F59E0B";
    return "#14B8A6";
  };

  return (
    <section className="rounded-2xl border border-[#1E2D45] bg-[#131D2E] p-4 shadow-xl">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-teal-400" />
          <h2 className="text-sm font-semibold text-white">Community Smog Defense Hub</h2>
        </div>
        <span className="text-[11px] text-slate-400">{city}</span>
      </div>

      {/* Interactive SVG Neighborhood AQI Node Map */}
      <div className="relative overflow-hidden rounded-xl border border-[#1E2D45] bg-[#0B1220]">
        <svg viewBox="0 0 100 58" className="h-36 w-full select-none">
          {/* Grid & Arterial Roads */}
          <defs>
            <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#162338" strokeWidth="0.35" />
            </pattern>
          </defs>
          <rect width="100" height="58" fill="url(#grid)" />
          <path d="M 5 46 Q 35 30, 95 14" fill="none" stroke="#1E2D45" strokeWidth="1.2" />
          <path d="M 14 8 Q 50 28, 86 52" fill="none" stroke="#1E2D45" strokeWidth="1.0" />
          <path d="M 22 52 L 74 10" fill="none" stroke="#10B981" strokeOpacity="0.25" strokeWidth="0.9" strokeDasharray="2 1.5" />

          {/* Dynamic Sensor & EV Shuttle Pins */}
          {sensors.map((node) => {
            const color = pinColor(node);
            const scaledY = Math.max(10, Math.min(48, Math.round(node.y * 0.56)));
            const isSelected = selectedSensor?.id === node.id;
            return (
              <g
                key={node.id}
                className="cursor-pointer"
                onClick={() => setSelectedSensor(node)}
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
                  stroke="#0B1220"
                  strokeWidth="0.6"
                />
                <title>{`${node.name} • AQI ${node.aqi} (${node.status})`}</title>
              </g>
            );
          })}
        </svg>

        {/* Active Pin Readout Bar */}
        <div className="flex items-center justify-between border-t border-[#1E2D45] bg-[#0E1726]/95 px-3 py-1.5 text-[11px]">
          {selectedSensor ? (
            <>
              <span className="flex items-center gap-1.5 truncate font-medium text-slate-200">
                <MapPin className="h-3 w-3 text-emerald-400" />
                {selectedSensor.name}
              </span>
              <span className="shrink-0 text-slate-400">
                AQI <strong className="text-white">{selectedSensor.aqi}</strong> •{" "}
                {selectedSensor.status}
              </span>
            </>
          ) : (
            <span className="text-slate-400">Neighborhood AQI Nodes &amp; Shared EV Shuttles</span>
          )}
        </div>
      </div>

      {/* 3 Interactive Action Tiles */}
      <div className="mt-3 grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setActiveModal("carpool")}
          className="flex flex-col items-start rounded-xl border border-[#1E2D45] bg-[#0E1726] p-2.5 text-left transition hover:border-emerald-500/40 hover:bg-[#17253B]"
        >
          <Car className="mb-1.5 h-4 w-4 text-teal-400" />
          <span className="text-[11px] font-medium leading-tight text-slate-200">
            Neighbor Carpool Matching
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveModal("sensors")}
          className="flex flex-col items-start rounded-xl border border-[#1E2D45] bg-[#0E1726] p-2.5 text-left transition hover:border-emerald-500/40 hover:bg-[#17253B]"
        >
          <Radio className="mb-1.5 h-4 w-4 text-emerald-400" />
          <span className="text-[11px] font-medium leading-tight text-slate-200">
            Real-time Community Air Sensors
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveModal("leaderboard")}
          className="flex flex-col items-start rounded-xl border border-[#1E2D45] bg-[#0E1726] p-2.5 text-left transition hover:border-emerald-500/40 hover:bg-[#17253B]"
        >
          <Award className="mb-1.5 h-4 w-4 text-amber-400" />
          <span className="text-[11px] font-medium leading-tight text-slate-200">
            Local Smog Volunteer Leaderboard
          </span>
        </button>
      </div>

      {/* Community Modals */}
      <Dialog open={activeModal !== null} onOpenChange={(open) => !open && setActiveModal(null)}>
        <DialogContent>
          {activeModal === "carpool" && (
            <>
              <DialogHeader>
                <DialogTitle>Neighbor EV Carpool Matching • {city}</DialogTitle>
                <DialogDescription>
                  Verified households within 600m sharing low-emission school &amp; office runs.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between rounded-lg border border-[#1E2D45] bg-[#0B1220] p-3">
                  <div>
                    <p className="font-semibold text-white">Verma Household • 08:15 AM</p>
                    <p className="text-slate-400">Tata Nexon EV → Central Metro Corridor (2 seats free)</p>
                  </div>
                  <Badge variant="emerald">Match 96%</Badge>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-[#1E2D45] bg-[#0B1220] p-3">
                  <div>
                    <p className="font-semibold text-white">Rao Family • 06:15 PM</p>
                    <p className="text-slate-400">Shared Evening Grocery Co-Delivery + Shuttle</p>
                  </div>
                  <Badge variant="emerald">Match 91%</Badge>
                </div>
              </div>
            </>
          )}

          {activeModal === "sensors" && (
            <>
              <DialogHeader>
                <DialogTitle>Hyperlocal Community Air Sensors • {city}</DialogTitle>
                <DialogDescription>
                  Live neighborhood particulate nodes and clean-air EV shuttle corridors.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2 text-xs">
                {sensors.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-lg border border-[#1E2D45] bg-[#0B1220] p-2.5"
                  >
                    <div>
                      <p className="font-semibold text-white">{s.name}</p>
                      <p className="text-slate-400">PM2.5: {s.pm25} µg/m³</p>
                    </div>
                    <Badge variant={s.aqi >= 300 ? "red" : s.aqi >= 150 ? "amber" : "emerald"}>
                      AQI {s.aqi}
                    </Badge>
                  </div>
                ))}
              </div>
            </>
          )}

          {activeModal === "leaderboard" && (
            <>
              <DialogHeader>
                <DialogTitle>Local Smog Volunteer Leaderboard</DialogTitle>
                <DialogDescription>
                  Neighborhood households ranked by weekly CO₂ avoided and Eco Points.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2 text-xs">
                {[
                  { rank: 1, name: "The Kapoor Family", pts: 980, co2: "42.4 kg CO₂" },
                  { rank: 2, name: "Your Household (Today +" + ecoPoints + ")", pts: 740 + ecoPoints, co2: "34.1 kg CO₂" },
                  { rank: 3, name: "Mehta & Kids Carpool", pts: 695, co2: "29.8 kg CO₂" },
                ].map((row) => (
                  <div
                    key={row.rank}
                    className="flex items-center justify-between rounded-lg border border-[#1E2D45] bg-[#0B1220] p-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20 font-bold text-emerald-300">
                        #{row.rank}
                      </span>
                      <div>
                        <p className="font-semibold text-white">{row.name}</p>
                        <p className="text-slate-400">Saved {row.co2} this week</p>
                      </div>
                    </div>
                    <Badge variant="emerald">{row.pts} pts</Badge>
                  </div>
                ))}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
};
