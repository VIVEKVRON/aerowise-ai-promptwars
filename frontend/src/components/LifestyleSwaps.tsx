import React, { useState } from "react";
import { ArrowLeftRight, Car, TrainFront, RefreshCw } from "lucide-react";
import { LifestyleSwap } from "@/types/aerowise";

interface LifestyleSwapsProps {
  swaps: LifestyleSwap[];
}

export const LifestyleSwaps: React.FC<LifestyleSwapsProps> = ({ swaps }) => {
  const [index, setIndex] = useState(0);
  const current = swaps[index % Math.max(1, swaps.length)];

  if (!current) return null;

  return (
    <section
      aria-labelledby="lifestyle-swaps-heading"
      className="rounded-2xl border border-[#1E2D45] bg-[#131D2E] p-4 shadow-xl"
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ArrowLeftRight className="h-4 w-4 text-teal-300" aria-hidden="true" />
          <h2 id="lifestyle-swaps-heading" className="text-sm font-semibold text-white">
            Sustainable Lifestyle Swaps • {current.category}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setIndex((i) => (i + 1) % swaps.length)}
          data-testid="cycle-swap-btn"
          aria-label="Cycle to next sustainable lifestyle swap"
          className="flex items-center gap-1.5 rounded-lg border border-[#1E2D45] bg-[#0E1726] px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:border-emerald-500/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <RefreshCw className="h-3 w-3" aria-hidden="true" />
          Next Swap ({(index % swaps.length) + 1}/{swaps.length})
        </button>
      </div>

      <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        {/* Standard Routine */}
        <div className="flex min-w-0 items-center gap-3 rounded-xl border border-[#1E2D45] bg-[#0E1726] p-3">
          <div
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300"
          >
            <Car className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-slate-300">Your Standard Routine:</p>
            <h3 className="text-xs font-semibold leading-snug text-slate-100">
              {current.standard_title}
            </h3>
            <p className="mt-0.5 text-[11px] leading-snug text-slate-300">
              {current.standard_metrics}
            </p>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="mx-auto my-auto flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#1E2D45] bg-[#0B1220] text-[10px] font-bold text-slate-300"
        >
          VS
        </div>

        {/* AI Smog-Safe Route */}
        <div className="flex min-w-0 items-center gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3">
          <div
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/20 text-emerald-300"
          >
            <TrainFront className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-emerald-200">AI Smog-Safe Route:</p>
            <h3 className="text-xs font-semibold leading-snug text-white">
              {current.aerowise_title}
            </h3>
            <p className="mt-0.5 text-[11px] leading-snug text-emerald-200">
              {current.aerowise_metrics}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
