import { useEffect, useRef, useState } from "react"
import { GetMilestones } from "../../bindings/changeme/milestonesservice"
import {
  GetSettings,
  SetPinnedMilestoneIDs,
} from "../../bindings/changeme/settingsservice"
import { type Milestone } from "../../bindings/changeme"
import { Events } from "@wailsio/runtime"

const PINNED_MILESTONES_KEY = "solara:pinned-milestones"

const readPinnedMilestoneIds = (): number[] => {
  if (typeof window === "undefined") return []

  try {
    const rawMilestones = window.localStorage.getItem(PINNED_MILESTONES_KEY)
    if (!rawMilestones) return []

    const parsedMilestones = JSON.parse(rawMilestones)
    if (!Array.isArray(parsedMilestones)) return []

    return parsedMilestones.filter((id): id is number => typeof id === "number")
  } catch {
    return []
  }
}

const initialMilestones = async () => {
  const [milestoneData, settingsResult] = await Promise.all([
    GetMilestones(),
    GetSettings().then(
      (settings) => ({ settings, error: null }),
      (error: unknown) => ({
        settings: null,
        error: error instanceof Error ? error.message : String(error),
      }),
    ),
  ])
  const pinnedIds = new Set(
    settingsResult.settings?.pinnedMilestoneIds ?? readPinnedMilestoneIds(),
  )
  return {
    milestones: (milestoneData ?? []).map((milestone) => ({
      ...milestone,
      pinned: pinnedIds.has(milestone.id),
    })),
    pinsLoaded: settingsResult.settings !== null,
    pinError: settingsResult.error,
  }
}

export const useMilestones = () => {
  const [milestones, setMilestones] = useState<Milestone[]>([])
  const [focusedMilestone, setFocusedMilestone] = useState<Milestone | null>(
    null,
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pinError, setPinError] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)
  const saveQueue = useRef<Promise<void>>(Promise.resolve())
  const [pendingFocusId, setPendingFocusId] = useState<number | null>(null)

  useEffect(() => {
    return Events.On("ui:focus-milestone", (event) => {
      const id = event.data

      if (Number.isSafeInteger(id) && id > 0) {
        setPendingFocusId(id)
      }
    })
  }, [])

  useEffect(() => {
    let active = true

    const loadMilestones = async () => {
      try {
        const result = await initialMilestones()
        if (!active) return

        const { milestones } = result
        setMilestones(milestones)
        setPinError(result.pinError)
        setFocusedMilestone(
          milestones
            .filter(
              (milestone) => new Date(milestone.date).getTime() > Date.now(),
            )
            .sort(
              (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
            )[0] ?? null,
        )
        setLoaded(result.pinsLoaded)
      } catch (error) {
        if (!active) return
        setError(error instanceof Error ? error.message : String(error))
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadMilestones()

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (loading || pendingFocusId === null) return

    const milestone = milestones.find(
      (milestone) => milestone.id === pendingFocusId,
    )

    if (milestone) setFocusedMilestone(milestone)

    setPendingFocusId(null)
  }, [milestones, loading, pendingFocusId])

  useEffect(() => {
    if (!loaded) return
    let active = true

    const pinnedIds = milestones
      .filter((milestone) => milestone.pinned)
      .map((milestone) => milestone.id)

    // Serialize writes so an older save cannot overwrite a newer pin selection.
    saveQueue.current = saveQueue.current
      .then(() => SetPinnedMilestoneIDs(pinnedIds))
      .then(() => {
        if (active) setPinError(null)
        try {
          window.localStorage.removeItem(PINNED_MILESTONES_KEY)
        } catch {
          // Settings are already saved; inaccessible legacy storage is harmless.
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setPinError(error instanceof Error ? error.message : String(error))
        }
      })

    return () => {
      active = false
    }
  }, [milestones, loaded])

  const now = new Date()

  const milestonesByDate = [...milestones].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  )

  const achievedMilestones = milestonesByDate.filter(
    (milestone) => new Date(milestone.date) <= now,
  )

  const upcomingMilestones = milestonesByDate.filter(
    (milestone) => now < new Date(milestone.date),
  )

  const orderedMilestones = [
    ...achievedMilestones,
    ...upcomingMilestones.filter((milestone) => milestone.pinned),
    ...upcomingMilestones.filter((milestone) => !milestone.pinned),
  ]

  const togglePinned = (id: number) => {
    setMilestones((current) =>
      current.map((milestone) =>
        milestone.id === id
          ? { ...milestone, pinned: !milestone.pinned }
          : milestone,
      ),
    )
  }

  return {
    milestones,
    loading,
    error,
    pinError,
    focusedMilestone,
    upcomingMilestones,
    orderedMilestones,
    focusMilestone: setFocusedMilestone,
    togglePinned,
  }
}
