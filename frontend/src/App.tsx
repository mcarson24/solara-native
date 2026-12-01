import { useState } from "react"
import { Header } from "./components/Header"
import { FocusedCountdown } from "./components/FocusedCountdown"
import { MilestoneList } from "./components/MilestoneList"
import { type Milestone } from "./types/Milestone"
import { CalendarArrowRight } from "lucide-react"
// import milestoneData from "./data/milestones.json"
import { Timeline } from "@calendarjs/react"
import "@calendarjs/ce/dist/style.css"

import "./index.css"

export default () => {
  const [milestones, setMilestones] = useState<Milestone[]>(milestoneData)
  const [focusedMilestone, setfocusedMilestone] = useState(milestones[0])
  const [timelineVisible, setTimelineVisible] = useState(false)

  const updateFocusMilestone = (milestone: Milestone) =>
    setfocusedMilestone(milestone)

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
    <div className="min-h-screen">
      <Header />

      <main className="max-w-[1400px] mx-auto px-5 lg:px-10 py-6 lg:py-8">
        <section className="mb-9">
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

        <div
          className={`grid grid-cols-1 gap-6 ${timelineVisible ? "min-[1100px]:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem]" : ""}`}
        >
          <div className="min-w-0">
            <FocusedCountdown
              milestone={focusedMilestone}
              timelineVisible={timelineVisible}
              onTimelineToggle={onTimelineToggle}
            ></FocusedCountdown>
          </div>
          {timelineVisible && (
            <aside
              id="upcoming-timeline"
              aria-labelledby="upcoming-timeline-title"
              className="min-w-0 rounded-2xl border border-solara-border bg-solara-surface p-4 sm:p-6 min-[1100px]:border-0 min-[1100px]:bg-transparent min-[1100px]:p-0 min-[1100px]:px-2"
            >
              <h2
                id="upcoming-timeline-title"
                className="flex items-center gap-2 font-heading font-bold text-lg sm:text-xl text-solara-accent min-[1100px]:justify-end"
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
        <MilestoneList
          milestones={orderedMilestones()}
          onTogglePinned={togglePinned}
          onUpdateFocusMilestone={updateFocusMilestone}
          focusedMilestoneId={focusedMilestone.id}
        />

        {/* <footer className="flex flex-col sm:flex-row justify-between gap-3 border-t border-solara-border mt-14 pt-6 text-solara-muted text-xs">
          <div className="flex items-center gap-3">
            <Sun className="w-7 h-7 text-solara-accent" />
            <span className="font-heading font-bold text-white text-base">
              Solara
            </span>
          </div>
        </footer> */}
      </main>
    </div>
  )
}
