import { useEffect, useRef, useState } from "react"
import { DayPicker } from "@daypicker/react"
import { Events } from "@wailsio/runtime"
import { ChevronDown, PowerOff, Settings, Sunrise, Sunset } from "lucide-react"
import moment from "moment"

import { type Milestone, type SunTimeData } from "../../bindings/changeme"
import { GetMilestones } from "../../bindings/changeme/milestonesservice"
import { SunTimesBetween } from "../../bindings/changeme/suntimesservice"
import { useAppearance } from "../hooks/useThemeToggle"
import {
  formatDaylightChange,
  formatDaylightDuration,
  getDaylightSeconds,
} from "../utils/daylight"

import "../../bindings/events"

export const MenuBarPanel = () => {
  const { error: appearanceError } = useAppearance()
  const contentRef = useRef<HTMLDivElement>(null)
  const footerRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const content = contentRef.current
    const footer = footerRef.current
    if (!content || !footer) return

    let lastHeight = 0
    const resize = () => {
      // Measure intrinsic content, never the viewport that native resizing changes.
      const height = Math.ceil(
        content.getBoundingClientRect().height +
          footer.getBoundingClientRect().height,
      )
      if (height <= 0 || height === lastHeight) return
      lastHeight = height
      void Events.Emit("ui:resize-panel", height).catch((error) => {
        console.error("Unable to resize menu-bar panel:", error)
      })
    }

    const observer = new ResizeObserver(resize)
    observer.observe(content)
    observer.observe(footer)
    resize()
    return () => observer.disconnect()
  }, [])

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
  const [daylightExpanded, setDaylightExpanded] = useState(false)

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
    sunTimesByDate[
      moment(selectedDate).subtract(1, "day").format("YYYY-MM-DD")
    ],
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
    setDaylightExpanded(false)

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
    <main className="flex h-dvh flex-col overflow-hidden text-solara-foreground">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div ref={contentRef} className="flex flex-col gap-2 px-4 pt-4">
          <div className="flex shrink-0 justify-between px-2 pb-2 text-solara-accent border-b border-solara-border">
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
            aria-labelledby="selected-date-heading"
            className="flex shrink-0 flex-col gap-2 border-t border-solara-border pt-2"
          >
            <h2
              id="selected-date-heading"
              className="font-heading text-sm font-bold text-solara-accent"
            >
              <button
                type="button"
                aria-expanded={daylightExpanded}
                aria-controls={sunTimes ? "selected-day-daylight" : undefined}
                disabled={!sunTimes}
                onClick={() => setDaylightExpanded((expanded) => !expanded)}
                className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solara-accent disabled:cursor-default"
              >
                <time dateTime={selectedDateFormatted}>
                  {moment(selectedDate).format("dddd, MMMM D")}
                </time>
                {sunTimes && (
                  <ChevronDown
                    aria-hidden="true"
                    size={16}
                    className={daylightExpanded ? "rotate-180" : ""}
                  />
                )}
              </button>
            </h2>
            {loading ? (
              <p role="status" className="text-xs text-solara-muted">
                Loading milestones...
              </p>
            ) : milestoneError ? (
              <p role="alert" className="text-xs text-solara-accent">
                Unable to load milestones: {milestoneError}
              </p>
            ) : selectedMilestones.length > 0 ? (
              <ul className="flex flex-col gap-2 border-b border-solara-border pb-2">
                {selectedMilestones.map(({ milestone, date }) => (
                  <li key={milestone.id} className="flex flex-col gap-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-heading text-sm font-bold text-solara-accent">
                        {milestone.title}
                      </h3>
                      <span className="shrink-0 text-xs text-solara-muted">
                        {moment(date).format("h:mmA")}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed">{milestone.info}</p>
                  </li>
                ))}
              </ul>
            ) : null}
            {!sunTimesLoading && !sunTimesError && sunTimes && (
              <div
                id="selected-day-daylight"
                hidden={!daylightExpanded}
                className="text-xs text-solara-muted"
              >
                <dl
                  aria-label="Selected day daylight summary"
                  className="flex flex-wrap gap-x-3 gap-y-1 tabular-nums"
                >
                  <div className="flex w-full items-baseline gap-1 text-solara-foreground">
                    <dt>of daylight</dt>
                    <dd className="order-first font-semibold">
                      {daylightSeconds === null
                        ? "Unavailable"
                        : formatDaylightDuration(daylightSeconds)}
                    </dd>
                  </div>
                  {selectedDateFormatted > "2026-12-21" && (
                    <div className="flex gap-1">
                      <dt>vs. winter start</dt>
                      <dd className="order-first text-solara-foreground">
                        {formatDaylightChange(
                          daylightSeconds,
                          winterStartSeconds,
                        )}
                      </dd>
                    </div>
                  )}
                  <div className="flex gap-1">
                    <dt>vs. previous day</dt>
                    <dd className="order-first text-solara-foreground">
                      {formatDaylightChange(
                        daylightSeconds,
                        previousDaySeconds,
                      )}
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </section>

          {appearanceError && (
            <p role="alert" className="text-sm text-solara-accent">
              Unable to load appearance: {appearanceError}
            </p>
          )}

          {actionError && (
            <p role="alert" className="text-xs text-solara-accent">
              Unable to send action: {actionError}
            </p>
          )}
        </div>
      </div>
      <footer
        ref={footerRef}
        aria-label="Sun times"
        className="flex shrink-0 flex-col gap-2 px-4 pt-2 pb-4 text-xs text-solara-muted"
      >
        {sunTimesLoading ? (
          <p role="status">Grabbing sunrise and sunset times...</p>
        ) : sunTimesError || !sunTimes ? (
          <p>Times unavailable</p>
        ) : (
          <div className="flex flex-row justify-between">
            <p className="flex items-center gap-2">
              <Sunrise aria-label="Sunrise" height={18} width={18} />
              <span>
                {new Intl.DateTimeFormat("en-us", {
                  hour: "numeric",
                  minute: "2-digit",
                  timeZone: "America/New_York",
                }).format(new Date(sunTimes.sunrise))}
              </span>
              <Sunset aria-label="Sunset" height={18} width={18} />
              <span>
                {new Intl.DateTimeFormat("en-us", {
                  hour: "numeric",
                  minute: "2-digit",
                  timeZone: "America/New_York",
                }).format(new Date(sunTimes.sunset))}
              </span>
            </p>
            <p className="text-xs">
              from{" "}
              <a
                href="https://sunrise-sunset.org/"
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                Sunrise-Sunset.org
              </a>
            </p>
          </div>
        )}
      </footer>
    </main>
  )
}
