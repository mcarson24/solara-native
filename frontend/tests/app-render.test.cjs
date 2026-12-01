const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const Module = require("node:module")
const { test } = require("node:test")
const ts = require("typescript")
const React = require("react")
const { renderToStaticMarkup } = require("react-dom/server")

// Exercise App's loading transitions without requiring a running Wails bridge.
function createApp(getMilestones) {
  const states = []
  let cursor = 0
  let effect
  const filename = path.resolve(__dirname, "../src/App.tsx")
  const mod = new Module(filename)
  const localRequire = Module.createRequire(filename)
  const noop = () => null
  const stubs = {
    react: {
      ...React,
      useState(initial) {
        const index = cursor++
        if (!(index in states)) states[index] = initial
        return [states[index], (value) => {
          states[index] = typeof value === "function" ? value(states[index]) : value
        }]
      },
      useEffect(callback) { effect = callback },
    },
    "../bindings/changeme": {
      MilestonesService: { GetMilestones: getMilestones },
    },
    "./components/Header": { Header: noop },
    "./components/FocusedCountdown": {
      FocusedCountdown: ({ milestone }) => React.createElement("h2", null, milestone.title),
    },
    "./components/MilestoneList": {
      MilestoneList: ({ focusedMilestoneId }) =>
        React.createElement("div", { "data-focused-id": focusedMilestoneId }),
    },
    "@calendarjs/react": { Timeline: noop },
  }
  mod.require = (id) => Object.hasOwn(stubs, id)
    ? stubs[id]
    : id.endsWith(".css") ? {} : localRequire(id)
  mod._compile(ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText, filename)
  return {
    render() {
      cursor = 0
      return renderToStaticMarkup(mod.exports.default())
    },
    mount: () => effect(),
  }
}

const flush = () => new Promise((resolve) => setImmediate(resolve))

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
