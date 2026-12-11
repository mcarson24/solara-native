import { useEffect, useState } from "react"
import { Events } from "@wailsio/runtime"
import { DayPicker } from "@daypicker/react"
import { PowerOff, Settings } from "lucide-react"
import { useAppearance } from "../hooks/useThemeToggle"
import { type Milestone } from "../../bindings/changeme"
import { GetMilestones } from "../../bindings/changeme/milestonesservice"
import "../../bindings/events"
import moment from "moment"
import Countdown from "react-countdown"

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

  const getNextMilestoneDate = (day: Date) => {
    const nextMilestone = datedMilestones.find(
      ({ date }) => date.getTime() >= new Date().getTime(),
    )

    if (nextMilestone === undefined) return null

    return nextMilestone.date
  }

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
    <main className="flex flex-col h-dvh gap-3 overflow-y-auto p-5 text-solara-foreground">
      <div className="flex justify-between px-2 pb-2 text-solara-accent border-b border-solara-border">
        <button
          className="font-heading p-3 -ml-2 py-2 text-lg font-bold hover:cursor-pointer"
          onClick={() => void requestAction("ui:open-main")}
        >
          Solara
        </button>
        <div className="flex gap-4 items-center hover:*:color-solara-hover">
          <button onClick={() => void requestAction("ui:open-settings")}>
            <Settings
              className="hover:color-solara-hover hover:cursor-pointer"
              size={18}
            />
          </button>
          <button onClick={() => void requestAction("ui:quit")}>
            <PowerOff className="hover:cursor-pointer" size={18} />
          </button>
        </div>
      </div>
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
      />

      <section
        aria-labelledby="selected-milesetone-heading"
        className="flex flex-1 flex-col gap-3 border-t border-solara-border pt-3"
      >
        {selectedMilestones && loading ? (
          <p role="status" className="text-sm">
            Loading Milestones...
          </p>
        ) : milestoneError ? (
          <p role="alert" className="text-sm text-solara-accent">
            Unable to load milestones: {milestoneError}
          </p>
        ) : selectedMilestones.length === 0 ? (
          <div className="flex flex-1 flex-col">
            <p className="flex-none text-sm mb-4">
              No milestones on {moment(selectedDate).format("MMMM Do")}.
            </p>
            <p className="text-xs text-solara-muted">
              Next milestone in{" "}
              <Countdown
                date={getNextMilestoneDate(new Date()) ?? new Date()}
              />
              .
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {selectedMilestones.map(({ milestone, date }) => (
              <li
                key={milestone.id}
                className="flex flex-col gap-1 rounded-lg bg-solara surface py-1"
              >
                <div className="flex flex-row items-center justify-between">
                  <h3 className="text-sm font-semibold text-solara-accent">
                    {milestone.title}
                  </h3>
                  <p className="text-xs text-solara-muted">
                    {moment(date).format("MMM. Do h:mmA")}
                  </p>
                </div>
                <p className="text-xs leading-relaxed">{milestone.info}</p>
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

      {actionError && (
        <footer className="flex items-center shrink-0 gap-2 border-t border-solara-border pt-3">
          <p role="alert" className="text-xs text-solara-accent">
            Unable to send action: {actionError}
          </p>
        </footer>
      )}
    </main>
  )
}
