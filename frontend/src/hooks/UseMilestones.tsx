import { useEffect, useState } from "react"
import { GetMilestones } from "../../bindings/changeme/milestonesservice"
import { GetSettings } from "../../bindings/changeme/settingsservice"
import { type Milestone } from "../../bindings/changeme"
import { Events } from "@wailsio/runtime"

const initialMilestones = async () => {
  const [milestoneData] = await Promise.all([
    GetMilestones(),
    GetSettings().then(
      (settings) => ({ settings, error: null }),
      (error: unknown) => ({
        settings: null,
        error: error instanceof Error ? error.message : String(error),
      }),
    ),
  ])

  return {
    milestones: (milestoneData ?? []).map((milestone) => ({
      ...milestone,
    })),
  }
}

export const useMilestones = () => {
  const [milestones, setMilestones] = useState<Milestone[]>([])
  const [focusedMilestone, setFocusedMilestone] = useState<Milestone | null>(
    null,
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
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
        setFocusedMilestone(
          milestones
            .filter(
              (milestone) => new Date(milestone.date).getTime() > Date.now(),
            )
            .sort(
              (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
            )[0] ?? null,
        )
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

  const orderedMilestones = [...achievedMilestones, ...upcomingMilestones]

  return {
    milestones,
    loading,
    error,
    focusedMilestone,
    upcomingMilestones,
    orderedMilestones,
    focusMilestone: setFocusedMilestone,
  }
}
