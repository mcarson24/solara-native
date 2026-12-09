import { useEffect, useState } from "react"
import { Events } from "@wailsio/runtime"
import { DayPicker } from "@daypicker/react"
import { useAppearance } from "../hooks/useThemeToggle"
import { type Milestone } from "../../bindings/changeme"
import { GetMilestones } from "../../bindings/changeme/milestonesservice"
import "../../bindings/events"
import moment from "moment"

export const MenuBarPanel = () => {
  const { error: appearanceError } = useAppearance()
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date())

  const [milestones, setMilestones] = useState<Milestone[]>([])
  const [loading, setLoading] = useState(true)
  const [milestoneError, setMilestoneError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    const loadMilestones = async () => {
      try {
        const data = await GetMilestones()
        if (active) setMilestones(data ?? [])
      } catch (error) {
        if (active) {
          setMilestoneError(
            error instanceof Error ? error.message : String(error),
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    void loadMilestones()

    return () => {
      active = false
    }
  }, [])

  const datedMilestones = milestones
    .map((milestone) => ({
      milestone,
      date: new Date(milestone.date),
    }))
    .filter(({ date }) => Number.isFinite(date.getTime()))
    .sort((a, b) => a.date.getTime() - b.date.getTime())

  const selectDay = (date: Date) => {
    setSelectedDate(date)

    const match = datedMilestones.find(
      ({ date: milestoneDate }) =>
        milestoneDate.toDateString() === date.toDateString(),
    )

    if (match) {
      void openMilestone(match.milestone.id)
    }
  }

  const milestoneDates = datedMilestones.map(({ date }) => date)

  const selectedMilestones = datedMilestones.filter(
    ({ date }) => date.toDateString() === selectedDate.toDateString(),
  )

  const findNextMilestone = (day: Date) => {
    const nextMilestone = datedMilestones.find(
      ({ date }) => date.getTime() >= new Date().getTime(),
    )

    if (nextMilestone === undefined) return null
    return nextMilestone.date
  }

  const nextMilestone = findNextMilestone(selectedDate)

  const requestAction = async (
    action: "ui:open-main" | "ui:open-settings" | "ui:quit",
  ) => {
    setActionError(null)

    try {
      await Events.Emit(action, {})
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error))
    }
  }

  const openMilestone = async (id: number) => {
    setActionError(null)

    try {
      await Events.Emit("ui:focus-milestone", id)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error))
    }
  }

  return (
    <main className="flex flex-col h-dvh gap-3 overflow-y-auto bg-solara-bg p-5 text-solara-foreground">
      <h1 className="font-heading text-lg font-bold text-solara-accent">
        Solara
      </h1>
      <DayPicker
        className="solara-calendar shrink-0"
        mode="single"
        required
        selected={selectedDate}
        onSelect={selectDay}
        fixedWeeks
        showOutsideDays
        navLayout="around"
        modifiers={{ milestone: milestoneDates }}
        modifiersClassNames={{ milestone: "has-milestone" }}
        footer={`Selected: ${selectedDate.toLocaleString(undefined, {
          month: "short",
          day: "numeric",
          year: "numeric",
        })}`}
      />

      <section
        aria-labelledby="selected-milesetone-heading"
        className="flex flex-col gap-3 border-t border-solara-border pt-3"
      >
        <h2 id="selected-milestone-heading" className="text-sm font-semibold">
          Milestones on{" "}
          {selectedDate.toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
          })}
        </h2>

        {selectedMilestones && loading ? (
          <p role="status" className="text-sm text-solara-muted">
            Loading Milestones...
          </p>
        ) : milestoneError ? (
          <p role="alert" className="text-sm text-solara-accent">
            Unable to load milestones: {milestoneError}
          </p>
        ) : selectedMilestones.length === 0 ? (
          <>
            <p className="text-sm text-solara-muted">
              No milestones on this day.
            </p>
            {nextMilestone && (
              <div className="text-xs text-solara-muted">
                The next milestone is on:
                <button
                  type="button"
                  className="ml-auto rounded-lg px-3 py-2 text-xs text-solara-muted hover:bg-solara-hover hover:cursor-pointer"
                  onClick={() => void selectDay(nextMilestone)}
                >
                  {moment(nextMilestone).format("MMM Do")}
                </button>
              </div>
            )}
          </>
        ) : (
          <ul className="flex flex-col gap-3">
            {selectedMilestones.map(({ milestone, date }) => (
              <li
                key={milestone.id}
                className="flex flex-col gap-1 rounded-lg bg-solara surface p-3"
              >
                <h3 className="text-sm font-semibold text-solara-accent">
                  {milestone.title}
                </h3>
                <p className="text-xs text-solara-muted">
                  {date.toLocaleDateString(undefined, {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </p>
                <p className="text-xs leading-relaxed text-solara-muted">
                  {milestone.info}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {appearanceError && (
        <p role="alert" className="mt-3 text-sm text-solara-accent">
          Unable to load appearance: {appearanceError}
        </p>
      )}

      <footer className="flex items-center shrink-0 gap-2 border-t border-solara-border pt-3">
        <button
          type="button"
          className="rounded-lg px-3 py-2 text-sm font-semibold text-solara-accent hover:bg-solara-hover hover:cursor-pointer"
          onClick={() => void requestAction("ui:open-main")}
        >
          Open Solara
        </button>
        <button
          type="button"
          className="rounded-lg px-3 py-2 text-xs text-solara-muted hover:bg-solara-hover hover:cursor-pointer"
          onClick={() => void requestAction("ui:open-settings")}
        >
          Settings
        </button>
        <button
          type="button"
          className="ml-auto rounded-lg px-3 py-2 text-xs text-solara-muted hover:solara-hover hover:cursor-pointer"
          onClick={() => void requestAction("ui:quit")}
        >
          Quit
        </button>

        {actionError && (
          <p role="alert" className="text-xs text-solara-accent">
            Unable to send action: {actionError}
          </p>
        )}
      </footer>
    </main>
  )
}
