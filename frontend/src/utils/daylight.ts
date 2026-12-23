type SunTimes = {
  sunrise: string
  sunset: string
}

export const getDaylightSeconds = (
  times: SunTimes | undefined,
): number | null => {
  if (!times) return null

  const duration = (Date.parse(times.sunset) - Date.parse(times.sunrise)) / 1000
  return Number.isFinite(duration) && duration >= 0 && duration <= 86400
    ? duration
    : null
}

export const formatDaylightDuration = (seconds: number): string => {
  const total = Math.round(Math.abs(seconds))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const remainder = String(total % 60).padStart(2, "0")

  if (total < 60) return `${total}s`

  return [
    hours > 0 ? `${hours}:` : null,
    hours > 0 || minutes > 0 ? `${String(minutes).padStart(2, "0")}:` : null,
    `${remainder}`,
  ]
    .filter(Boolean)
    .join("")
}

export const formatDaylightChange = (
  seconds: number | null,
  referenceSeconds: number | null,
): string => {
  if (seconds === null || referenceSeconds === null) return "Unavailable"

  const change = Math.round(seconds - referenceSeconds)
  const sign = change > 0 ? "+" : change < 0 ? "−" : ""
  return `${sign}${formatDaylightDuration(change)}`
}
