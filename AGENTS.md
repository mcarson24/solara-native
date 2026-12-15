# Project Conventions

## Layout and Spacing

- Prefer using tailwindcss and its utility classes over custom css where it makes sense.
- Prefer spacing owned by the preceding element: use `margin-bottom (mb-x)` on the element above rather than `margin-top (mt-x)` on the element below.
- For internal spacing, prefer bottom padding on the containing element where appropriate rather than adding top spacing to its content.
- Use `gap`, `row-gap`, or `column-gap` on flex and grid containers for spacing between sibling elements instead of individual child margins. Reserve margins for spacing outside the container or intentional per-element exceptions.

## Future React Async Refactor: Keep It Simple

These instructions guide a future attempt; do not start the refactor until requested.

- Use `/Users/matthew/react-from-scratch/src/App.tsx` as the simplicity reference when available. Its essential pattern is a stable promise outside the consuming component, `use(promise)` inside it, and explicit `<ErrorBoundary>` / `<Suspense>` wrappers around that component.
- Re-read the current application first. The user intends to remove milestone pinning and make other changes before revisiting this refactor. Do not preserve or recreate removed features, pin migration, or write queues merely because an earlier implementation had them.
- The previous attempt is archived on `refactor/react-use-boundaries` at `51484c0`. It was rejected for unnecessary complexity; do not merge, cherry-pick, or use it as the architectural template unless explicitly asked.
- Refactor existing reads directly. Keep each promise stable across Suspense retries; do not create a new request in the component that suspends. Start requests only when appropriate for the screen and Wails runtime. A stable promise does not require a resource framework.
- Prefer explicit boundaries near the relevant content. Isolate unrelated failures where useful, but avoid a configurable boundary hierarchy or wrapper components for their own sake.
- Do not add generic resources, cache invalidation systems, `useSyncExternalStore` stores, promise-superseding machinery, or automatic recovery infrastructure without a concrete current requirement. If extra machinery seems necessary, explain the tradeoff and ask before adding it.
- Do not add retries speculatively. If requested, prefer replacing the promise in a non-suspending owner and resetting the relevant boundary.
- Keep ordinary state and effects for actual interactions and live Wails settings events. `use()` handles reads, not every async operation. Retain mutation ordering only where the current app genuinely needs it.
- Error boundaries do not automatically catch ordinary async event-handler failures. Use straightforward local feedback or `useErrorBoundary().showBoundary` where appropriate; do not build an error-notice hook that stores an error merely to rethrow it through a synthetic rendering component.
- Upgrade React and matching types only as needed for `use()`. Test visible loading, success, failure, and existing interactions; do not invent infrastructure that then needs its own test suite.
- Judge success by whether the application becomes easier to read with fewer concepts, not by eliminating every pending/error variable. If the diff adds more async machinery than it removes, stop and simplify.
