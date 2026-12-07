import { useAppearance } from "./hooks/useThemeToggle"
import { useEffect, useState } from "react"
import { Header } from "./components/Header"
import { FocusedCountdown } from "./components/FocusedCountdown"
import { MilestoneList } from "./components/MilestoneList"
import { type Milestone, MilestonesService } from "../bindings/changeme"
import { CalendarArrowRight } from "lucide-react"
import { Timeline } from "@calendarjs/react"
import "@calendarjs/ce/dist/style.css"

import "./index.css"

export default () => {
  const {
    appearance,
    loading: appearanceLoading,
    saving: appearanceSaving,
    error: appearanceError,
    setAppearance,
  } = useAppearance()
  const [milestones, setMilestones] = useState<Milestone[]>([])
  const [focusedMilestone, setFocusedMilestone] = useState<Milestone | null>(
    null,
  )
  const [timelineVisible, setTimelineVisible] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    const fetchMilestones = async () => {
      try {
        const milestones = (await MilestonesService.GetMilestones()) ?? []
        if (!active) return

        setMilestones(milestones)
        setFocusedMilestone(
          milestones
            .filter(
              (milestone) => new Date(milestone.date).getTime() > Date.now(),
            )
            .sort(
              (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
            )[0] ?? null,
        )
      } catch (error) {
        if (!active) return
        setError(error instanceof Error ? error.message : String(error))
      } finally {
        if (active) setLoading(false)
      }
    }

    void fetchMilestones()
    return () => {
      active = false
    }
  }, [])

  const updateFocusMilestone = (milestone: Milestone) =>
    setFocusedMilestone(milestone)

  const upcomingMilestones = () => {
    return [...milestones]
      .filter((milestone) => new Date() < new Date(milestone.date)) // Remove milestones that have passed.
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()) // Order milestones by date (nearest to furthest away)
  }

  const orderedMilestones = () => {
    return [...upcomingMilestones()].sort(
      (a, b) => Number(b.pinned) - Number(a.pinned),
    ) // Sort milestones by pinned status
  }

  const togglePinned = (id: number) => {
    setMilestones((current) =>
      current.map((milestone) =>
        milestone.id === id
          ? { ...milestone, pinned: !milestone.pinned }
          : milestone,
      ),
    )
  }

  const onTimelineToggle = () => setTimelineVisible(!timelineVisible)

  return (
    <div className="min-h-screen min-[1000px]:h-dvh min-[1000px]:overflow-hidden">
      <div className="min-[1000px]:hidden">
        <Header />
      </div>

      <main className="flex flex-col min-[1000px]:grid min-[1000px]:h-dvh min-[1000px]:grid-cols-[272px_minmax(0,1fr)]">
        <div className="min-w-0 px-5 py-8 sm:px-9 min-[1000px]:col-start-2 min-[1000px]:row-start-1 min-[1000px]:overflow-y-auto min-[1000px]:px-10 min-[1000px]:py-12 xl:px-14">
          <section className="mb-9 max-w-5xl mx-auto">
            <p className="text-solara-accent text-xs font-bold tracking-[2px] uppercase mb-3">
              A LITTLE CLOSER TO SPRING
            </p>

            <h1 className="font-heading text-3xl md:text-5xl font-bold tracking-tight leading-tight">
              Brighter days are
              <span className="text-solara-accent"> ahead.</span>
            </h1>

            <p className="text-solara-muted mt-3 text-sm md:text-base">
              Keep track of the little milestones that make winter easier.
            </p>
          </section>

          <div className="mb-6">
            <label
              htmlFor="appearance"
              className="mr-3 text-sm text-solara-muted"
            >
              Appearance
            </label>
            <select
              id="appearance"
              value={appearance}
              disabled={appearanceLoading || appearanceSaving}
              onChange={(e) => {
                const next = e.target.value
                if (next === "light" || next === "dark" || next === "system") {
                  void setAppearance(next)
                }
              }}
              className="rounded-lg border border-solara-border bg-solara-surface px-3 py-2 text-solara-foreground"
            >
              <option value="system">System</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
            {appearanceError && (
              <p role="alert" className="mt-2 text-sm text-solara-accent">
                Unable to update theme: {appearanceError}
              </p>
            )}
          </div>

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
                      data={upcomingMilestones().slice(0, 5)}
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

          <p className="mt-8 text-center text-xs tracking-wide text-solara-muted">
            A little more light. A little closer to spring.
          </p>
        </div>
        {!loading && error === null && focusedMilestone && (
          <MilestoneList
            milestones={orderedMilestones()}
            onTogglePinned={togglePinned}
            onUpdateFocusMilestone={updateFocusMilestone}
            focusedMilestoneId={focusedMilestone.id}
          />
        )}
      </main>
    </div>
  )
}
