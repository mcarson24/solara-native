import { MilestoneCard } from "./MilestoneCard"
import { type Milestone } from "../../bindings/changeme"

type MilestoneListProps = {
  milestones: Milestone[]
  onTogglePinned: (id: number) => void
  onUpdateFocusMilestone: Function
  focusedMilestoneId: number
}

export const MilestoneList = ({
  milestones,
  onTogglePinned,
  onUpdateFocusMilestone,
  focusedMilestoneId,
}: MilestoneListProps) => (
  <section className="mt-14">
    <div className="flex items-end justify-between mb-6">
      <div>
        <p className="text-solara-accent text-xs font-bold tracking-[2px] uppercase mb-2">
          LIGHT AT THE END OF WINTER
        </p>

        <h2 className="font-heading text-2xl md:text-3xl font-bold">
          Upcoming Milestones
        </h2>

        <p className="text-solara-muted text-sm mt-2">
          Every little bit of daylight counts.
        </p>
      </div>

      {/* <a
        href="#"
        className="text-solara-accent text-sm font-semibold hover:text-amber-300 transition whitespace-nowrap"
      >
        View All →
      </a> */}
    </div>
    <div
      id="events-grid"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
    >
      {[...milestones].map((milestone: Milestone) => (
        <MilestoneCard
          milestone={milestone}
          onTogglePinned={onTogglePinned}
          key={milestone.id}
          onUpdateFocusMilestone={onUpdateFocusMilestone}
          focusedMilestone={milestone.id == focusedMilestoneId}
        />
      ))}
    </div>
  </section>
)
