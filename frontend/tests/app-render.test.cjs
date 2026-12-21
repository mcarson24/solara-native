const assert = require("node:assert/strict")
const path = require("node:path")
const { test } = require("node:test")
const React = require("react")
const { renderToStaticMarkup } = require("react-dom/server")
const { loadSource, createHookRuntime, flush } = require("./test-helpers.cjs")

// Exercise the actual milestone hook with mocked backend calls.
function createApp(getMilestones, options = {}) {
  const runtime = createHookRuntime()
  let state
  const hook = loadSource(
    path.resolve(__dirname, "../src/hooks/UseMilestones.tsx"),
    {
      react: runtime.react,
      "../../bindings/changeme/milestonesservice": { GetMilestones: getMilestones },
      "@wailsio/runtime": { Events: { On: () => () => {} } },
    },
  )
  const filename = path.resolve(__dirname, "../src/App.tsx")
  const noop = () => null
  const stubs = {
    react: runtime.react,
    "./hooks/UseMilestones": {
      useMilestones() {
        state = hook.useMilestones()
        return state
      },
    },
    "./hooks/useThemeToggle": {
      useAppearance: () => ({ error: options.appearanceError ?? null }),
    },
    "./components/Header": { Header: noop },
    "./components/WinterProgress": {
      WinterProgress: ({ onSelectMilestone, milestones }) => React.createElement(
        "button",
        { "data-progress-markers": milestones.length },
        "Winter progress",
      ),
    },
    "./components/FocusedCountdown": {
      FocusedCountdown: ({ milestone }) => React.createElement("h2", null, milestone.title),
    },
    "./components/MilestoneList": {
      MilestoneList: ({ focusedMilestoneId }) =>
        React.createElement("div", { "data-focused-id": focusedMilestoneId }),
    },
    "@calendarjs/react": { Timeline: noop },
  }
  const App = loadSource(filename, stubs).default
  return {
    render: () => runtime.render(() => renderToStaticMarkup(App())),
    mount: () => runtime.mount(),
    state: () => state,
  }
}

test("renders loading, then focuses the nearest future milestone", async () => {
  const app = createApp(async () => [
    { id: 1, title: "Past", date: "2000-01-01T12:00:00" },
    { id: 2, title: "Later", date: "2099-12-01T12:00:00" },
    { id: 3, title: "Nearest", date: "2099-01-01T12:00:00" },
  ])
  assert.match(app.render(), /Loading milestones/)
  app.mount()
  await flush()
  const html = app.render()
  assert.match(html, /Nearest/)
  assert.match(html, /data-focused-id="3"/)
  assert.doesNotMatch(html, /Loading milestones/)
})

for (const data of [null, [], [{ id: 1, date: "2000-01-01T12:00:00" }]]) {
  test(`renders an empty state for ${JSON.stringify(data)}`, async () => {
    const app = createApp(async () => data)
    app.render()
    app.mount()
    await flush()
    assert.match(app.render(), /No upcoming milestones/)
  })
}

test("renders a visible error when the backend call fails", async () => {
  const app = createApp(async () => { throw new Error("Backend unavailable") })
  app.render()
  app.mount()
  await flush()
  assert.match(app.render(), /role="alert".*Unable to load milestones: Backend unavailable/)
})

test("ignores a response after unmount", async () => {
  let resolve
  const app = createApp(() => new Promise((done) => { resolve = done }))
  app.render()
  const cleanup = app.mount()
  cleanup()
  resolve([])
  await flush()
  assert.match(app.render(), /Loading milestones/)
})

test("appearance failures remain visible without hiding milestones", async () => {
  const app = createApp(async () => [
    { id: 1, title: "Nearest", date: "2099-01-01T12:00:00" },
  ], { appearanceError: "Settings unavailable" })
  app.render()
  app.mount()
  await flush()
  const html = app.render()
  assert.match(html, /Unable to load appearance: Settings unavailable/)
  assert.match(html, /data-focused-id="1"/)
})

test("progress remains available when all milestones are in the past", async () => {
  const app = createApp(async () => [
    { id: 1, title: "Past", date: "2000-01-01T12:00:00" },
  ])
  app.render()
  app.mount()
  await flush()
  assert.match(app.render(), /data-progress-markers="1"/)
  app.state().focusMilestone(app.state().milestones[0])
  assert.match(app.render(), /<h2>Past<\/h2>/)
})
