const assert = require("node:assert/strict")
const path = require("node:path")
const { test } = require("node:test")
const React = require("react")
const { loadSource, createHookRuntime } = require("./test-helpers.cjs")

const { getWinterProgress } = loadSource(
  path.resolve(__dirname, "../src/utils/winterProgress.ts"),
)

function elements(node) {
  if (!node || typeof node !== "object") return []
  return [node, ...React.Children.toArray(node.props?.children).flatMap(elements)]
}

test("winter progress clamps outside the season and counts local calendar days", () => {
  assert.deepEqual(getWinterProgress(new Date(2026, 11, 1)), {
    totalDays: 89, completedDays: 0, percentage: 0,
  })
  assert.equal(getWinterProgress(new Date(2026, 11, 22)).completedDays, 1)
  assert.equal(getWinterProgress(new Date(2027, 2, 20)).percentage, 100)
  assert.equal(getWinterProgress(new Date(2027, 3, 1)).percentage, 100)
})

test("winter markers preserve kinds, include equinox, and select a milestone", () => {
  const runtime = createHookRuntime()
  const { WinterProgress } = loadSource(
    path.resolve(__dirname, "../src/components/WinterProgress.tsx"),
    { react: runtime.react },
  )
  const data = [
    { id: 1, type: "event", title: "Solstice", date: "2026-12-21T15:51:00" },
    { id: 2, type: "fraction", title: "Halfway", date: "2027-02-03T12:00:00" },
    { id: 3, type: "event", title: "Equinox", date: "2027-03-20T15:25:00" },
    { id: 4, type: "event", title: "Outside winter", date: "2026-09-22T20:05:00" },
    { id: 5, type: "event", title: "Invalid", date: "not a date" },
  ]
  let selected
  const tree = runtime.render(() => elements(WinterProgress({
    milestones: data,
    onSelectMilestone: (milestone) => { selected = milestone },
  })))
  const markers = tree.filter((node) => node.type === "li")
  assert.deepEqual(markers.map((node) => node.props["data-milestone-kind"]), [
    "event", "fraction", "event",
  ])
  assert.equal(markers.at(-1).props.style.left, "100%")
  const button = tree.find((node) => node.type === "button" &&
    node.props["aria-label"].startsWith("Halfway,"))
  button.props.onClick()
  assert.equal(selected, data[1])
})

test("winter progress schedules and cleans up its midnight refresh", () => {
  const runtime = createHookRuntime()
  let callback
  let delay
  let cleared
  const { WinterProgress } = loadSource(
    path.resolve(__dirname, "../src/components/WinterProgress.tsx"),
    { react: runtime.react },
    {
      window: {
        setTimeout(fn, ms) { callback = fn; delay = ms; return 42 },
        clearTimeout(id) { cleared = id },
      },
    },
  )
  runtime.render(() => WinterProgress({ milestones: [], onSelectMilestone() {} }))
  const cleanup = runtime.mount()
  assert.ok(delay > 0 && delay <= 24 * 60 * 60 * 1000)
  callback()
  cleanup()
  assert.equal(cleared, 42)
})
