import { useEffect, useState } from "react"
import { Events } from "@wailsio/runtime"

import { SettingsService } from "../../bindings/changeme"

import "../../bindings/events"

type Appearance = "light" | "dark" | "system"
type ResolvedTheme = "light" | "dark"

const resolve = (appearance: Appearance): ResolvedTheme => {
  if (appearance !== "system") return appearance

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light"
}

const apply = (appearance: Appearance) => {
  const theme = resolve(appearance)

  document.documentElement.classList.toggle("dark", theme === "dark")
  document.documentElement.style.colorScheme = theme
}

export const useAppearance = () => {
  const [appearance, setAppearanceState] = useState<Appearance>("system")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Effects and save function need to go here
  useEffect(() => {
    let active = true
    let receivedUpdate = false

    const receiveAppearance = (value: string) => {
      if (value === "system" || value === "light" || value === "dark") {
        setAppearanceState(value)
        setError(null)
      } else {
        setError(`Invalid appearance value: ${value}`)
      }
    }

    const unsubscribe = Events.On("settings:changed", (event) => {
      if (!active) return

      receivedUpdate = true
      receiveAppearance(event.data.appearance)
      setLoading(false)
    })

    const loadSettings = async () => {
      try {
        const settings = await SettingsService.GetSettings()
        if (!active || receivedUpdate) return
        receiveAppearance(settings.appearance)
      } catch (error) {
        if (!active || receivedUpdate) return
        setError(error instanceof Error ? error.message : String(error))
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadSettings()

    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (loading) return

    apply(appearance)

    if (appearance !== "system") return

    const media = window.matchMedia("(prefers-color-scheme: dark)")
    const handleSystemChange = () => apply(appearance)

    media.addEventListener("change", handleSystemChange)

    return () => {
      media.removeEventListener("change", handleSystemChange)
    }
  }, [appearance, loading])

  const setAppearance = async (nextAppearance: Appearance) => {
    setSaving(true)
    setError(null)

    try {
      await SettingsService.SetAppearance(nextAppearance)
    } catch (error) {
      setError(error instanceof Error ? error.message : String(error))
    } finally {
      setSaving(false)
    }
  }
  return { appearance, loading, saving, error, setAppearance }
}
