const assert = require("node:assert/strict")
const path = require("node:path")
const { test } = require("node:test")
const { loadSource } = require("./test-helpers.cjs")

function renderSidebar(milestones, desktop = true) {
  const effects = []
  const { MilestoneList } = loadSource(
    path.resolve(__dirname, "../src/components/MilestoneList.tsx"),
    {
      react: {
        useState: (value) => [value, () => {}],
        useRef: (current) => ({ current }),
        useEffect: (effect) => effects.push(effect),
      },
      "./MilestoneCard": { MilestoneCard: () => null },
    },
    { window: { matchMedia: () => ({ matches: desktop }) } },
  )
  const root = MilestoneList({
    milestones,
    onUpdateFocusMilestone() {},
    focusedMilestoneId: 3,
  })
  const nodes = []
  function visit(node) {
    if (!node || typeof node !== "object") return
    nodes.push(node)
    const children = node.props?.children
    for (const child of [children].flat(Infinity)) visit(child)
  }
  visit(root)
  const container = { scrollTop: 0, getBoundingClientRect: () => ({ top: 100 }) }
  const scrollNode = nodes.find((node) => node.type === "div" && node.ref)
  scrollNode.ref.current = container
  const rows = nodes.filter((node) => node.type === "li")
  const targetIndex = rows.findIndex((node) => node.ref)
  if (targetIndex !== -1) {
    rows[targetIndex].ref.current = {
      getBoundingClientRect: () => ({ top: 100 + targetIndex * 80 }),
    }
  }
  effects.forEach((effect) => effect())
  return { container, targetId: milestones[targetIndex]?.id, rows }
}

const past = { id: 1, date: "2000-01-01T12:00:00" }
const nearest = { id: 3, date: "2099-01-01T12:00:00" }
const later = { id: 2, date: "2099-06-01T12:00:00" }

test("scrolls past achieved milestones to the next upcoming item", () => {
  const { container, targetId } = renderSidebar([past, nearest, later])
  assert.equal(targetId, nearest.id)
  assert.equal(container.scrollTop, 80)
})

test("mobile pagination does not change the scroll position", () => {
  const { container } = renderSidebar([past, nearest, later], false)
  assert.equal(container.scrollTop, 0)
})

test("a list without upcoming milestones does not scroll", () => {
  const { container, targetId } = renderSidebar([past])
  assert.equal(targetId, undefined)
  assert.equal(container.scrollTop, 0)
})

test("completed timeline segments are gold while upcoming segments remain muted", () => {
  const { rows } = renderSidebar([past, nearest, later])
  assert.match(rows[0].props.className, /before:bg-solara-accent/)
  assert.doesNotMatch(rows[0].props.className, /before:bg-solara-border/)
  for (const row of rows.slice(1)) {
    assert.match(row.props.className, /before:bg-solara-border/)
    assert.doesNotMatch(row.props.className, /before:bg-solara-accent/)
  }
})

test("completed icons are gold and upcoming icons stay muted regardless of focus", () => {
  const { MilestoneCard } = loadSource(
    path.resolve(__dirname, "../src/components/MilestoneCard.tsx"),
    { "./MilestoneIcon": { MilestoneIcon: () => () => null } },
  )
  for (const [milestone, focused, gold] of [
    [past, false, true],
    [nearest, false, false],
    [nearest, true, false],
    [later, true, false],
  ]) {
    const card = MilestoneCard({
      milestone: { ...milestone, title: "Milestone" },
      focusedMilestone: focused,
      onUpdateFocusMilestone() {},
    })
    const selection = card.props.children
    const icon = selection.props.children[0]
    assert.match(icon.props.className, gold ? /bg-solara-accent/ : /text-solara-muted/)
    assert.match(selection.props.className, /pr-9/)
    assert.match(selection.props.className, /gap-1\.5/)
    if (focused) {
      const chevron = selection.props.children[2]
      assert.match(chevron.props.className, /absolute top-1\/2 right-2\.5/)
    }
  }
})
