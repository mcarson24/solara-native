import { ChevronRight, Pin, PinOff } from "lucide-react"
import { MilestoneIcon } from "./MilestoneIcon"
import { type Milestone } from "../../bindings/changeme"
import moment from "moment"

type MilestoneCardProps = {
  milestone: Milestone
  onUpdateFocusMilestone: (milestone: Milestone) => void
  focusedMilestone: boolean
}

export const MilestoneCard = ({
  milestone,
  onUpdateFocusMilestone,
  focusedMilestone,
}: MilestoneCardProps) => {
  const Icon = MilestoneIcon({ icon: milestone.icon })

  const achieved = new Date(milestone.date).getTime() <= Date.now()

  return (
    <article
      className="event-card group/row relative mb-1"
      data-event-id={milestone.title.replace(/ /g, "-").toLowerCase()}
      data-pinned={milestone.pinned}
      data-date={milestone.date}
    >
      <button
        type="button"
        aria-pressed={focusedMilestone}
        aria-label={`Focus on ${milestone.title}`}
        onClick={() => onUpdateFocusMilestone(milestone)}
        className={`group flex min-h-19 w-full cursor-pointer items-center gap-1.5 rounded-[7px] border ${focusedMilestone && achieved ? "border-solara-accent" : "border-transparent aria-pressed:border-solara-border"} py-3 pl-2.5 text-left transition-colors duration-120 hover:bg-solara-hover aria-pressed:bg-solara-surface aria-pressed:shadow-[0_1px_3px_#00000005] focus-visible:outline-2 focus-visible:outline-solara-accent ${focusedMilestone ? "pr-16" : "pr-9"}`}
      >
        <span
          className={`relative z-20 grid h-9 w-8 shrink-0 place-items-center rounded-md ${achieved ? "text-solara-surface bg-solara-accent" : "bg-solara-hover text-solara-muted group-hover:bg-solara-bg"} ${achieved ? "border border-solara-accent" : ""}`}
          aria-hidden="true"
        >
          <Icon className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span
            className={`mb-1.25 block text-xs font-semibold wrap-anywhere ${achieved ? "text-solara-muted" : ""}`}
          >
            {milestone.title}
          </span>
          <span className="block text-[11px] font-medium text-solara-accent">
            {moment(milestone.date).format("MMM D, YYYY")}
          </span>
        </span>
        <ChevronRight
          className="absolute top-1/2 right-2.5 -translate-y-1/2 text-solara-muted opacity-0 group-aria-pressed:opacity-100"
          size={12}
          aria-hidden="true"
        />
      </button>
    </article>
  )
}
