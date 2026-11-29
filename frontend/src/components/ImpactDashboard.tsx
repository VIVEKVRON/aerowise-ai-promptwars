import React from "react";
import { motion } from "framer-motion";
import { Target, Lightbulb } from "lucide-react";

interface ImpactDashboardProps {
  co2SavedKg: number;
  pm25AvoidedPct: number;
  ecoPoints: number;
  standardExposure: number;
  aerowiseExposure: number;
  explanation: string;
  isExplaining: boolean;
}

interface RingProps {
  valueText: string;
  subText: string;
  label: string;
  percent: number;
  color: string;
}

const ProgressRing: React.FC<RingProps> = ({ valueText, subText, label, percent, color }) => {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative flex h-24 w-24 items-center justify-center">
        <svg
          className="h-24 w-24 -rotate-90"
          viewBox="0 0 84 84"
          role="img"
          aria-label={`${label}: ${valueText} ${subText}`}
        >
          <title>{`${label}: ${valueText} ${subText}`}</title>
          <circle
            cx="42"
            cy="42"
            r={radius}
            fill="transparent"
            stroke="#1E2D45"
            strokeWidth="6"
          />
          <motion.circle
            cx="42"
            cy="42"
            r={radius}
            fill="transparent"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 0.55, ease: "easeOut" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-base font-bold text-white" data-testid={`ring-${label}`}>
            {valueText}
          </span>
          <span className="text-[10px] text-slate-300">{subText}</span>
        </div>
      </div>
      <span className="mt-1 text-[11px] font-medium text-slate-200">{label}</span>
    </div>
  );
};

export const ImpactDashboard: React.FC<ImpactDashboardProps> = ({
  co2SavedKg,
  pm25AvoidedPct,
  ecoPoints,
  standardExposure,
  aerowiseExposure,
  explanation,
  isExplaining,
}) => {
  const co2Pct = Math.min(100, (co2SavedKg / 8) * 100);
  const pointsPct = Math.min(100, (ecoPoints / 160) * 100);
  const aeroBarWidth = Math.max(
    8,
    Math.min(100, (aerowiseExposure / Math.max(1, standardExposure)) * 100)
  );

  return (
    <section
      aria-labelledby="impact-dashboard-heading"
      className="rounded-2xl border border-[#1E2D45] bg-[#131D2E] p-4 shadow-xl"
    >
      <div className="mb-3 flex items-center gap-2">
        <Target className="h-4 w-4 text-emerald-400" aria-hidden="true" />
        <h2 id="impact-dashboard-heading" className="text-sm font-semibold text-white">
          Direct Impact of Your Choices
        </h2>
      </div>

      {/* 3 Animated Rings */}
      <div
        className="grid grid-cols-3 gap-2 py-1"
        aria-live="polite"
        aria-label="Live daily carbon and respiratory impact totals"
      >
        <ProgressRing
          valueText={`-${co2SavedKg.toFixed(1)}`}
          subText="kg CO₂"
          label="Saved Today"
          percent={co2Pct}
          color="#10B981"
        />
        <ProgressRing
          valueText={`-${pm25AvoidedPct}%`}
          subText="PM2.5"
          label="Inhalation Avoided"
          percent={pm25AvoidedPct}
          color="#14B8A6"
        />
        <ProgressRing
          valueText={`+${ecoPoints}`}
          subText="pts"
          label="Eco Points"
          percent={pointsPct}
          color="#2DD4BF"
        />
      </div>

      {/* PM2.5 Inhalation Saved Comparison Bar */}
      <div className="mt-4 rounded-xl border border-[#1E2D45] bg-[#0E1726] p-3">
        <h3 className="mb-2 text-xs font-semibold text-slate-200">PM2.5 Inhalation Saved</h3>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-[11px]">
            <span className="w-28 shrink-0 text-slate-300">Standard exposure</span>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-800">
              <div className="h-full w-full rounded-full bg-slate-500/80" />
            </div>
            <span className="w-14 text-right font-medium text-slate-200">
              {standardExposure.toFixed(0)} µg/m³
            </span>
          </div>

          <div className="flex items-center gap-2 text-[11px]">
            <span className="w-28 shrink-0 text-slate-200">AeroWise route</span>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-800">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
                initial={{ width: "0%" }}
                animate={{ width: `${aeroBarWidth}%` }}
                transition={{ duration: 0.45 }}
              />
            </div>
            <span className="w-14 text-right font-semibold text-emerald-300">
              {aerowiseExposure.toFixed(0)} µg/m³
            </span>
          </div>
        </div>
      </div>

      {/* Direct Impact Explanation */}
      <div
        aria-live="polite"
        className="mt-3 rounded-xl border border-amber-500/35 bg-gradient-to-br from-amber-500/10 to-teal-500/10 p-3"
      >
        <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-amber-200">
          <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
          <h3>Direct Impact Explanation</h3>
          {isExplaining && <span className="ml-auto text-[10px] text-slate-300">Updating...</span>}
        </div>
        <p className="text-xs leading-relaxed text-slate-100" data-testid="impact-explanation">
          {explanation}
        </p>
      </div>
    </section>
  );
};
