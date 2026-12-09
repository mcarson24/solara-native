import { useEffect, useState } from "react"
import { DayPicker } from "@daypicker/react"
import { useAppearance } from "../hooks/useThemeToggle"
import { type Milestone } from "../../bindings/changeme"
import { GetMilestones } from "../../bindings/changeme/milestonesservice"
import { Construction } from "lucide-react"

export const MenuBarPanel = () => {
  const { error: appearanceError } = useAppearance()
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date())

  const [milestones, setMilestones] = useState<Milestone[]>([])
  const [loading, setLoading] = useState(true)
  const [milestoneError, setMilestoneError] = useState<string | null>(null)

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

  const milestoneDates = datedMilestones.map(({ date }) => date)

  const selectedMilestones = datedMilestones.filter(
    ({ date }) => date.toDateString() === selectedDate.toDateString(),
  )

  return (
    <main className="min-h-screen bg-solara-bg p-5 text-solara-foreground">
      <h1 className="font-heading text-lg font-bold text-solara-accent">
        Solara
      </h1>
      <DayPicker
        className="solara-calendar shrink-0"
        mode="single"
        required
        selected={selectedDate}
        onSelect={setSelectedDate}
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

      {appearanceError && (
        <p role="error" className="mt-3 text-sm text-solara-accent">
          Unable to load appearance: {appearanceError}
        </p>
      )}
    </main>
  )
}
