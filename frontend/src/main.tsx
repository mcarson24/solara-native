import React from "react"
import ReactDOM from "react-dom/client"
import App from "./App"
import { Settings } from "./components/Settings"

import "./index.css"

const isSettingsWindow = window.location.hash === "#/settings"

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    {isSettingsWindow ? <Settings /> : <App />}
  </React.StrictMode>,
)
