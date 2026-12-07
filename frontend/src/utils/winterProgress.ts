const DAY_IN_MS = 24 * 60 * 60 * 1000
const WINTER_START = Date.UTC(2026, 11, 21)
const WINTER_END = Date.UTC(2027, 2, 20)

export const getWinterProgress = (now: Date) => {
  // Compare local calendar time so daylight saving does not shorten the 89 days.
  const calendarTime = Date.UTC(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    now.getHours(),
    now.getMinutes(),
    now.getSeconds(),
    now.getMilliseconds(),
  )
  const totalDays = (WINTER_END - WINTER_START) / DAY_IN_MS
  const elapsedDays = Math.min(
    totalDays,
    Math.max(0, (calendarTime - WINTER_START) / DAY_IN_MS),
  )

  return {
    totalDays,
    completedDays: Math.floor(elapsedDays),
    percentage: (elapsedDays / totalDays) * 100,
  }
}
