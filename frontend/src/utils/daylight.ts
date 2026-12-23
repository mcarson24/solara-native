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
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${remainder}`
  }
  return minutes > 0 ? `${minutes}:${remainder}` : remainder
}

export const formatDaylightChange = (
  seconds: number | null,
  referenceSeconds: number | null,
): string => {
  if (seconds === null || referenceSeconds === null) return "Unavailable"

  const change = Math.round(seconds - referenceSeconds)
  const sign = change > 0 ? "+" : change < 0 ? "−" : ""
  const magnitude = Math.abs(change)
  const duration = magnitude < 60
    ? `${magnitude}s`
    : formatDaylightDuration(magnitude)
  return `${sign}${duration}`
}
