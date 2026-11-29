import React, { useState } from "react";
import { Fan, CookingPot, Sprout, Home, CheckCircle2 } from "lucide-react";
import { IndoorHack } from "@/types/aerowise";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface IndoorHacksGridProps {
  hacks: IndoorHack[];
}

const ICONS = {
  fan: Fan,
  cooking: CookingPot,
  plant: Sprout,
};

export const IndoorHacksGrid: React.FC<IndoorHacksGridProps> = ({ hacks }) => {
  const [selectedHack, setSelectedHack] = useState<IndoorHack | null>(null);

  return (
    <section className="rounded-2xl border border-[#1E2D45] bg-[#131D2E] p-4 shadow-xl">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Home className="h-4 w-4 text-emerald-400" />
          <h2 className="text-sm font-semibold text-white">GenAI Indoor Air Quality Hacks</h2>
        </div>
        <span className="text-[11px] text-slate-400">Click any card for step-by-step guide</span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {hacks.map((hack) => {
          const Icon = ICONS[hack.icon] || Fan;
          return (
            <button
              key={hack.id}
              type="button"
              onClick={() => setSelectedHack(hack)}
              data-testid={`hack-card-${hack.id}`}
              className="group flex flex-col items-start rounded-xl border border-[#1E2D45] bg-[#0E1726] p-3 text-left transition hover:border-emerald-500/40 hover:bg-[#17253B]"
            >
              <div className="mb-2 flex w-full items-center justify-between">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-teal-500/30 bg-teal-500/15 text-teal-300 group-hover:scale-105 transition-transform">
                  <Icon className="h-4 w-4" />
                </div>
                <Badge variant="emerald" className="text-[10px]">
                  {hack.tag}
                </Badge>
              </div>
              <h3 className="text-xs font-semibold text-white">{hack.title}</h3>
              <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed text-slate-400">
                {hack.summary}
              </p>
            </button>
          );
        })}
      </div>

      <Dialog open={Boolean(selectedHack)} onOpenChange={(open) => !open && setSelectedHack(null)}>
        <DialogContent>
          {selectedHack && (
            <>
              <DialogHeader>
                <div className="mb-2 flex items-center gap-2">
                  <Badge variant="emerald">{selectedHack.tag}</Badge>
                </div>
                <DialogTitle>{selectedHack.title}</DialogTitle>
                <DialogDescription>{selectedHack.summary}</DialogDescription>
              </DialogHeader>
              <div className="space-y-2.5">
                {selectedHack.steps.map((step, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 rounded-lg border border-[#1E2D45] bg-[#0B1220] p-3"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <p className="text-xs leading-relaxed text-slate-200">{step}</p>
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
