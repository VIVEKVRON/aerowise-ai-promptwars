import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ImpactDashboard } from "@/components/ImpactDashboard";
import { RoutineTimeline } from "@/components/RoutineTimeline";
import { DEFAULT_ROUTINES, PRESET_AQI_DATA } from "@/data/presets";
import App from "@/App";

describe("RoutineTimeline & ImpactDashboard", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          ...PRESET_AQI_DATA["Bengaluru"],
          status: "ok",
          gemini_configured: true,
          explanation: "Mocked impact explanation.",
        }),
      })
    );
  });

  it("renders all 4 routine items and triggers toggle callback", () => {
    const onToggle = vi.fn();
    render(
      <RoutineTimeline
        routines={DEFAULT_ROUTINES}
        onToggle={onToggle}
        onRegenerate={vi.fn()}
        isRegenerating={false}
      />
    );

    expect(screen.getByText(/07:00 AM/i)).toBeInTheDocument();
    expect(screen.getByText(/08:30 AM/i)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("routine-switch-commute"));
    expect(onToggle).toHaveBeenCalledWith("commute");
  });

  it("renders ImpactDashboard rings and exposure comparison", () => {
    render(
      <ImpactDashboard
        co2SavedKg={6.8}
        pm25AvoidedPct={74}
        ecoPoints={140}
        standardExposure={85}
        aerowiseExposure={22}
        explanation="By shifting transit, your family cut PM2.5 risk."
        isExplaining={false}
      />
    );

    expect(screen.getByTestId("ring-Saved Today")).toHaveTextContent("-6.8");
    expect(screen.getByTestId("ring-Inhalation Avoided")).toHaveTextContent("-74%");
    expect(screen.getByTestId("ring-Eco Points")).toHaveTextContent("+140");
    expect(screen.getByTestId("impact-explanation")).toHaveTextContent("cut PM2.5 risk");
  });

  it("loads New Delhi AQI 418 on first paint and updates rings on routine toggle", async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId("city-selector-btn")).toHaveTextContent("New Delhi, NCR — AQI 418");
    });
    expect(screen.getByTestId("ring-Saved Today")).toHaveTextContent("-6.8");

    fireEvent.click(screen.getByTestId("routine-switch-commute"));
    expect(screen.getByTestId("ring-Saved Today")).toHaveTextContent("-2.0");
    expect(screen.getByTestId("ring-Eco Points")).toHaveTextContent("+95");
  });
});
