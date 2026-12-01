import { Pin, PinOff } from "lucide-react"
import { MilestoneIcon } from "./MilestoneIcon"
import { type Milestone } from "../../bindings/changeme"
import moment from "moment"

type MilestoneCardProps = {
  milestone: Milestone
  onTogglePinned: (id: number) => void
  onUpdateFocusMilestone: Function
  focusedMilestone: boolean
}

export const MilestoneCard = ({
  milestone,
  onTogglePinned,
  onUpdateFocusMilestone,
  focusedMilestone,
}: MilestoneCardProps) => {
  const slug = (title: string) => title.replace(" ", "-").toLowerCase()
  const Icon = MilestoneIcon({ icon: milestone.icon })

  const readableDate = () => moment(milestone.date).format("LL")

  const cardClasses = () => {
    let classes = ""
    if (milestone.pinned) classes += "border-solara-accent"

    if (focusedMilestone) classes += " bg-solara-hover border-solara-accent"
    else classes += " bg-solara-surface hover:border-solara-accent/50"

    if (!milestone.pinned && !focusedMilestone)
      classes += " border-solara-border"

    return classes
  }

  return (
    <article
      className={`event-card group p-5 rounded-xl border hover:bg-solara-hover transition-all duration-200 hover:-translate-y-1 cursor-pointer ${cardClasses()}`}
      data-event-id={slug(milestone.title)}
      data-pinned={milestone.pinned}
      data-date={milestone.date}
      onClick={() => onUpdateFocusMilestone(milestone)}
    >
      <div className="flex justify-between items-start mb-5">
        <div className="w-12 h-12 rounded-full bg-[#293b2e] flex items-center justify-center text-green-400 text-2xl">
          {<Icon className="w-6 h-6 text-solara-accent shrink-0" />}
        </div>

        <div className="flex items-center gap-2">
          {milestone.pinned ? (
            <PinOff
              className="font-bold tracking-wider text-solara-accent"
              onClick={() => onTogglePinned(milestone.id)}
            />
          ) : (
            <Pin
              className="font-bold tracking-wider text-solara-accent"
              onClick={() => onTogglePinned(milestone.id)}
            />
          )}
        </div>
      </div>

      <h3 className="font-heading font-bold text-base">{milestone.title}</h3>

      <p className="text-solara-muted text-xs mt-1">{readableDate()}</p>

      <div className="flex items-baseline gap-2 mt-5">
        <span
          className="text-solara-accent font-heading text-3xl font-bold"
          data-days
        >
          {moment(milestone.date).fromNow()}
        </span>
      </div>
    </article>
  )
}
