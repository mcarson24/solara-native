import { useAppearance } from "./hooks/useThemeToggle"
import { useState } from "react"
import { Header } from "./components/Header"
import { WinterProgress } from "./components/WinterProgress"
import { FocusedCountdown } from "./components/FocusedCountdown"
import { MilestoneList } from "./components/MilestoneList"
import { CalendarArrowRight } from "lucide-react"
import { Timeline } from "@calendarjs/react"
import { useMilestones } from "./hooks/UseMilestones"
import "@calendarjs/ce/dist/style.css"

export default () => {
  const {
    milestones,
    focusedMilestone,
    upcomingMilestones,
    orderedMilestones,
    focusMilestone,
    togglePinned,
    loading,
    error,
    pinError,
  } = useMilestones()
  const { error: appearanceError } = useAppearance()
  const [timelineVisible, setTimelineVisible] = useState(false)

  const onTimelineToggle = () => setTimelineVisible((visible) => !visible)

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
          {pinError && (
            <p role="alert" className="mb-4 text-sm text-solara-accent">
              Unable to save pinned milestones: {pinError}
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
                    timelineVisible={timelineVisible}
                    onTimelineToggle={onTimelineToggle}
                  />
                </div>
                {timelineVisible && (
                  <aside
                    id="upcoming-timeline"
                    aria-labelledby="upcoming-timeline-title"
                    className="min-w-0 rounded-2xl border border-solara-border bg-solara-surface p-5 sm:p-7"
                  >
                    <h2
                      id="upcoming-timeline-title"
                      className="flex items-center gap-2 font-heading font-bold text-lg sm:text-xl text-solara-accent"
                    >
                      <CalendarArrowRight className="h-5 w-5 shrink-0" />
                      <span>Upcoming milestones</span>
                    </h2>
                    <Timeline
                      data={upcomingMilestones.slice(0, 5)}
                      format="MMMM DD"
                      align="right"
                    />
                  </aside>
                )}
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
        {!loading &&
          error == null &&
          focusedMilestone && (
            <MilestoneList
              milestones={orderedMilestones}
              onTogglePinned={togglePinned}
              onUpdateFocusMilestone={focusMilestone}
              focusedMilestoneId={focusedMilestone.id}
            />
          )}
      </main>
    </div>
  )
}
