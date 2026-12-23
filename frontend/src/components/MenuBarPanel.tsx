import { useEffect, useState } from "react"
import { DayPicker } from "@daypicker/react"
import { Events } from "@wailsio/runtime"
import { PowerOff, Settings, Sunrise, Sunset } from "lucide-react"
import moment from "moment"
import Countdown from "react-countdown"

import { type Milestone, type SunTimeData } from "../../bindings/changeme"
import { GetMilestones } from "../../bindings/changeme/milestonesservice"
import { SunTimesBetween } from "../../bindings/changeme/suntimesservice"
import { useAppearance } from "../hooks/useThemeToggle"
import {
  formatDaylightChange,
  formatDaylightDuration,
  getDaylightSeconds,
} from "../utils/daylight"

import { MenuBarCountdownRenderer } from "./Countdown"

import "../../bindings/events"

export const MenuBarPanel = () => {
  const { error: appearanceError } = useAppearance()

  const dateRangeStart = new Date(2026, 11, 1)
  const dateRangeEnd = new Date(2027, 2, 31)
  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    const today = new Date()

    if (today < dateRangeStart) return new Date(dateRangeStart)
    if (today > dateRangeEnd) return new Date(dateRangeEnd)

    return today
  })

  const [sunTimesByDate, setSunTimesByDate] = useState<
    Partial<Record<string, SunTimeData>>
  >({})
  const [sunTimesError, setSunTimesError] = useState<string | null>(null)
  const [sunTimesLoading, setSunTimesLoading] = useState<boolean>(false)

  const [milestones, setMilestones] = useState<Milestone[]>([])
  const [loading, setLoading] = useState(true)
  const [milestoneError, setMilestoneError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const selectedDateFormatted = moment(selectedDate).format("YYYY-MM-DD")
  const formattedStartDate = moment(dateRangeStart)
    .subtract(1, "day")
    .format("YYYY-MM-DD")
  const formattedEndDate = moment(dateRangeEnd).format("YYYY-MM-DD")

  const sunTimes = sunTimesByDate[selectedDateFormatted] ?? null
  const daylightSeconds = getDaylightSeconds(sunTimes ?? undefined)
  const previousDaySeconds = getDaylightSeconds(
    sunTimesByDate[moment(selectedDate).subtract(1, "day").format("YYYY-MM-DD")],
  )
  const winterStartSeconds = getDaylightSeconds(sunTimesByDate["2026-12-21"])

  useEffect(() => {
    let active = true

    setSunTimesByDate({})
    setSunTimesError(null)
    setSunTimesLoading(true)

    const fetchSunTimes = async () => {
      try {
        const data = await SunTimesBetween(formattedStartDate, formattedEndDate)
        if (active) setSunTimesByDate(data ?? {})
      } catch (error) {
        if (active) {
          setSunTimesError(
            error instanceof Error ? error.message : String(error),
          )
          console.error(error instanceof Error ? error.message : String(error))
        }
      } finally {
        if (active) setSunTimesLoading(false)
      }
    }
    void fetchSunTimes()

    return () => {
      active = false
    }
  }, [formattedStartDate, formattedEndDate])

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
        startMonth={dateRangeStart}
        endMonth={dateRangeEnd}
        hidden={[{ before: dateRangeStart }, { after: dateRangeEnd }]}
        disabled={[{ before: dateRangeStart }, { after: dateRangeEnd }]}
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
            <div className="flex flex-row items-center justify-between">
              <h3 className="text-sm mb-2 font-semibold text-solara-accent">
                No milestones
              </h3>
              <p className="text-xs text-solara-muted">
                {moment(selectedDate).format("MMM. Do")}
              </p>
            </div>
            <Countdown
              renderer={MenuBarCountdownRenderer}
              date={getNextMilestoneDate(new Date()) ?? new Date()}
            />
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
        <div>
          <div className="flex-none text-xs text-solara-muted">
            {sunTimesLoading ? (
              "Grabbing sunrise and sunset times..."
            ) : sunTimesError ? (
              "Times unavailable"
            ) : sunTimes ? (
              <div className="flex flex-col gap-3">
                <div className="flex flex-row justify-between items-center">
                  <p className="flex flex-row items-center text-xs text-solara-muted">
                    <Sunrise height={18} width={18} />
                    <span className="mx-2">
                      {new Intl.DateTimeFormat("en-us", {
                        hour: "numeric",
                        minute: "2-digit",
                        timeZone: "America/New_York",
                      }).format(new Date(sunTimes.sunrise))}
                    </span>
                    <Sunset height={18} width={18} />
                    <span className="flex flex-row ml-2 text-xs text-solara-muted">
                      {new Intl.DateTimeFormat("en-us", {
                        hour: "numeric",
                        minute: "2-digit",
                        timeZone: "America/New_York",
                      }).format(new Date(sunTimes.sunset))}
                    </span>
                  </p>
                  <div>
                    from{" "}
                    <a
                      href="https://sunrise-sunset.org/"
                      target="_blank"
                      rel="noreferrer"
                      className="underline"
                    >
                      Sunrise-Sunset.org
                    </a>
                  </div>
                </div>
                <dl
                  aria-label="Selected day daylight summary"
                  className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 tabular-nums"
                >
                  <dt>Total daylight</dt>
                  <dd className="text-solara-foreground">
                    {daylightSeconds === null
                      ? "Unavailable"
                      : formatDaylightDuration(daylightSeconds)}
                  </dd>
                  <dt>vs. winter start (Dec 21)</dt>
                  <dd className="text-solara-foreground">
                    {formatDaylightChange(daylightSeconds, winterStartSeconds)}
                  </dd>
                  <dt>vs. previous day</dt>
                  <dd className="text-solara-foreground">
                    {formatDaylightChange(daylightSeconds, previousDaySeconds)}
                  </dd>
                </dl>
              </div>
            ) : null}
          </div>
        </div>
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
