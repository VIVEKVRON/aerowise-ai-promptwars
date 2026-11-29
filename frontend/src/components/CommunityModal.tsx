import React from "react";
import { SensorNode } from "@/types/aerowise";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type CommunityModalType = "carpool" | "sensors" | "leaderboard" | null;

interface CommunityModalProps {
  activeModal: CommunityModalType;
  onClose: () => void;
  city: string;
  sensors: SensorNode[];
  ecoPoints: number;
}

export const CommunityModal: React.FC<CommunityModalProps> = ({
  activeModal,
  onClose,
  city,
  sensors,
  ecoPoints,
}) => {
  return (
    <Dialog open={activeModal !== null} onOpenChange={(open) => !open && onClose()}>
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
                  <p className="text-slate-300">
                    Tata Nexon EV → Central Metro Corridor (2 seats free)
                  </p>
                </div>
                <Badge variant="emerald">Match 96%</Badge>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-[#1E2D45] bg-[#0B1220] p-3">
                <div>
                  <p className="font-semibold text-white">Rao Family • 06:15 PM</p>
                  <p className="text-slate-300">Shared Evening Grocery Co-Delivery + Shuttle</p>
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
                    <p className="text-slate-300">PM2.5: {s.pm25} µg/m³</p>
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
                {
                  rank: 2,
                  name: `Your Household (Today +${ecoPoints})`,
                  pts: 740 + ecoPoints,
                  co2: "34.1 kg CO₂",
                },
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
                      <p className="text-slate-300">Saved {row.co2} this week</p>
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
  );
};
