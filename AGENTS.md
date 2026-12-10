# Project Conventions

## Layout and Spacing

- Prefer using tailwindcss and its utility classes over custom css where it makes sense.
- Prefer spacing owned by the preceding element: use `margin-bottom (mb-x)` on the element above rather than `margin-top (mt-x)` on the element below.
- For internal spacing, prefer bottom padding on the containing element where appropriate rather than adding top spacing to its content.
- Use `gap`, `row-gap`, or `column-gap` on flex and grid containers for spacing between sibling elements instead of individual child margins. Reserve margins for spacing outside the container or intentional per-element exceptions.
