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
    onTogglePinned() {},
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
  return { container, targetId: milestones[targetIndex]?.id }
}

const past = { id: 1, date: "2000-01-01T12:00:00", pinned: true }
const pinned = { id: 2, date: "2099-06-01T12:00:00", pinned: true }
const nearest = { id: 3, date: "2099-01-01T12:00:00", pinned: false }
const laterPinned = { id: 4, date: "2099-07-01T12:00:00", pinned: true }

test("scrolls to the first upcoming pin rather than hiding pins above the nearest date", () => {
  const { container, targetId } = renderSidebar([past, pinned, laterPinned, nearest])
  assert.equal(targetId, pinned.id)
  assert.equal(container.scrollTop, 80)
})

test("without upcoming pins, scrolls past achieved milestones to the next upcoming item", () => {
  const { container, targetId } = renderSidebar([past, nearest])
  assert.equal(targetId, nearest.id)
  assert.equal(container.scrollTop, 80)
})

test("mobile pagination does not change the scroll position", () => {
  const { container } = renderSidebar([past, pinned, nearest], false)
  assert.equal(container.scrollTop, 0)
})

test("a list without upcoming milestones does not scroll", () => {
  const { container, targetId } = renderSidebar([past])
  assert.equal(targetId, undefined)
  assert.equal(container.scrollTop, 0)
})
