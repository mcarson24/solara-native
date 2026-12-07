import { useEffect, useState } from "react"
import { GetMilestones } from "../../bindings/changeme/milestonesservice"
import { type Milestone } from "../../bindings/changeme"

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

const initialMilestones = async (): Promise<Milestone[]> => {
  const pinnedIds = new Set(readPinnedMilestoneIds())
  const milestoneData = await GetMilestones()
  return (milestoneData ?? []).map((milestone) => ({
    ...milestone,
    pinned: pinnedIds.has(milestone.id),
  }))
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

  useEffect(() => {
    let active = true

    const loadMilestones = async () => {
      try {
        const milestones = await initialMilestones()
        if (!active) return

        setMilestones(milestones)
        setFocusedMilestone(
          milestones
            .filter(
              (milestone) => new Date(milestone.date).getTime() > Date.now(),
            )
            .sort(
              (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
            )[0] ?? null,
        )
        setLoaded(true)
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
    if (!loaded || typeof window === "undefined") return

    const pinnedIds = milestones
      .filter((milestone) => milestone.pinned)
      .map((milestone) => milestone.id)

    try {
      window.localStorage.setItem(
        PINNED_MILESTONES_KEY,
        JSON.stringify(pinnedIds),
      )
      setPinError(null)
    } catch (error) {
      setPinError(error instanceof Error ? error.message : String(error))
    }
  }, [milestones, loaded])

  const now = new Date()

  const milestonesByDate = milestones.sort(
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
