import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { CommunityHub } from "@/components/CommunityHub";
import { IndoorHacksGrid } from "@/components/IndoorHacksGrid";
import { DEFAULT_HACKS, PRESET_AQI_DATA } from "@/data/presets";
import { STORAGE_KEYS } from "@/constants/aerowise";
import App from "@/App";

function ThrowingChild(): JSX.Element {
  throw new Error("Simulated render crash");
}

describe("Accessibility, Modals, ErrorBoundary, and Persistence", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          ...PRESET_AQI_DATA["New Delhi"],
          status: "ok",
          gemini_configured: true,
          explanation: "Accessible mock explanation.",
        }),
      })
    );
  });

  it("renders skip link, semantic landmarks, and aria-live regions", async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/GenAI Active • Gemini-Powered/i)).toBeInTheDocument();
    });
    expect(screen.getByText("Skip to main content")).toHaveAttribute("href", "#main-content");
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
    expect(screen.getByRole("log", { name: /AeroWise AI assistant conversation/i })).toHaveAttribute(
      "aria-live",
      "polite"
    );
    expect(screen.getByTestId("impact-explanation").closest("[aria-live='polite']")).toBeTruthy();
  });

  it("supports keyboard Enter and Space activation on SVG sensor pins", () => {
    const delhi = PRESET_AQI_DATA["New Delhi"];
    render(<CommunityHub city={delhi.city} sensors={delhi.sensors} ecoPoints={140} />);

    expect(screen.getByTestId("selected-sensor-readout")).toHaveTextContent("Lodhi Colony Node");

    const secondPin = screen.getByTestId("sensor-pin-s2");
    fireEvent.keyDown(secondPin, { key: "Enter" });
    expect(screen.getByTestId("selected-sensor-readout")).toHaveTextContent(
      "Connaught Place Sensor"
    );

    const thirdPin = screen.getByTestId("sensor-pin-s3");
    fireEvent.keyDown(thirdPin, { key: " " });
    expect(screen.getByTestId("selected-sensor-readout")).toHaveTextContent("Hauz Khas EV Hub");
  });

  it("opens and closes lazy-loaded IndoorHackModal cleanly", async () => {
    render(<IndoorHacksGrid hacks={DEFAULT_HACKS} />);

    fireEvent.click(screen.getByTestId("hack-card-hack-hepa"));
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
    expect(screen.getByText(/Obtain a 20-inch box fan/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("persists toggled routines to localStorage across renders", async () => {
    const { unmount } = render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/GenAI Active • Gemini-Powered/i)).toBeInTheDocument();
    });
    fireEvent.click(screen.getByTestId("routine-switch-commute"));
    const savedRaw = localStorage.getItem(STORAGE_KEYS.ROUTINES);
    expect(savedRaw).toContain('"id":"commute","time":"08:30 AM"');
    expect(savedRaw).toContain('"enabled":false');

    unmount();
    render(<App />);
    await waitFor(() => {
      expect(screen.getByTestId("ring-Saved Today")).toHaveTextContent("-2.0");
    });
  });

  it("renders ErrorBoundary alert UI when a child throws", () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <ThrowingChild />
      </ErrorBoundary>
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Simulated render crash");
    expect(screen.getByRole("button", { name: /Retry Dashboard/i })).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
