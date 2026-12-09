import { DayPicker } from "@daypicker/react"
import { useAppearance } from "../hooks/useThemeToggle"
import { useState } from "react"

export const MenuBarPanel = () => {
  const { error } = useAppearance()
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date())

  return (
    <main className="min-h-screen bg-solara-bg p-5 text-solara-foreground">
      <h1 className="font-heading text-lg font-bold text-solara-accent">
        Solara
      </h1>
      <DayPicker
        className="solara-calendar mt-3"
        mode="single"
        required
        selected={selectedDate}
        onSelect={setSelectedDate}
        fixedWeeks
        showOutsideDays
        navLayout="around"
        footer={`Selected: ${selectedDate.toLocaleString(undefined, {
          month: "short",
          day: "numeric",
          year: "numeric",
        })}`}
      />

      {error && (
        <p role="error" className="mt-3 text-sm text-solara-accent">
          Unable to load appearance: {error}
        </p>
      )}
    </main>
  )
}
