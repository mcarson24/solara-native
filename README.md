# Solara

A desktop app for tracking milestones that make winter a little easier. This is a [Wails 3](https://v3.wails.io/) implementation of [mcarson24/solara](https://github.com/mcarson24/solara), built with Go, React, and TypeScript.

## Features

- Live countdowns to upcoming milestones.
- Winter progress tracking.
- Pin favorite milestones and choose which countdown to focus on.
- Customizable appearance.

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
