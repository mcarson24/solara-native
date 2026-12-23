const assert = require("node:assert/strict")
const path = require("node:path")
const { test } = require("node:test")
const React = require("react")
const { renderToStaticMarkup } = require("react-dom/server")
const { loadSource, createHookRuntime, flush } = require("./test-helpers.cjs")

const { getDaylightSeconds, formatDaylightDuration, formatDaylightChange } =
  loadSource(path.resolve(__dirname, "../src/utils/daylight.ts"))

function sunTimes(date, seconds) {
  const sunrise = `${date}T12:00:00Z`
  return {
    sunrise,
    sunset: new Date(Date.parse(sunrise) + seconds * 1000).toISOString(),
  }
}

test("daylight duration uses elapsed time, including timezone offsets", () => {
  assert.equal(getDaylightSeconds(sunTimes("2026-12-21", 32400)), 32400)
  assert.equal(getDaylightSeconds({
    sunrise: "2027-03-14T07:00:00-04:00",
    sunset: "2027-03-14T19:00:00-04:00",
  }), 43200)
  assert.equal(getDaylightSeconds({
    sunrise: "2026-12-21T07:00:00-05:00",
    sunset: "2026-12-21T21:00:00Z",
  }), 32400)
})

test("missing or invalid daylight data is unavailable rather than zero", () => {
  for (const times of [
    undefined,
    { sunrise: "invalid", sunset: "invalid" },
    { sunrise: "2026-12-21T20:00:00Z", sunset: "2026-12-21T12:00:00Z" },
    { sunrise: "2026-12-21T12:00:00Z", sunset: "2026-12-23T12:00:00Z" },
  ]) {
    assert.equal(getDaylightSeconds(times), null)
  }
  assert.equal(formatDaylightChange(32400, null), "Unavailable")
  assert.equal(formatDaylightChange(null, 32400), "Unavailable")
})

test("durations and signed changes retain seconds and round before formatting", () => {
  assert.equal(formatDaylightDuration(32484), "9h 1m 24s")
  assert.equal(formatDaylightDuration(59.6), "1m 0s")
  assert.equal(formatDaylightChange(32484, 32400), "+1m 24s")
  assert.equal(formatDaylightChange(32400, 32448), "−48s")
  assert.equal(formatDaylightChange(32400, 32400), "0s")
  assert.equal(formatDaylightChange(32400, 32400.4), "0s")
  assert.equal(formatDaylightChange(39601, 32400), "+2h 0m 1s")
})

function elements(node) {
  if (!node || typeof node !== "object") return []
  return [node, ...React.Children.toArray(node.props?.children).flatMap(elements)]
}

function createPanel(data, error) {
  const runtime = createHookRuntime()
  const requests = []
  const DayPicker = () => null
  const { MenuBarPanel } = loadSource(
    path.resolve(__dirname, "../src/components/MenuBarPanel.tsx"),
    {
      react: runtime.react,
      "@daypicker/react": { DayPicker },
      "@wailsio/runtime": { Events: { Emit: async () => {} } },
      "../../bindings/events": {},
      "../../bindings/changeme/milestonesservice": { GetMilestones: async () => [] },
      "../../bindings/changeme/suntimesservice": {
        SunTimesBetween: async (...args) => {
          requests.push(args)
          if (error) throw error
          return data
        },
      },
      "../hooks/useThemeToggle": { useAppearance: () => ({ error: null }) },
      "./Countdown": { MenuBarCountdownRenderer: () => null },
      "react-countdown": { default: () => null, __esModule: true },
    },
  )
  const render = () => runtime.render(() => MenuBarPanel())
  return {
    render,
    mount: () => runtime.mount(),
    requests,
    select(date) {
      elements(render()).find((node) => node.type === DayPicker).props.onSelect(date)
      const summary = elements(render()).find((node) => node.type === "dl")
      return summary ? renderToStaticMarkup(summary) : ""
    },
  }
}

test("panel updates both comparisons on selection without additional requests", async () => {
  const panel = createPanel({
    "2026-11-30": sunTimes("2026-11-30", 33000),
    "2026-12-01": sunTimes("2026-12-01", 32952),
    "2026-12-20": sunTimes("2026-12-20", 32402),
    "2026-12-21": sunTimes("2026-12-21", 32400),
    "2026-12-22": sunTimes("2026-12-22", 32404),
    "2027-03-13": {
      sunrise: "2027-03-13T06:15:00-05:00",
      sunset: "2027-03-13T18:00:00-05:00",
    },
    "2027-03-14": {
      sunrise: "2027-03-14T07:14:00-04:00",
      sunset: "2027-03-14T19:01:00-04:00",
    },
  })
  panel.render()
  const cleanup = panel.mount()
  await flush()
  const firstDay = panel.select(new Date(2026, 11, 1))
  assert.match(firstDay, /9h 9m 12s/)
  assert.match(firstDay, /\+9m 12s/)
  assert.match(firstDay, /−48s/)
  const solstice = panel.select(new Date(2026, 11, 21))
  assert.match(solstice, />0s</)
  assert.match(solstice, /−2s/)
  const nextDay = panel.select(new Date(2026, 11, 22))
  assert.equal((nextDay.match(/\+4s/g) ?? []).length, 2)
  const dstDay = panel.select(new Date(2027, 2, 14))
  assert.match(dstDay, /11h 47m 0s/)
  assert.match(dstDay, /\+2m 0s/)
  assert.deepEqual(panel.requests, [["2026-11-30", "2027-03-31"]])
  cleanup()
})

test("missing comparison data does not hide the selected day's daylight", async () => {
  const panel = createPanel({
    "2026-12-22": sunTimes("2026-12-22", 32404),
  })
  panel.render()
  const cleanup = panel.mount()
  await flush()
  const summary = panel.select(new Date(2026, 11, 22))
  assert.match(summary, /9h 0m 4s/)
  assert.equal((summary.match(/Unavailable/g) ?? []).length, 2)
  assert.equal(panel.select(new Date(2026, 11, 23)), "")
  cleanup()
})
