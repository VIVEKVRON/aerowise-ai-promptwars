import { lazy, Suspense } from "react";
import { MotionConfig } from "framer-motion";
import { useAeroWiseState } from "@/hooks/useAeroWiseState";
import { useImpactCalculator } from "@/hooks/useImpactCalculator";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { TopNavBar } from "@/components/TopNavBar";
import { AssistantPanel } from "@/components/AssistantPanel";
import { RoutineTimeline } from "@/components/RoutineTimeline";
import { IndoorHacksGrid } from "@/components/IndoorHacksGrid";
import { LifestyleSwaps } from "@/components/LifestyleSwaps";
import { ImpactDashboard } from "@/components/ImpactDashboard";
import { CommunityHub } from "@/components/CommunityHub";

const FamilyProfileModal = lazy(() =>
  import("@/components/FamilyProfileModal").then((m) => ({ default: m.FamilyProfileModal }))
);

export default function App() {
  const state = useAeroWiseState();
  const { impact, explanation, isExplaining } = useImpactCalculator(
    state.routines,
    state.aqiData,
    state.familyProfile
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col bg-[#0B1220] text-slate-100">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-emerald-500 focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-slate-950"
        >
          Skip to main content
        </a>

        <TopNavBar
          aqiData={state.aqiData}
          familyProfile={state.familyProfile}
          searchQuery={state.searchQuery}
          onSearchChange={state.setSearchQuery}
          onSelectCity={state.handleSelectCity}
          onOpenProfileModal={() => state.setProfileModalOpen(true)}
          isLoadingAqi={state.isLoadingAqi}
          geminiActive={state.geminiActive}
        />

        <ErrorBoundary>
          <main
            id="main-content"
            tabIndex={-1}
            className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-5 focus:outline-none lg:px-6"
          >
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Left Column — AeroWise GenAI Assistant */}
              <div className="lg:col-span-3">
                <AssistantPanel
                  messages={state.messages}
                  isSending={state.isSendingChat}
                  onSendMessage={state.handleSendMessage}
                />
              </div>

              {/* Center Column — Routine, Hacks & Swaps */}
              <div className="flex flex-col gap-5 lg:col-span-5">
                <RoutineTimeline
                  routines={state.filteredRoutines}
                  onToggle={state.handleToggleRoutine}
                  onRegenerate={() => state.regenerateRoutine(state.aqiData, state.familyProfile)}
                  isRegenerating={state.isRegenerating}
                />
                <IndoorHacksGrid hacks={state.filteredHacks} />
                <LifestyleSwaps swaps={state.swaps} />
              </div>

              {/* Right Column — Direct Impact & Community */}
              <div className="flex flex-col gap-5 lg:col-span-4">
                <ImpactDashboard
                  co2SavedKg={impact.co2SavedKg}
                  pm25AvoidedPct={impact.pm25AvoidedPct}
                  ecoPoints={impact.ecoPoints}
                  standardExposure={state.aqiData.standard_exposure_ug_m3}
                  aerowiseExposure={impact.aerowiseExposure}
                  explanation={explanation}
                  isExplaining={isExplaining}
                />
                <CommunityHub
                  city={state.aqiData.city}
                  sensors={state.aqiData.sensors}
                  ecoPoints={impact.ecoPoints}
                />
              </div>
            </div>
          </main>
        </ErrorBoundary>

        <footer className="border-t border-[#1E2D45] bg-[#0B1220] px-4 py-3 text-xs text-slate-300 lg:px-6">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2">
            <span>Hack2Skill PromptWars • Challenge 6: Urban Air Quality Assistant</span>
            <span>GenAI Impact Calculator • Version 1.4</span>
          </div>
        </footer>

        <Suspense fallback={null}>
          <FamilyProfileModal
            open={state.profileModalOpen}
            onOpenChange={state.setProfileModalOpen}
            profile={state.familyProfile}
            onSave={state.handleSaveProfile}
          />
        </Suspense>
      </div>
    </MotionConfig>
  );
}
