const fs = require("node:fs")
const path = require("node:path")
const Module = require("node:module")
const ts = require("typescript")
const React = require("react")

function loadSource(filename, stubs = {}, locals = {}, cache = new Map()) {
  if (cache.has(filename)) return cache.get(filename).exports
  const mod = new Module(filename)
  cache.set(filename, mod)
  mod.testLocals = locals
  const localRequire = Module.createRequire(filename)
  mod.require = (id) => {
    if (Object.hasOwn(stubs, id)) return stubs[id]
    if (id.endsWith(".css")) return {}
    if (id.startsWith(".")) {
      const base = path.resolve(path.dirname(filename), id)
      for (const extension of [".tsx", ".ts"]) {
        if (fs.existsSync(base + extension)) {
          return loadSource(base + extension, stubs, locals, cache)
        }
      }
    }
    return localRequire(id)
  }
  const code = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText
  mod._compile(
    `${Object.keys(locals).map((key) => `const ${key} = module.testLocals.${key};`).join("\n")}\n${code}`,
    filename,
  )
  return mod.exports
}

// Keep hook state/effects across explicit renders without requiring a DOM or Wails.
function createHookRuntime() {
  const states = []
  const effects = []
  const pending = new Map()
  let cursor = 0
  let mounted = false
  const commit = () => {
    for (const [index, callback] of pending) {
      effects[index]?.cleanup?.()
      effects[index].cleanup = callback()
    }
    pending.clear()
  }
  return {
    react: {
      ...React,
      useRef(initial) {
        const index = cursor++
        if (!(index in states)) states[index] = { current: initial }
        return states[index]
      },
      useState(initial) {
        const index = cursor++
        if (!(index in states)) {
          states[index] = typeof initial === "function" ? initial() : initial
        }
        return [states[index], (value) => {
          states[index] = typeof value === "function" ? value(states[index]) : value
        }]
      },
      useEffect(callback, deps) {
        const index = cursor++
        const previous = effects[index]
        if (!previous || !deps || deps.some((dep, i) => !Object.is(dep, previous.deps[i]))) {
          effects[index] = { deps, cleanup: previous?.cleanup }
          pending.set(index, callback)
        }
      },
    },
    render(callback) {
      cursor = 0
      const result = callback()
      if (mounted) commit()
      return result
    },
    mount() {
      mounted = true
      commit()
      return () => {
        mounted = false
        for (const effect of effects) effect?.cleanup?.()
      }
    },
  }
}

const flush = () => new Promise((resolve) => setImmediate(resolve))

module.exports = { loadSource, createHookRuntime, flush }
