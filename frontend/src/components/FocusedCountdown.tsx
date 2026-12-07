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

    return (
      <p role="status" className="font-heading text-lg font-bold text-solara-accent">
        Milestone reached.
      </p>
    )
  }

  const date = () => moment(milestone.date)

  const readableDate = () => {
    return date().format("LLL")
  }

  const Icon = MilestoneIcon({ icon: milestone.icon })
  const image =
    milestoneImages[`../assets/milestones/${milestone.image}`] ??
    milestoneImages["../assets/milestones/default.jpg"] ??
    "/bg-desktop.jpg"

  return (
    <section
      id="featured-event"
      className="relative isolate overflow-hidden rounded-3xl border border-solara-border bg-[#20231f] min-h-[400px] shadow-2xl shadow-black/20"
    >
      <div className="absolute inset-0 -z-10">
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

        <div className="absolute inset-0 bg-linear-to-t from-[#101a14] via-[#101a14]/80 to-[#101a14]/10"></div>
        <div className="absolute inset-0 bg-linear-to-r from-[#101a14]/60 to-transparent"></div>
      </div>

      <div className="relative flex min-h-[400px] flex-col justify-end p-5 sm:p-9">
        <div className="flex items-start justify-between">
          <div>
            {/* <p className="text-solara-accent text-xs font-bold tracking-widest uppercase flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-solara-accent"></span>
              Selected Milestone
            </p> */}

            <h2
              id="featured-title"
              className="font-heading text-3xl sm:text-4xl text-white font-bold mt-4 tracking-tight"
            >
              {milestone.title}
            </h2>

            <p id="featured-date" className="text-white/70 mt-3 text-sm">
              {readableDate()}
            </p>
          </div>

          <Icon className="ml-4 w-10 h-10 text-solara-accent shrink-0 hidden sm:block" />
        </div>

        <div className="flex items-center mt-9">
          <div className="min-w-0">
            <Countdown
              renderer={renderer}
              date={date().valueOf()}
              daysInHours={false}
            />
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-white/15 mt-8 pt-5">
          <p
            id="featured-description"
            className="text-white/70 text-sm leading-relaxed max-w-lg"
          >
            {milestone.info}
          </p>

          <button
            type="button"
            aria-expanded={timelineVisible}
            aria-controls="upcoming-timeline"
            className="min-h-11 self-start rounded-lg text-solara-accent font-bold text-xs hover:cursor-pointer whitespace-nowrap hover:text-amber-300 transition focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-solara-accent"
            onClick={() => onTimelineToggle()}
          >
            {timelineVisible ? "Hide" : "Show"} Upcoming{" "}
            <span aria-hidden="true">{timelineVisible ? "↑" : "↓"}</span>
          </button>
        </div>
      </div>
    </section>
  )
}
