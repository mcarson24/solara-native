import { useAppearance } from "../hooks/useThemeToggle"

export const Settings = () => {
  const { appearance, loading, saving, error, setAppearance } = useAppearance()

  return (
    <main className="min-h-screen bg-solara-bg p-8 text-solara-foreground">
      <h1 className="mb-6 font-heading text-2xl font-bold">Settings</h1>
      <div className="flex items-center justify-between gap-6">
        <label htmlFor="appearance" className="text-sm font-medium">
          Appearance
        </label>

        <select
          id="appearance"
          value={appearance}
          disabled={loading || saving}
          onChange={(e) => {
            const next = e.target.value
            if (next === "system" || next === "light" || next === "dark") {
              void setAppearance(next)
            }
          }}
          className="rounded-lg border border-solara-border bg-solara-surface px-3 py-2 text-solara-foreground"
        >
          <option value="system">System</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </div>
      <p role="status" className="mt-3 text-sm text-solara-muted">
        {loading
          ? "Loading appearance..."
          : saving
            ? "Saving appearance..."
            : `Application follows Your Mac's appearance settings.`}
      </p>
      {error && (
        <p role="alert" className="mt-4 text-sm text-solara-accent">
          Unable to load or save appearance. {error}
        </p>
      )}
    </main>
  )
}
