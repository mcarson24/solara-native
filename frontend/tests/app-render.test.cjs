const assert = require("node:assert/strict")
const path = require("node:path")
const { test } = require("node:test")
const React = require("react")
const { renderToStaticMarkup } = require("react-dom/server")
const { loadSource, createHookRuntime, flush } = require("./test-helpers.cjs")

// Exercise the actual milestone hook with mocked Go settings and legacy storage.
function createApp(getMilestones, options = {}) {
  const runtime = createHookRuntime()
  const storage = new Map(Object.entries(options.storage ?? {}))
  const writes = []
  const settings = options.settings ?? { appearance: "system", pinnedMilestoneIds: null }
  let state
  const hook = loadSource(
    path.resolve(__dirname, "../src/hooks/UseMilestones.tsx"),
    {
      react: runtime.react,
      "../../bindings/changeme/milestonesservice": { GetMilestones: getMilestones },
      "../../bindings/changeme/settingsservice": {
        GetSettings: async () => {
          if (options.settingsError) throw new Error(options.settingsError)
          return settings
        },
        SetPinnedMilestoneIDs: async (ids) => {
          writes.push([...ids])
          if (options.savePins) await options.savePins(ids)
          if (options.storageError) throw new Error(options.storageError)
          settings.pinnedMilestoneIds = [...ids]
        },
      },
    },
    {
      window: {
        localStorage: {
          getItem: (key) => storage.get(key) ?? null,
          setItem(key, value) {
            storage.set(key, value)
          },
          removeItem: (key) => storage.delete(key),
        },
      },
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
    storage,
    writes,
    settings,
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

test("saved pins survive loading, toggling, and remounting", async () => {
  const key = "solara:pinned-milestones"
  let resolve
  const app = createApp(() => new Promise((done) => { resolve = done }), {
    storage: { [key]: "[2]" },
  })
  app.render()
  const cleanup = app.mount()
  assert.equal(app.storage.get(key), "[2]")
  assert.equal(app.writes.length, 0)
  const data = [
    { id: 1, title: "Nearest", date: "2099-01-01T12:00:00" },
    { id: 2, title: "Pinned", date: "2099-02-01T12:00:00" },
  ]
  resolve(data)
  await flush()
  app.render()
  assert.deepEqual(app.state().orderedMilestones.map((m) => m.id), [2, 1])
  app.state().togglePinned(1)
  app.render()
  await flush()
  assert.deepEqual(app.settings.pinnedMilestoneIds, [1, 2])
  assert.equal(app.storage.has(key), false)
  cleanup()

  const reopened = createApp(async () => data, {
    settings: app.settings,
  })
  reopened.render()
  reopened.mount()
  await flush()
  reopened.render()
  assert.ok(reopened.state().milestones.every((m) => m.pinned))
})

test("backend failure does not erase saved pins", async () => {
  const key = "solara:pinned-milestones"
  const app = createApp(async () => { throw new Error("Offline") }, {
    storage: { [key]: "[2]" },
  })
  app.render()
  app.mount()
  await flush()
  app.render()
  assert.equal(app.storage.get(key), "[2]")
  assert.equal(app.writes.length, 0)
})

test("invalid saved pins are ignored", async () => {
  for (const raw of ["not json", "{}", '[1,"2",null]']) {
    const app = createApp(async () => [
      { id: 1, title: "Nearest", date: "2099-01-01T12:00:00" },
    ], { storage: { "solara:pinned-milestones": raw } })
    app.render()
    app.mount()
    await flush()
    assert.match(app.render(), /Nearest/)
    assert.equal(app.state().milestones[0].pinned, raw.startsWith("["))
  }
})

test("pin storage failure warns without hiding loaded milestones", async () => {
  const app = createApp(async () => [
    { id: 1, title: "Nearest", date: "2099-01-01T12:00:00" },
  ], { storageError: "Storage unavailable" })
  app.render()
  app.mount()
  await flush()
  app.render()
  await flush()
  const html = app.render()
  assert.match(html, /Unable to save pinned milestones: Storage unavailable/)
  assert.match(html, /data-focused-id="1"/)
})

test("backend pins take precedence over legacy storage, including cleared pins", async () => {
  for (const ids of [[], [2]]) {
    const app = createApp(async () => [
      { id: 1, title: "Nearest", date: "2099-01-01T12:00:00" },
      { id: 2, title: "Later", date: "2099-02-01T12:00:00" },
    ], {
      settings: { appearance: "dark", pinnedMilestoneIds: ids },
      storage: { "solara:pinned-milestones": "[1]" },
    })
    app.render()
    app.mount()
    await flush()
    app.render()
    assert.deepEqual(app.state().milestones.filter((m) => m.pinned).map((m) => m.id), ids)
  }
})

test("settings load failure keeps milestones visible and never overwrites saved pins", async () => {
  const app = createApp(async () => [
    { id: 1, title: "Nearest", date: "2099-01-01T12:00:00" },
  ], { settingsError: "Cannot read settings" })
  app.render()
  app.mount()
  await flush()
  assert.match(app.render(), /Cannot read settings/)
  assert.equal(app.state().error, null)
  app.state().togglePinned(1)
  app.render()
  await flush()
  assert.equal(app.writes.length, 0)
})

test("failed migration retains legacy pins for the next launch", async () => {
  const key = "solara:pinned-milestones"
  const app = createApp(async () => [
    { id: 1, title: "Nearest", date: "2099-01-01T12:00:00" },
  ], { storage: { [key]: "[1]" }, storageError: "Disk full" })
  app.render()
  app.mount()
  await flush()
  app.render()
  await flush()
  assert.equal(app.storage.get(key), "[1]")
  assert.equal(app.settings.pinnedMilestoneIds, null)
  assert.match(app.render(), /Disk full/)
})

test("rapid pin changes are saved sequentially and recover after a failed write", async () => {
  let finish
  const app = createApp(async () => [
    { id: 1, title: "Nearest", date: "2099-01-01T12:00:00" },
    { id: 2, title: "Later", date: "2099-02-01T12:00:00" },
  ], {
    savePins: (ids) => ids.length === 0
      ? new Promise((resolve, reject) => { finish = () => reject(new Error("Temporary failure")) })
      : Promise.resolve(),
  })
  app.render()
  app.mount()
  await flush()
  app.render()
  await flush()
  assert.deepEqual(app.writes, [[]])
  app.state().togglePinned(1)
  app.render()
  app.state().togglePinned(2)
  app.render()
  await flush()
  assert.deepEqual(app.writes, [[]])
  finish()
  await flush()
  assert.deepEqual(app.writes, [[], [1], [1, 2]])
  assert.deepEqual(app.settings.pinnedMilestoneIds, [1, 2])
  assert.equal(app.state().pinError, null)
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
