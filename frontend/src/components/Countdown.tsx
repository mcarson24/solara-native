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
  timelineVisible,
}: CountdownRendererProps) => {
  const numberClasses = `font-heading text-4xl ${timelineVisible ? "md:text-5xl" : "md:text-6xl"} font-bold tabular-nums`

  return (
    <div
      id="featured-countdown"
      className="flex items-center gap-1 sm:gap-2 lg:gap-3 2xl:gap-5 mt-10"
    >
      <div className="flex flex-col gap-1">
        <span className={numberClasses} data-unit="days">
          {days}
        </span>
        <span className="text-solara-muted text-[9px] tracking-[2px] font-bold">
          DAYS
        </span>
      </div>

      <span className="text-2xl text-gray-600 pb-4">:</span>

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
        <span
          className={`font-heading text-4xl ${timelineVisible ? "md:text-5xl" : "md:text-6xl"} font-bold tabular-nums`}
          data-unit="minutes"
        >
          {minutes}
        </span>
        <span className="text-solara-muted text-[9px] tracking-[2px] font-bold">
          MINUTES
        </span>
      </div>

      <span className="text-2xl text-gray-600 pb-4">:</span>

      <div className="flex flex-col gap-1">
        <span
          className={`font-heading text-4xl ${timelineVisible ? "md:text-5xl" : "md:text-6xl"} font-bold tabular-nums`}
          data-unit="seconds"
        >
          {seconds}
        </span>
        <span className="text-solara-muted text-[9px] tracking-[2px] font-bold">
          SECONDS
        </span>
      </div>
    </div>
  )
}
