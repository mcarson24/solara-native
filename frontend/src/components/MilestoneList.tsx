import { useEffect, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, Sun } from "lucide-react"
import { MilestoneCard } from "./MilestoneCard"
import { type Milestone } from "../../bindings/changeme"

type MilestoneListProps = {
  milestones: Milestone[]
  onTogglePinned: (id: number) => void
  onUpdateFocusMilestone: (milestone: Milestone) => void
  focusedMilestoneId: number
}

const PAGE_SIZE = 4

export const MilestoneList = ({
  milestones,
  onTogglePinned,
  onUpdateFocusMilestone,
  focusedMilestoneId,
}: MilestoneListProps) => {
  const [page, setPage] = useState(0)

  const pageCount = Math.max(1, Math.ceil(milestones.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount - 1)

  const scrollBarRef = useRef<HTMLDivElement>(null)
  const nextMilestoneRef = useRef<HTMLLIElement>(null)

  const nextMilestone = milestones.find(
    (milestone) => new Date(milestone.date).getTime() > Date.now(),
  )

  const completedMilestones = milestones.filter(
    (milestone) => new Date(milestone.date).getTime() <= Date.now(),
  )

  useEffect(() => {
    const container = scrollBarRef.current
    const target = nextMilestoneRef.current

    // On small layouts, we will use pagination, not scrolling; handle this:
    if (
      !container ||
      !target ||
      !window.matchMedia("(min-width: 1000px)").matches
    )
      return

    container.scrollTop +=
      target.getBoundingClientRect().top - container.getBoundingClientRect().top
  }, [nextMilestone?.id])

  return (
    <aside
      aria-labelledby="milestones-heading"
      className="flex min-h-0 flex-col border-t border-solara-border bg-solara-bg pt-6 min-[1000px]:col-start-1 min-[1000px]:row-start-1 min-[1000px]:border-t-0 min-[1000px]:border-r min-[1000px]:pt-11.5"
    >
      <header className="hidden items-center gap-2.75 px-5 pt-3 pb-6.5 min-[1000px]:flex">
        <span className="inline-flex size-8.75 items-center justify-center text-solara-accent">
          <Sun size={28} strokeWidth={1.5} />
        </span>
        <h2 className="text-2xl font-[650] tracking-[-0.6px]">
          Solara<span className="text-solara-accent">.</span>
        </h2>
      </header>
      <div className="flex items-center justify-between gap-2 px-4.75 pb-2.5">
        <h2
          id="milestones-heading"
          className="text-[11px] font-semibold tracking-[0.08em] text-solara-muted uppercase"
        >
          Milestones{" "}
          <span className="ml-1.25 text-[10px] tabular-nums">
            {completedMilestones.length}/{milestones.length}{" "}
            <span className="lowercase">complete</span>
          </span>
        </h2>
        {/* <select
          className="max-w-22.5 rounded p-0.75 text-[11px] text-solara-muted"
          aria-label="Sort milestones"
          value={orderBy}
          onChange={(event) => {
            setOrderBy(event.target.value as "date")
            setPage(0)
          }}
        >
          <option
            className="bg-solara-surface text-solara-foreground"
            value="date"
          >
            Date
          </option>
        </select> */}
      </div>

      <div
        className="min-h-0 px-2.5 pt-0.5 pb-3 min-[1000px]:flex-1 min-[1000px]:overflow-y-auto min-[1000px]:overscroll-contain [scrollbar-width:thin] [scrollbar-color:var(--color-solara-border)_transparent]"
        ref={scrollBarRef}
      >
        <ul id="events-grid">
          {milestones.map((milestone, index) => (
            <li
              ref={milestone.id === nextMilestone?.id ? nextMilestoneRef : null}
              key={milestone.id}
              className={`relative pb-1 [&>article]:mb-0 before:pointer-events-none before:absolute before:left-[27px] before:z-10 before:w-px before:-translate-x-1/2 before:content-[''] ${
                new Date(milestone.date).getTime() <= Date.now()
                  ? "before:bg-solara-accent"
                  : "before:bg-solara-border"
              } ${
                index === 0
                  ? "before:top-[38px]"
                  : index === currentPage * PAGE_SIZE
                    ? "before:top-[38px] min-[1000px]:before:top-0"
                    : "before:top-0"
              } ${
                index === milestones.length - 1
                  ? "before:bottom-[calc(100%-38px)]"
                  : index === (currentPage + 1) * PAGE_SIZE - 1
                    ? "before:bottom-[calc(100%-38px)] min-[1000px]:before:bottom-0"
                    : "before:bottom-0"
              } ${
                Math.floor(index / PAGE_SIZE) === currentPage
                  ? ""
                  : "hidden min-[1000px]:block"
              }`}
            >
              <MilestoneCard
                milestone={milestone}
                onTogglePinned={onTogglePinned}
                onUpdateFocusMilestone={onUpdateFocusMilestone}
                focusedMilestone={milestone.id === focusedMilestoneId}
              />
            </li>
          ))}
        </ul>
      </div>

      <nav
        aria-label="Milestone pages"
        className="flex items-center justify-between gap-4 border-t border-solara-border px-5 py-4 sm:px-9 min-[1000px]:hidden"
      >
        <button
          type="button"
          aria-label="Previous milestone page"
          aria-controls="events-grid"
          disabled={currentPage === 0}
          onClick={() => setPage(Math.max(0, currentPage - 1))}
          className="flex min-h-11 items-center gap-1 rounded-lg px-3 text-xs font-semibold text-solara-accent hover:bg-solara-hover disabled:opacity-30 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-solara-accent"
        >
          <ChevronLeft className="h-4 w-4" /> Previous
        </button>
        <span
          role="status"
          aria-live="polite"
          className="text-xs text-solara-muted"
        >
          Page {currentPage + 1} of {pageCount}
        </span>
        <button
          type="button"
          aria-label="Next milestone page"
          aria-controls="events-grid"
          disabled={currentPage === pageCount - 1}
          onClick={() => setPage(Math.min(pageCount - 1, currentPage + 1))}
          className="flex min-h-11 items-center gap-1 rounded-lg px-3 text-xs font-semibold text-solara-accent hover:bg-solara-hover disabled:opacity-30 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-solara-accent"
        >
          Next <ChevronRight className="h-4 w-4" />
        </button>
      </nav>
    </aside>
  )
}
