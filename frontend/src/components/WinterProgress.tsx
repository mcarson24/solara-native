import { useEffect, useState } from "react"
import moment from "moment"

import { type Milestone } from "../../bindings/changeme"
import { getWinterProgress } from "../utils/winterProgress"

type WinterProgressProps = {
  milestones: Milestone[]
  onSelectMilestone: (milestone: Milestone) => void
}

export const WinterProgress = ({
  milestones,
  onSelectMilestone,
}: WinterProgressProps) => {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    let timeout: number

    // Update the progress bar at local midnight, even if the app stays open overnight.
    const scheduleNextUpdate = () => {
      const current = new Date()
      const nextMidnight = new Date(current)
      nextMidnight.setHours(24, 0, 0, 0)

      timeout = window.setTimeout(() => {
        setNow(new Date())
        scheduleNextUpdate()
      }, nextMidnight.getTime() - current.getTime())
    }

    scheduleNextUpdate()
    return () => window.clearTimeout(timeout)
  }, [])

  const { totalDays, completedDays, percentage } = getWinterProgress(now)
  const displayedPercentage = Math.floor(percentage)
  const progressMilestones = milestones
    .flatMap((milestone) => {
      const date = new Date(milestone.date)
      // Include the spring equinox on the closing date as the 100% endpoint.
      if (
        !Number.isFinite(date.getTime()) ||
        date < new Date(2026, 11, 21) ||
        date >= new Date(2027, 2, 21)
      )
        return []

      return [
        {
          milestone,
          position: getWinterProgress(date).percentage,
        },
      ]
    })
    .sort((a, b) => a.position - b.position)

  return (
    <section
      aria-labelledby="winter-progress-title"
      className="mt-6 rounded-2xl border border-solara-border bg-solara-surface p-4 sm:p-6"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 id="winter-progress-title" className="font-heading font-bold">
          Winter progress
        </h2>
        <span className="text-sm font-bold tabular-nums text-solara-accent">
          {displayedPercentage}%
        </span>
      </div>

      <div className="mt-3 overflow-x-auto">
        <div className="min-w-[640px] px-3 pt-2 pb-1">
          <div className="relative">
            <div
              role="progressbar"
              aria-labelledby="winter-progress-title"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={displayedPercentage}
              aria-valuetext={`${displayedPercentage}% complete, ${completedDays} of ${totalDays} days`}
              className="h-3 overflow-hidden rounded-full bg-solara-hover"
            >
              <div
                className="h-full rounded-full bg-solara-accent motion-safe:transition-[width]"
                style={{ width: `${percentage}%` }}
              />
            </div>

            <ol aria-label="Winter milestones" className="relative h-12">
              {progressMilestones.map(({ milestone, position }) => {
                const isFraction = milestone.type === "fraction"
                const reached = percentage >= position
                const date = new Date(milestone.date).toLocaleDateString(
                  undefined,
                  {
                    month: "short",
                    day: "numeric",
                  },
                )

                return (
                  <li
                    key={milestone.id}
                    className="absolute top-0 -translate-x-1/2 hover:z-20 focus-within:z-20"
                    data-milestone-kind={milestone.type}
                    style={{ left: `${position}%` }}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectMilestone(milestone)}
                      aria-label={`${milestone.title}, ${date}${reached ? ", reached" : ""}. Focus milestone.`}
                      title={`${milestone.title} — ${date}\n${milestone.info}`}
                      className={`group relative -top-3 flex h-3 w-3 items-center justify-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-solara-accent hover:cursor-pointer ${reached ? "text-solara-accent" : "text-solara-muted"}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`shrink-0 rounded-full group-hover:scale-125 ${
                          isFraction
                            ? `h-1.5 w-1.5 ${reached ? "bg-solara-foreground" : "bg-solara-muted"}`
                            : `h-3 w-3 border-2 border-solara-accent ${reached ? "bg-solara-accent" : "bg-solara-surface"}`
                        }`}
                      />
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none invisible absolute top-5 w-max max-w-48 rounded-md border border-solara-border bg-solara-surface px-2 py-1 text-center text-xs font-bold text-solara-accent group-hover:visible group-focus-visible:visible ${position < 15 ? "left-0" : position > 85 ? "right-0" : ""}`}
                      >
                        {milestone.title}
                        <br />
                        <span className="text-solara-muted">
                          {moment(milestone.date).format("MMM. Do")}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </div>

          <div className="flex justify-between gap-4 text-xs text-solara-muted">
            <span>Dec 21, 2026</span>
            <span className="tabular-nums">
              {completedDays} / {totalDays} days
            </span>
            <span>Mar 20, 2027</span>
          </div>
        </div>
      </div>
    </section>
  )
}
