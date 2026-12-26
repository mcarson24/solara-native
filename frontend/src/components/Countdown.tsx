import pluralize from "pluralize"
import { zeroPad } from "react-countdown"

export type CountdownRendererProps = {
  days: number
  hours: number
  minutes: number
  seconds: number
  completed?: boolean
}

export const CountdownRenderer = ({
  days,
  hours,
  minutes,
  seconds,
}: CountdownRendererProps) => {
  const numberClasses =
    "font-heading text-3xl min-[380px]:text-4xl sm:text-5xl xl:text-6xl text-center font-bold tabular-nums text-solara-accent"

  return (
    <div id="featured-countdown" className="flex items-center gap-2 sm:gap-4">
      <div
        className={`flex flex-col items-center gap-1 ${days === 0 ? "hidden" : ""} `}
      >
        <span className={numberClasses} data-unit="days">
          {days}
        </span>
        <span className="text-solara-muted text-[9px] tracking-[2px] font-bold">
          DAYS
        </span>
      </div>

      <span
        className={`text-2xl text-gray-600 pb-4 ${days === 0 ? "hidden" : ""}`}
      >
        :
      </span>

      <div className="flex flex-col items-center gap-1">
        <span className={numberClasses} data-unit="hours">
          {hours}
        </span>
        <span className="text-solara-muted text-[9px] tracking-[2px] font-bold">
          {pluralize("HOURS", hours)}
        </span>
      </div>

      <span className="text-2xl text-gray-600 pb-4">:</span>

      <div className="flex flex-col items-center gap-1">
        <span className={numberClasses} data-unit="minutes">
          {zeroPad(minutes)}
        </span>
        <span className="text-solara-muted text-[9px] tracking-[2px] font-bold">
          {pluralize("MINUTES", minutes)}
        </span>
      </div>

      <span className="text-2xl text-gray-600 pb-4">:</span>

      <div className="flex flex-col items-center gap-1">
        <span className={numberClasses} data-unit="seconds">
          {zeroPad(seconds)}
        </span>
        <span className="text-solara-muted text-[9px] tracking-[2px] font-bold">
          {pluralize("SECONDS", seconds)}
        </span>
      </div>
    </div>
  )
}

export const MenuBarCountdownRenderer = ({
  days,
  hours,
  minutes,
  seconds,
  completed,
}: CountdownRendererProps) => {
  if (!completed) {
    return (
      <MenuBarCountdown
        days={days}
        hours={hours}
        minutes={minutes}
        seconds={seconds}
      />
    )
  }
}

export const MenuBarCountdown = ({
  days,
  hours,
  minutes,
  seconds,
}: CountdownRendererProps) => (
  <p className="text-xs">
    The next milestone is in{" "}
    {days >= 1 ? (
      <>
        {days} {pluralize("days", days)}
      </>
    ) : hours >= 1 ? (
      <>
        {hours} {pluralize("hours", hours)} {minutes}{" "}
        {pluralize("minutes", minutes)} {seconds}{" "}
        {pluralize("seconds", seconds)}
      </>
    ) : minutes >= 1 ? (
      <>
        {minutes} {pluralize("minutes", minutes)} {seconds}{" "}
        {pluralize("seconds", seconds)}
      </>
    ) : (
      <>
        {seconds} {pluralize("seconds", seconds)}
      </>
    )}
    .
  </p>
)
