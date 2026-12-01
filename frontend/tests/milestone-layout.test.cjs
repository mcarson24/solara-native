const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const Module = require("node:module")
const { test } = require("node:test")
const ts = require("typescript")
const React = require("react")

function loadComponent(name, stubs = {}) {
  const filename = path.resolve(__dirname, `../src/components/${name}.tsx`)
  const mod = new Module(filename)
  const localRequire = Module.createRequire(filename)
  mod.require = (id) => Object.hasOwn(stubs, id) ? stubs[id] : localRequire(id)
  mod._compile(ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText, filename)
  return mod.exports[name]
}

function elements(node) {
  if (!node || typeof node !== "object") return []
  return [node, ...React.Children.toArray(node.props?.children).flatMap(elements)]
}

const milestones = Array.from({ length: 9 }, (_, id) => ({
  id,
  title: `Milestone ${id}`,
  date: "2099-01-01T12:00:00",
  pinned: false,
}))

function createList() {
  const states = []
  let cursor = 0
  const MilestoneList = loadComponent("MilestoneList", {
    react: {
      ...React,
      useState(initial) {
        const index = cursor++
        if (!(index in states)) states[index] = initial
        return [states[index], (value) => { states[index] = value }]
      },
    },
    "./MilestoneCard": { MilestoneCard: () => null },
  })
  const props = {
    milestones,
    onTogglePinned() {},
    onUpdateFocusMilestone() {},
    focusedMilestoneId: 0,
  }
  return {
    props,
    render() {
      cursor = 0
      return elements(MilestoneList(props))
    },
  }
}

function visibleCards(tree) {
  return tree.filter((node) => node.type === "li" && !node.props.className.includes("hidden"))
}

function button(tree, label) {
  return tree.find((node) => node.type === "button" && node.props["aria-label"] === label)
}

test("mobile pages contain four cards while desktop retains the complete list", () => {
  const list = createList()
  let tree = list.render()
  assert.equal(visibleCards(tree).length, 4)
  assert.equal(tree.filter((node) => node.type === "li").length, 9)
  assert.equal(button(tree, "Previous milestone page").props.disabled, true)
  const hiddenCards = tree.filter((node) => node.type === "li" && node.props.className.includes("hidden"))
  assert.ok(hiddenCards.every((node) => node.props.className.includes("min-[1000px]:block")))

  button(tree, "Next milestone page").props.onClick()
  tree = list.render()
  assert.deepEqual(visibleCards(tree).map((node) => node.props.children.props.milestone.id), [4, 5, 6, 7])
  button(tree, "Next milestone page").props.onClick()
  tree = list.render()
  assert.equal(visibleCards(tree).length, 1)
  assert.equal(button(tree, "Next milestone page").props.disabled, true)
  button(tree, "Previous milestone page").props.onClick()
  assert.equal(visibleCards(list.render()).length, 4)
})

test("pagination clamps to the last available page when the list shrinks", () => {
  const list = createList()
  button(list.render(), "Next milestone page").props.onClick()
  button(list.render(), "Next milestone page").props.onClick()
  list.props.milestones = milestones.slice(0, 2)
  const tree = list.render()
  assert.equal(visibleCards(tree).length, 2)
  assert.equal(button(tree, "Previous milestone page").props.disabled, true)
  assert.equal(button(tree, "Next milestone page").props.disabled, true)
})

test("reference sidebar includes branding, sort toolbar, footer and a single stacked list", () => {
  const tree = createList().render()
  assert.ok(tree.some((node) => node.type === "header"))
  assert.ok(tree.some((node) => node.type === "footer"))
  assert.ok(tree.some((node) => node.type === "select" && node.props["aria-label"] === "Sort milestones"))
  const list = tree.find((node) => node.type === "ul")
  assert.equal(list.props.className, undefined)
})

test("sorting resets pagination and keeps pinned milestones first", () => {
  const list = createList()
  list.props.milestones = [
    { ...milestones[0], title: "Zulu", pinned: true },
    { ...milestones[1], title: "Echo" },
    { ...milestones[2], title: "Delta" },
    { ...milestones[3], title: "Charlie" },
    { ...milestones[4], title: "Bravo" },
    { ...milestones[5], title: "Alpha" },
  ]
  button(list.render(), "Next milestone page").props.onClick()
  list.render().find((node) => node.type === "select").props.onChange({ target: { value: "name" } })
  const tree = list.render()
  assert.deepEqual(visibleCards(tree).map((node) => node.props.children.props.milestone.title), ["Zulu", "Alpha", "Bravo", "Charlie"])
  assert.equal(button(tree, "Previous milestone page").props.disabled, true)
})

test("timeline runs through the existing icons without separate dots and trims the desktop endpoints", () => {
  const list = createList()
  list.props.focusedMilestoneId = 2
  const rows = list.render().filter((node) => node.type === "li")
  assert.equal(rows.filter((row) => row.props.children.props.focusedMilestone).length, 1)
  assert.ok(rows.every((row) => row.props.className.includes("before:left-[27px]")))
  assert.ok(rows.every((row) => !row.props.className.includes("after:")))
  assert.ok(rows.every((row) => !row.props.className.includes("pl-4")))
  assert.match(rows[0].props.className, /before:top-\[38px\]/)
  assert.match(rows.at(-1).props.className, /before:bottom-\[calc\(100%-38px\)\]/)
  assert.match(rows[1].props.className, /before:top-0/)
  assert.match(rows[1].props.className, /before:bottom-0/)
})

test("timeline trims mobile page endpoints without breaking the desktop rail", () => {
  const list = createList()
  button(list.render(), "Next milestone page").props.onClick()
  const rows = visibleCards(list.render())
  assert.match(rows[0].props.className, /before:top-\[38px\] min-\[1000px\]:before:top-0/)
  assert.match(rows.at(-1).props.className, /before:bottom-\[calc\(100%-38px\)\] min-\[1000px\]:before:bottom-0/)
})

test("a single milestone has no extending rail", () => {
  const list = createList()
  list.props.milestones = milestones.slice(0, 1)
  const [row] = visibleCards(list.render())
  assert.match(row.props.className, /before:top-\[38px\]/)
  assert.match(row.props.className, /before:bottom-\[calc\(100%-38px\)\]/)
})

test("pinning and selecting a card have independent accessible buttons", () => {
  const MilestoneCard = loadComponent("MilestoneCard", {
    "./MilestoneIcon": { MilestoneIcon: () => () => null },
  })
  let focused = null
  let pinned = null
  const tree = elements(MilestoneCard({
    milestone: milestones[0],
    focusedMilestone: true,
    onTogglePinned: (id) => { pinned = id },
    onUpdateFocusMilestone: (milestone) => { focused = milestone },
  }))
  button(tree, "Pin Milestone 0").props.onClick()
  assert.equal(pinned, 0)
  assert.equal(focused, null)
  button(tree, "Focus on Milestone 0").props.onClick()
  assert.equal(focused, milestones[0])
  assert.equal(button(tree, "Focus on Milestone 0").props["aria-pressed"], true)
  const selection = button(tree, "Focus on Milestone 0")
  assert.match(selection.props.className, /flex min-h-19/)
  assert.match(selection.props.className, /rounded-\[7px\]/)
  assert.equal(React.Children.count(selection.props.children), 3)
  const iconTile = selection.props.children[0]
  assert.match(iconTile.props.className, /text-solara-accent/)
  assert.match(iconTile.props.className, /relative z-20/)
})
