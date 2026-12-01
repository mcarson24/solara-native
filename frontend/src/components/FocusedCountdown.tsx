import Countdown from "react-countdown"
import { type Milestone } from "../../bindings/changeme"
import { MilestoneIcon } from "./MilestoneIcon"
import { CountdownRenderer, type CountdownRendererProps } from "./Countdown"
import moment from "moment"

const milestoneImages = import.meta.glob<string>("../assets/milestones/*.jpg", {
  eager: true,
  query: "?url",
  import: "default",
})

type FocusedCountdownProps = {
  milestone: Milestone
  timelineVisible: boolean
  onTimelineToggle: () => void
}

export const FocusedCountdown = ({
  milestone,
  timelineVisible,
  onTimelineToggle,
}: FocusedCountdownProps) => {
  const renderer = ({
    days,
    hours,
    minutes,
    seconds,
    completed,
  }: Omit<CountdownRendererProps, "timelineVisible">) => {
    if (!completed) {
      return (
        <CountdownRenderer
          days={days}
          hours={hours}
          minutes={minutes}
          seconds={seconds}
          timelineVisible={timelineVisible}
        />
      )
    }
  }

  const date = () => moment(milestone.date)

  const readableDate = () => {
    return date().format("LLL")
  }

  const Icon = MilestoneIcon({ icon: milestone.icon })
  const image = milestoneImages[`../assets/milestones/${milestone.image}`]
    ?? milestoneImages["../assets/milestones/default.jpg"]
    ?? "/bg-desktop.jpg"

  return (
    <section
      id="featured-event"
      className="flex-1 relative overflow-hidden rounded-2xl border border-solara-border bg-[#20231f] min-h-[340px]"
    >
      <div className="absolute inset-0 md:w-[42%]">
        <img
          src={image}
          alt=""
          onError={(event) => {
            const image = event.currentTarget
            if (image.getAttribute("src") !== "/bg-desktop.jpg") {
              image.src = "/bg-desktop.jpg"
            }
          }}
          className="w-full h-full object-cover"
        />

        <div className="absolute inset-0 bg-linear-to-r from-transparent via-[#20231f]/50 to-[#20231f]"></div>

        <div className="absolute inset-0 bg-linear-to-t from-[#20231f]/30 to-transparent"></div>
      </div>

      <div className="relative z-10 md:ml-[38%] p-4 sm:p-6 md:p-9">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-solara-accent text-xs font-bold tracking-widest uppercase flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-solara-accent"></span>
              Next Milestone
            </p>

            <h2
              id="featured-title"
              className="font-heading text-3xl md:text-4xl font-bold mt-3"
            >
              {milestone.title}
            </h2>

            <p id="featured-date" className="text-solara-muted mt-1">
              {readableDate()}
            </p>
          </div>

          {/* <Sunset className="w-12 h-12 text-solara-accent shrink-0 hidden sm:block" /> */}
          {
            <Icon className="w-12 h-12 text-solara-accent shrink-0 hidden sm:block" />
          }
        </div>

        <div
          id="featured-countdown"
          className="flex items-center gap-2 md:gap-5 mt-10"
        >
          <div className="min-w-0 flex flex-col gap-1 font-heading text-4xl md:text-6xl font-bold tabular-nums sm:tracking-widest">
            <Countdown
              renderer={renderer}
              date={date().valueOf()}
              daysInHours={true}
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-solara-border mt-8 pt-5">
          <p
            id="featured-description"
            className="text-solara-muted text-xs leading-relaxed max-w-lg"
          >
            {milestone.info}
          </p>

          <button
            type="button"
            aria-expanded={timelineVisible}
            aria-controls="upcoming-timeline"
            className="min-h-11 self-start text-solara-accent font-bold text-xs hover:cursor-pointer whitespace-nowrap hover:text-amber-300 transition sm:shrink-0 sm:self-auto"
            onClick={() => onTimelineToggle()}
          >
            {timelineVisible ? "Hide" : "Show"} Upcoming{" "}
            <span aria-hidden="true" className="min-[1100px]:hidden">
              {timelineVisible ? "↑" : "↓"}
            </span>
            <span aria-hidden="true" className="hidden min-[1100px]:inline">
              →
            </span>
          </button>
        </div>
      </div>
    </section>
  )
}
