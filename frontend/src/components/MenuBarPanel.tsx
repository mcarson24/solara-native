import { useAppearance } from "../hooks/useThemeToggle"

export const MenuBarPanel = () => {
  const { error } = useAppearance()

  return (
    <main className="min-h-screen bg-solara-bg p-5 text-solara-foreground">
      <h1 className="font-heading text-lg font-bold text-solara-accent">
        Solara
      </h1>
      <p className="mt-2 text-sm text-solara-muted">
        The calendar will appear here. Need to implement...
      </p>
      {error && (
        <p className="mt-3 text-sm text-solara-accent">
          Unable to load appearance: {error}
        </p>
      )}
    </main>
  )
}
