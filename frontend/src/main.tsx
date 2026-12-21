import React from "react"
import ReactDOM from "react-dom/client"

import App from "./App"
import { MenuBarPanel } from "./components/MenuBarPanel"
import { Settings } from "./components/Settings"

import "./index.css"

const screens: Partial<Record<string, React.ReactNode>> = {
  "#/settings": <Settings />,
  "#/menubar": <MenuBarPanel />,
}

document.documentElement.classList.toggle(
  "menubar-window",
  window.location.hash === "#/menubar",
)

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    {screens[window.location.hash] ?? <App />}
  </React.StrictMode>,
)
