export type CountdownRendererProps = {
  days: number
  hours: number
  minutes: number
  seconds: number
  completed?: boolean
  timelineVisible: boolean
}

export const CountdownRenderer = ({
  days,
  hours,
  minutes,
  seconds,
}: CountdownRendererProps) => {
  const numberClasses =
    "font-heading text-3xl min-[380px]:text-4xl sm:text-5xl xl:text-6xl font-bold tabular-nums text-solara-accent"

  return (
    <div id="featured-countdown" className="flex items-center gap-2 sm:gap-4">
      <div className={`flex flex-col gap-1 ${days === 0 ? "hidden" : ""} `}>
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

      <div className="flex flex-col gap-1">
        <span className={numberClasses} data-unit="hours">
          {hours}
        </span>
        <span className="text-solara-muted text-[9px] tracking-[2px] font-bold">
          HOURS
        </span>
      </div>

      <span className="text-2xl text-gray-600 pb-4">:</span>

      <div className="flex flex-col gap-1">
        <span className={numberClasses} data-unit="minutes">
          {minutes}
        </span>
        <span className="text-solara-muted text-[9px] tracking-[2px] font-bold">
          MINUTES
        </span>
      </div>

      <span className="text-2xl text-gray-600 pb-4">:</span>

      <div className="flex flex-col gap-1">
        <span className={numberClasses} data-unit="seconds">
          {seconds}
        </span>
        <span className="text-solara-muted text-[9px] tracking-[2px] font-bold">
          SECONDS
        </span>
      </div>
    </div>
  )
}
