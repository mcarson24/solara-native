# Solara

A desktop app for tracking milestones that make winter a little easier. This is a [Wails 3](https://v3.wails.io/) implementation of [mcarson24/solara](https://github.com/mcarson24/solara), built with Go, React, and TypeScript.

## Features

- Live countdowns to upcoming milestones.
- Winter progress tracking.
- Choose which milestone countdown to focus on.
- Customizable appearance.
- Daily daylight totals, gains compared with winter start, and changes from the previous day in the menu-bar calendar.

## Potential features

- **Daylight chart:** Visualize daylight duration throughout winter, with today and milestones highlighted.
- **Personal daylight milestones:** Support thresholds such as sunset after work or sunrise before a commute.
- **Milestone notifications:** Offer opt-in notifications with separate controls for solar events and winter fractions.
- **Menu-bar text:** Optionally display sunset time, days until spring, or daylight gained beside the icon.
- **Location-aware dates:** Allow city selection and calculate local sunrise, sunset, and solar milestones.
- **Automatic winter rollover:** Select the relevant winter and update milestone dates, calendar range, and progress automatically.

## Development

Requires Go 1.26+, Node.js with npm, and the [Wails 3 CLI and platform dependencies](https://v3.wails.io/).

Run with hot reloading:

```sh
wails3 dev
```

Build the app:

```sh
wails3 build
```

Build output is written to `bin/`.
