import { FocusedCountdown } from "./components/FocusedCountdown"
import { Header } from "./components/Header"
import { MilestoneList } from "./components/MilestoneList"
import { WinterProgress } from "./components/WinterProgress"
import { useMilestones } from "./hooks/UseMilestones"
import { useAppearance } from "./hooks/useThemeToggle"

export default () => {
  const {
    milestones,
    focusedMilestone,
    orderedMilestones,
    focusMilestone,
    loading,
    error,
  } = useMilestones()
  const { error: appearanceError } = useAppearance()

  return (
    <div className="min-h-screen min-[1000px]:h-dvh min-[1000px]:overflow-hidden">
      <div className="min-[1000px]:hidden">
        <Header />
      </div>

      <main className="flex flex-col min-[1000px]:grid min-[1000px]:h-dvh min-[1000px]:grid-cols-[272px_minmax(0,1fr)]">
        <div className="min-w-0 px-5 py-8 sm:px-9 min-[1000px]:col-start-2 min-[1000px]:row-start-1 min-[1000px]:overflow-y-auto min-[1000px]:px-10 min-[1000px]:py-12 xl:px-14">
          <section className="mb-9 max-w-5xl mx-auto">
            <h1 className="font-heading text-3xl md:text-5xl font-bold tracking-tight leading-tight">
              Brighter days are
              <span className="text-solara-accent"> ahead.</span>
            </h1>
          </section>

          {appearanceError && (
            <p role="alert" className="mb-4 text-sm text-solara-accent">
              Unable to load appearance: {appearanceError}
            </p>
          )}
          {loading ? (
            <p role="status" className="text-solara-muted">
              Loading milestones…
            </p>
          ) : error !== null ? (
            <p role="alert" className="text-solara-accent">
              Unable to load milestones: {error}
            </p>
          ) : focusedMilestone ? (
            <>
              <div className="grid grid-cols-1 gap-6 max-w-5xl mx-auto">
                <div className="min-w-0">
                  <FocusedCountdown
                    key={focusedMilestone.id}
                    milestone={focusedMilestone}
                  />
                </div>
              </div>
            </>
          ) : (
            <p role="status" className="text-solara-muted">
              No upcoming milestones.
            </p>
          )}
          {!loading && error === null && milestones.length > 0 && (
            <WinterProgress
              milestones={milestones}
              onSelectMilestone={focusMilestone}
            />
          )}
        </div>
        {!loading && error == null && focusedMilestone && (
          <MilestoneList
            milestones={orderedMilestones}
            onUpdateFocusMilestone={focusMilestone}
            focusedMilestoneId={focusedMilestone.id}
          />
        )}
      </main>
    </div>
  )
}
